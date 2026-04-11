"""
╔══════════════════════════════════════════════════════════╗
║         Sehat AI  ·  Terminal Demo Chatbox               ║
║  Ollama  ←→  Neo4j Medical Knowledge Graph               ║
╚══════════════════════════════════════════════════════════╝

Run:
    source venv/bin/activate
    python demo_chat.py

Type your symptoms naturally (English / Hindi / Marathi).
Type  'quit'  or  'exit'  to leave.
"""

import os
import sys
import json
import textwrap
import requests
from dotenv import load_dotenv
from neo4j import GraphDatabase

# ── Config ────────────────────────────────────────────────────────────────────
load_dotenv()

NEO4J_URI      = os.getenv("NEO4J_URI",      "neo4j://127.0.0.1:7687")
NEO4J_USER     = os.getenv("NEO4J_USER",     "neo4j")
NEO4J_PASSWORD = os.getenv("NEO4J_PASSWORD", "sehat1234")

OLLAMA_URL   = "http://localhost:11434"
OLLAMA_MODEL = "llama3.2"        # llama3.2:latest is available locally

WRAP = 80   # terminal column width for wrapping AI responses

# ── Colour helpers (ANSI) ────────────────────────────────────────────────────
RESET  = "\033[0m"
BOLD   = "\033[1m"
CYAN   = "\033[96m"
GREEN  = "\033[92m"
YELLOW = "\033[93m"
RED    = "\033[91m"
DIM    = "\033[2m"
MAGENTA = "\033[95m"

def c(text, colour): return f"{colour}{text}{RESET}"
def hr(ch="─", n=WRAP): print(c(ch * n, DIM))


# ── Neo4j helpers ─────────────────────────────────────────────────────────────
def get_neo4j_driver():
    return GraphDatabase.driver(NEO4J_URI, auth=(NEO4J_USER, NEO4J_PASSWORD))


def query_graph(symptoms: list[str]) -> list[dict]:
    """
    Look up conditions whose symptom nodes match any of the provided keywords.
    Returns up to 3 best-matching conditions with full graph context.
    """
    cypher = """
    UNWIND $symptoms AS kw
    MATCH (s:Symptom)-[:INDICATES]->(cond:Condition)
    WHERE toLower(s.name) CONTAINS toLower(kw)
    WITH cond, count(DISTINCT s) AS hits
    ORDER BY hits DESC
    LIMIT 3

    // OTC medicines
    OPTIONAL MATCH (cond)-[:TREATED_BY]->(otc:OTCMedicine)
    // Prescription medicines
    OPTIONAL MATCH (cond)-[:PRESCRIBED_WITH]->(med:Medicine)
    // Specialist
    OPTIONAL MATCH (cond)-[:REFERS_TO]->(sp:Specialist)
    // Book reference
    OPTIONAL MATCH (cond)-[:SOURCED_FROM]->(br:BookReference)
    // Warning node
    OPTIONAL MATCH (cond)-[:HAS_WARNING]->(w:Warning)

    RETURN
        cond.name        AS condition,
        cond.urgency     AS urgency,
        cond.description AS description,
        cond.book_source AS book_source_prop,
        cond.warning     AS warning_prop,
        collect(DISTINCT otc.name) AS otc_medicines,
        collect(DISTINCT med.name) AS std_medicines,
        collect(DISTINCT sp.name)  AS specialists,
        collect(DISTINCT br.citation) AS citations,
        collect(DISTINCT w.text)   AS warnings,
        hits
    """
    driver = get_neo4j_driver()
    try:
        with driver.session() as session:
            records = [dict(r) for r in session.run(cypher, symptoms=symptoms)]
        return records
    finally:
        driver.close()


