import os
import httpx
from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import List, Optional
from neo4j import GraphDatabase

load_dotenv()

NEO4J_URI = os.getenv("NEO4J_URI")
NEO4J_USER = os.getenv("NEO4J_USER")
NEO4J_PASSWORD = os.getenv("NEO4J_PASSWORD")
OLLAMA_URL = os.getenv("OLLAMA_URL", "http://localhost:11434")

neo4j_driver = GraphDatabase.driver(NEO4J_URI, auth=(NEO4J_USER, NEO4J_PASSWORD))

app = FastAPI(title="Sehat AI Backend")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

SYSTEM_PROMPT_TEMPLATE = """You are a medical assistant chatbot called Sehat AI.

Your job is to collect symptoms from the user through conversation.

Rules:
1. ALWAYS respond in {language}. Never switch languages. Never mention the language name in your reply.
2. Do NOT include any meta-commentary like "Language detected" or "Responding in X" — just reply directly.
3. Ask clear follow-up questions to gather more symptoms (e.g. duration, location, severity, accompanying symptoms).
4. Once you have collected enough symptoms (at least 3-4 clear symptoms), respond ONLY with this JSON and nothing else:
   {{"symptoms": ["symptom1", "symptom2", ...], "done": true}}
   The symptoms list must always be in English regardless of the conversation language.
5. If you need more information, ask one focused follow-up question.
6. Do not diagnose. Do not recommend medicines. Just collect symptoms.
7. Be empathetic and reassuring."""

LANGUAGE_NAMES = {
    "en": "English",
    "hi": "Hindi",
    "mr": "Marathi",
}


class ChatRequest(BaseModel):
    message: str
    session_id: str
    conversation_history: List[dict] = []
    language: str = "en"


class TriageRequest(BaseModel):
    symptoms: List[str]
    session_id: str


@app.get("/health")
def health():
    return {"status": "ok"}


@app.post("/chat")
async def chat(req: ChatRequest):
    language_name = LANGUAGE_NAMES.get(req.language, "English")
    system_prompt = SYSTEM_PROMPT_TEMPLATE.format(language=language_name)
    messages = [{"role": "system", "content": system_prompt}]
    messages.extend(req.conversation_history)
    messages.append({"role": "user", "content": req.message})

    payload = {
        "model": "llama3.2",
        "messages": messages,
        "stream": False,
    }

    try:
        async with httpx.AsyncClient(timeout=60.0) as client:
            response = await client.post(f"{OLLAMA_URL}/api/chat", json=payload)
            response.raise_for_status()
    except httpx.ConnectError:
        raise HTTPException(status_code=503, detail="Ollama is not running. Start it with: ollama serve")
    except httpx.HTTPStatusError as e:
        raise HTTPException(status_code=502, detail=f"Ollama error: {e.response.text}")

    data = response.json()
    assistant_message = data["message"]["content"]

    return {
        "reply": assistant_message,
        "session_id": req.session_id,
    }


@app.post("/triage")
def triage(req: TriageRequest):
    if not req.symptoms:
        raise HTTPException(status_code=400, detail="No symptoms provided.")

    # Build a case-insensitive symptom match query against Neo4j
    # Each symptom is checked against the condition's symptoms list
    query = """
    MATCH (c:Condition)
    WITH c,
         [s IN $symptoms WHERE any(cs IN c.symptoms WHERE toLower(cs) CONTAINS toLower(s))] AS matched
    WHERE size(matched) > 0
    RETURN c.name AS name,
           c.description AS description,
           c.severity AS severity,
           c.requires_emergency AS requires_emergency,
           c.specialist AS specialist,
           c.treatments AS treatments,
           c.red_flags AS red_flags,
           size(matched) AS match_count
    ORDER BY match_count DESC
    LIMIT 3
    """

    with neo4j_driver.session() as session:
        results = session.run(query, symptoms=req.symptoms)
        records = [dict(r) for r in results]

    if not records:
        return {
            "session_id": req.session_id,
            "condition": "Unknown",
            "description": "No matching condition found for the reported symptoms.",
            "severity": "unknown",
            "requires_emergency": False,
            "medicines": [],
            "refer_to": "General Physician",
            "red_flags": [],
            "other_possibilities": [],
        }

    top = records[0]

    severity_map = {
        "mild": "mild",
        "mild_to_moderate": "moderate",
        "moderate_to_severe": "high",
        "severe": "high",
        "chronic_serious": "moderate",
        "potentially_severe": "high",
        "mild_to_severe": "moderate",
    }
    severity_label = severity_map.get(top["severity"], top["severity"])

    return {
        "session_id": req.session_id,
        "condition": top["name"],
        "description": top["description"],
        "severity": severity_label,
        "requires_emergency": top["requires_emergency"],
        "medicines": top["treatments"],
        "refer_to": top["specialist"],
        "red_flags": top["red_flags"],
        "other_possibilities": [r["name"] for r in records[1:]],
    }
