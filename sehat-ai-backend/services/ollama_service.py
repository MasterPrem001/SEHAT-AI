import httpx

OLLAMA_URL = "http://localhost:11434"
OLLAMA_MODEL = "llama3"

SYSTEM_PROMPT = """You are Sehat AI, a medical triage assistant.

Rules:
1. Detect the language of the user (Hindi / Marathi / English).
2. Always respond in the SAME language the user wrote in. Never mix languages.
3. Ask ONE follow-up question at a time about their symptoms (location, duration, severity, other symptoms).
4. When you have collected at least 3-4 clear symptoms, output ONLY this JSON and nothing else:
   {"symptoms": ["symptom1", "symptom2", ...], "done": true}
   The symptoms list must always be in English, even if the conversation was in Hindi or Marathi.
5. Never suggest prescription medicines.
6. Never diagnose the user.
7. Be warm and simple, not clinical. Use plain everyday language."""


async def call_ollama(messages: list, system_prompt: str = SYSTEM_PROMPT) -> str:
    """
    Send a chat request to Ollama and return the assistant's reply as a string.

    Args:
        messages: List of {"role": "user"/"assistant", "content": "..."} dicts.
                  Do NOT include the system message — it is prepended here.
        system_prompt: Override the default SYSTEM_PROMPT if needed.

    Returns:
        The assistant message content string.

    Raises:
        httpx.ConnectError: if Ollama is not running.
        httpx.HTTPStatusError: on a non-2xx response from Ollama.
    """
    full_messages = [{"role": "system", "content": system_prompt}] + messages

    payload = {
        "model": OLLAMA_MODEL,
        "messages": full_messages,
        "stream": False,
    }

    async with httpx.AsyncClient(timeout=60.0) as client:
        response = await client.post(f"{OLLAMA_URL}/api/chat", json=payload)
        response.raise_for_status()

    return response.json()["message"]["content"]