def format_graph_context(records: list[dict]) -> str:
    """
    Serialize graph results into a compact text block for the LLM prompt.
    """
    if not records:
        return "No matching conditions found in the medical database."

    lines = ["=== MEDICAL DATABASE RESULTS (from Neo4j) ===\n"]
    for i, r in enumerate(records, 1):
        urgency = (r.get("urgency") or "unknown").upper()
        urgency_emoji = {"HIGH": "🔴", "MEDIUM": "🟡", "LOW": "🟢"}.get(urgency, "⚪")

        lines.append(f"[{i}] {r['condition']}  {urgency_emoji} {urgency} urgency")
        if r.get("description"):
            lines.append(f"    Description : {r['description']}")

        otc = [m for m in (r.get("otc_medicines") or []) if m]
        if otc:
            lines.append(f"    OTC Relief  : {', '.join(otc)}")

        std = [m for m in (r.get("std_medicines") or []) if m]
        if std:
            lines.append(f"    Rx Medicines: {', '.join(std)}")

        sp = [s for s in (r.get("specialists") or []) if s]
        if sp:
            lines.append(f"    See          : {', '.join(sp)}")

        # Warning — prefer the Warning node, fall back to Condition property
        warn_list = [w for w in (r.get("warnings") or []) if w]
        if not warn_list and r.get("warning_prop"):
            warn_list = [r["warning_prop"]]
        if warn_list:
            lines.append(f"    ⚠ Warning   : {warn_list[0]}")

        # Citation — prefer BookReference node, fall back to Condition property
        cit_list = [c for c in (r.get("citations") or []) if c]
        if not cit_list and r.get("book_source_prop"):
            cit_list = [r["book_source_prop"]]
        if cit_list:
            lines.append(f"    📖 Source    : {cit_list[0]}")

        lines.append("")   # blank line between conditions

    return "\n".join(lines)


# ── Ollama helpers ────────────────────────────────────────────────────────────
SYSTEM_PROMPT = """You are Sehat AI, a clinical medical triage assistant powered by a Neo4j knowledge graph.

Your behaviour:
1. Detect the user's language (English / Hindi / Marathi) and always reply in the SAME language.
2. Collect symptoms conversationally — ask one follow-up question at a time.
3. Once you have 3-4 clear symptoms, extract them and I will look them up in the medical database for you.
4. When you receive database results, synthesise them into a clear, structured, empathetic response:
   - State the most likely condition(s).
   - Explain urgency level clearly (low / medium / high).
   - List OTC relief options if urgency is low or medium.
   - Name the specialist to see if urgency is medium or high.
   - Quote any clinical warnings verbatim.
   - Mention the Oxford Handbook source if available (builds trust).
5. NEVER invent medicines or diagnoses not present in the database results.
6. NEVER prescribe — only inform.
7. End every response with a gentle reminder to consult a qualified doctor.
"""

EXTRACT_PROMPT = """The user has described their symptoms in the conversation history.
Extract ONLY the medical symptoms mentioned (not emotions, not context).
Return a JSON object: {"symptoms": ["symptom1", "symptom2", ...]}
Symptoms must be in English even if conversation was in another language.
Return ONLY the JSON, no other text."""


def call_ollama(messages: list[dict], system: str = SYSTEM_PROMPT) -> str:
    """Synchronous Ollama /api/chat call. Returns assistant reply string."""
    payload = {
        "model": OLLAMA_MODEL,
        "messages": [{"role": "system", "content": system}] + messages,
        "stream": False,
    }
    try:
        r = requests.post(f"{OLLAMA_URL}/api/chat", json=payload, timeout=120)
        r.raise_for_status()
        return r.json()["message"]["content"]
    except requests.exceptions.ConnectionError:
        print(c("\n[ERROR] Cannot reach Ollama. Is it running?  →  ollama serve", RED))
        sys.exit(1)


def extract_symptoms(messages: list[dict]) -> list[str]:
    """Ask Ollama to extract symptoms from conversation history as JSON."""
    reply = call_ollama(messages, system=EXTRACT_PROMPT)
    # Strip markdown fences if present
    clean = reply.strip().strip("```json").strip("```").strip()
    try:
        data = json.loads(clean)
        return [s.strip() for s in data.get("symptoms", []) if s.strip()]
    except json.JSONDecodeError:
        return []


# ── Terminal UI ───────────────────────────────────────────────────────────────
def print_banner():
    print()
    hr("═")
    print(c("  🏥  Sehat AI  ·  Medical Knowledge Graph Demo", BOLD + CYAN))
    print(c("       Powered by Ollama + Neo4j", DIM))
    hr("═")
    print(c("  Describe your symptoms. Type 'quit' to exit.", DIM))
    hr()
    print()

def print_user(text: str):
    print(f"\n{c('You', BOLD + GREEN)}: {text}")

def print_ai(text: str):
    print(f"\n{c('Sehat AI', BOLD + CYAN)}:")
    wrapped = textwrap.fill(text, width=WRAP, initial_indent="  ", subsequent_indent="  ")
    print(wrapped)

def print_db_hit(records: list[dict]):
    """Show a compact summary of DB results before AI response."""
    hr("·")
    print(c("  📊 Neo4j lookup:", BOLD + MAGENTA), end=" ")
    names = [r["condition"] for r in records]
    print(c(", ".join(names) if names else "No match", YELLOW))
    hr("·")

def print_thinking():
    print(c("  ⏳ Thinking…", DIM), end="\r", flush=True)

def clear_thinking():
    print(" " * 20, end="\r")


# ── Main loop ─────────────────────────────────────────────────────────────────
def should_lookup(turn_count: int, messages: list[dict]) -> bool:
    """
    Heuristic: try a DB lookup every 2 user turns after the first one,
    and whenever the conversation contains ≥ 3 symptom-like keywords.
    """
    if turn_count < 2:
        return False

    # Simple keyword heuristic — look for comma-separated or "and"-joined items
    full_text = " ".join(
        m["content"] for m in messages if m["role"] == "user"
    ).lower()

    symptom_keywords = [
        "pain", "ache", "fever", "cough", "vomit", "nausea", "dizzy",
        "tired", "fatigue", "swelling", "rash", "bleed", "short of breath",
        "breathless", "wheeze", "chest", "head", "stomach", "back", "joint",
        "throat", "cold", "flu", "runny", "sneeze", "itch", "burn",
        "frequency", "discharge", "lump", "sweat", "shiver", "chills",
        "constipat", "diarr", "loose stool", "weak", "pale", "yellow",
    ]
    hits = sum(1 for kw in symptom_keywords if kw in full_text)
    return hits >= 2  # at least 2 symptom-related words → do a lookup


def main():
    print_banner()

    # Quick connectivity check
    try:
        drv = get_neo4j_driver()
        drv.verify_connectivity()
        drv.close()
        print(c("  ✅  Neo4j connected", GREEN))
    except Exception as e:
        print(c(f"  ❌  Neo4j not reachable: {e}", RED))
        sys.exit(1)

    # Check Ollama
    try:
        r = requests.get(f"{OLLAMA_URL}/api/tags", timeout=5)
        models = [m["name"] for m in r.json().get("models", [])]
        matched = [m for m in models if OLLAMA_MODEL in m]
        if not matched:
            print(c(f"  ⚠  Model '{OLLAMA_MODEL}' not found. Available: {models}", YELLOW))
            print(c(f"     Pull it with:  ollama pull {OLLAMA_MODEL}", DIM))
        else:
            print(c(f"  ✅  Ollama ready  ({matched[0]})", GREEN))
    except Exception:
        print(c("  ❌  Ollama not reachable. Run:  ollama serve", RED))
        sys.exit(1)

    hr()
    print()

    messages: list[dict] = []
    turn_count = 0
    db_context_injected = False   # inject DB results at most once per "session"

    while True:
        # ── User input ──────────────────────────────────────────────────────
        try:
            user_input = input(f"{c('You', BOLD + GREEN)}: ").strip()
        except (EOFError, KeyboardInterrupt):
            print(c("\n\n  👋  Goodbye! Stay healthy.", CYAN))
            break

        if not user_input:
            continue
        if user_input.lower() in {"quit", "exit", "bye", "goodbye"}:
            print(c("\n  👋  Goodbye! Stay healthy.", CYAN))
            break

        messages.append({"role": "user", "content": user_input})
        turn_count += 1

        # ── Try Neo4j lookup ────────────────────────────────────────────────
        graph_context = ""
        records = []

        if not db_context_injected and should_lookup(turn_count, messages):
            print_thinking()
            symptoms = extract_symptoms(messages)
            clear_thinking()

            if symptoms:
                records = query_graph(symptoms)
                if records:
                    graph_context = format_graph_context(records)
                    db_context_injected = True   # only inject once
                    print_db_hit(records)

        # ── Build prompt for Ollama ─────────────────────────────────────────
        llm_messages = list(messages)  # copy

        if graph_context:
            # Append DB results as a system-style assistant message so Ollama
            # treats them as ground truth, not hallucinated content.
            llm_messages.append({
                "role": "assistant",
                "content": (
                    "I have retrieved the following information from the Sehat AI "
                    "medical knowledge graph:\n\n" + graph_context +
                    "\n\nI will now answer the user based solely on this data."
                ),
            })

        # ── Call Ollama ─────────────────────────────────────────────────────
        print_thinking()
        reply = call_ollama(llm_messages)
        clear_thinking()

        messages.append({"role": "assistant", "content": reply})
        print_ai(reply)
        print()

        # ── Reset db_context after 4 more turns (allow re-lookup) ──────────
        if db_context_injected and turn_count % 6 == 0:
            db_context_injected = False


if __name__ == "__main__":
    main()
