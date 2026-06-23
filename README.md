# Sehat AI

Sehat AI is a multilingual health assistant that helps people understand their symptoms, find nearby doctors, track their BMI, and stay on top of general health habits. The name comes from the Hindi/Urdu word for "health" — the idea being that basic health guidance should not feel out of reach for anyone.

The project is split into a Python backend that handles AI and the medical knowledge graph, and a Next.js frontend that users actually interact with.

---

## What it does

- **Health chat** — Users describe their symptoms in plain language (English, Hindi, or Marathi) and get back structured information about possible conditions, medicines, and which kind of doctor to see. The backend queries a Neo4j medical graph and feeds that context to Claude or a local LLaMA model before generating a response.
- **Find nearby doctors** — A map powered by the Mappls SDK shows doctors in the user's area. A Gemini-backed API route handles the doctor search queries.
- **Health reports** — Patients can submit health reports. Doctors have a separate dashboard where they can view and manage those reports per patient.
- **BMI calculator** — A simple calculator that shows where you fall across the standard BMI categories.
- **Health tips** — A curated set of daily tips across categories like nutrition, sleep, exercise, mental health, hydration, and preventive care.
- **Multilingual UI** — Every screen in the app is fully translated into English, Hindi, and Marathi. Users pick their language once and the whole interface updates.
- **Dark mode** — Supported out of the box through Tailwind's theme system.
- **Auth with role separation** — Supabase handles login. There are separate route guards for patients and doctors so each only sees what they should.

---

## Project structure

```
masterprem001-sehat-ai/
├── sehat-ai-backend/
│   ├── main.py                   # FastAPI app entry point
│   ├── demo_chat.py              # Terminal chatbox for testing (Ollama + Neo4j)
│   ├── models/
│   │   └── schemas.py            # Pydantic request and response models
│   └── services/
│       ├── claude_service.py     # Anthropic Claude integration
│       ├── neo4j_service.py      # Graph queries against Neo4j
│       └── ollama_service.py     # Local LLaMA via Ollama
│
└── sehat_frontend/
    ├── app/
    │   ├── page.tsx              # Root redirect
    │   ├── home/                 # Main dashboard
    │   ├── chat/                 # Health chat interface
    │   ├── bmi/                  # BMI calculator
    │   ├── health-tips/          # Tips browser
    │   ├── find-nearby-doctor/   # Map-based doctor finder
    │   ├── report/               # Patient report form
    │   ├── language/             # Language selector
    │   ├── doctor/
    │   │   ├── dashboard/        # Doctor's patient management view
    │   │   └── report/[id]/      # Individual patient report
    │   └── api/
    │       └── gemini/
    │           └── search-doctors/   # Doctor search API route (Gemini)
    ├── components/
    │   ├── find-nearby-doctor.tsx    # Mappls map component
    │   ├── language-switcher.tsx     # Language toggle
    │   ├── theme-provider.tsx        # Theme context
    │   └── ui/                       # shadcn/ui component library
    ├── hooks/
    │   ├── use-require-auth.ts       # Redirects unauthenticated users
    │   ├── use-require-doctor.ts     # Restricts access to doctor routes
    │   └── use-toast.ts
    ├── lib/
    │   ├── translations.ts           # All UI strings in EN / HI / MR
    │   ├── utils.ts                  # Tailwind utility helpers
    │   └── supabase/
    │       └── client.ts             # Supabase browser client setup
    └── types/
        └── mappls.d.ts               # TypeScript declarations for Mappls SDK
```

---

## Tech stack

| Layer | Technology |
|---|---|
| Frontend | Next.js 14, TypeScript, Tailwind CSS |
| UI components | shadcn/ui |
| Auth and database | Supabase |
| Backend | Python, FastAPI |
| AI — cloud | Anthropic Claude |
| AI — local | Ollama with LLaMA 3.2 |
| Knowledge graph | Neo4j |
| Doctor search | Google Gemini |
| Maps | Mappls SDK |
| Translations | Custom i18n (EN / HI / MR) |

---

## Getting started

### What you need before running anything

- Node.js 18 or higher
- Python 3.10 or higher
- Ollama installed locally with the `llama3.2` model pulled (`ollama pull llama3.2`)
- A running Neo4j instance (local or Aura cloud)
- A Supabase project
- API keys for Anthropic, Google Gemini, and Mappls

---

### Backend

```bash
cd sehat-ai-backend

python -m venv venv
source venv/bin/activate      # On Windows: venv\Scripts\activate

pip install -r requirements.txt

cp .env.example .env
# Open .env and fill in: NEO4J_URI, NEO4J_USER, NEO4J_PASSWORD, ANTHROPIC_API_KEY
```

Start the server:

```bash
uvicorn main:app --reload
```

If you want to test the chat flow from the terminal before touching the frontend:

```bash
python demo_chat.py
# Describe symptoms in English, Hindi, or Marathi. Type quit to exit.
```

---

### Frontend

```bash
cd sehat_frontend

npm install

cp .env.example .env.local
```

Add your keys to `.env.local`:

```env
NEXT_PUBLIC_SUPABASE_URL=your_supabase_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
NEXT_PUBLIC_MAPPLS_API_KEY=your_mappls_key
GEMINI_API_KEY=your_gemini_key
NEXT_PUBLIC_BACKEND_URL=http://localhost:8000
```

Start the dev server:

```bash
npm run dev
```

Then open [http://localhost:3000](http://localhost:3000).

---

## How the health chat works

When a user submits a message, the backend pulls out symptom keywords, runs a Cypher query against the Neo4j graph, and collects matching conditions along with their associated medicines, specialist types, warnings, and source citations. That context gets injected into the LLM prompt so the model is grounding its answer in the knowledge graph rather than general training data alone.

The graph relationships look like this:

```
(Symptom) -[:INDICATES]->         (Condition)
(Condition) -[:TREATED_BY]->      (OTCMedicine)
(Condition) -[:PRESCRIBED_WITH]-> (Medicine)
(Condition) -[:REFERS_TO]->       (Specialist)
(Condition) -[:HAS_WARNING]->     (Warning)
(Condition) -[:SOURCED_FROM]->    (BookReference)
```

The model then gets both the graph data and the conversation history and produces a response that is cited and structured rather than generic.

### Where the data comes from

The medical data in the knowledge graph is sourced from **Current Medical Diagnosis & Treatment 2025 (CMDT 2025)**, a widely used annual clinical reference that covers diagnosis and treatment guidelines across most medical conditions. The conditions, OTC medicines, prescription medicines, specialist referrals, and warnings from that book were extracted and loaded into Neo4j as a structured graph.

When a user describes their symptoms, the chatbot does not guess or rely on general training data. It queries the Neo4j graph directly, finds the conditions that match those symptoms, and pulls the associated treatment information — medicines, specialist type, and any warnings — exactly as recorded from the book. That context is then passed to the language model, which uses it to form its response.

The flow is:

```
CMDT 2025 (medical book)
        |
        | data extracted and loaded into graph
        v
Neo4j knowledge graph
        |
        | queried at runtime based on user symptoms
        v
Chatbot response grounded in book-sourced clinical data
```

This means every OTC suggestion or treatment recommendation the app shows can be traced back to a specific entry in the source book, not a model hallucination.

---

## Multilingual support

Language is selected once on the `/language` page and persists across the app. All strings — navigation labels, greetings, BMI category names, health tip headings, form copy — are pulled from `lib/translations.ts`.

| Code | Language |
|---|---|
| `en` | English |
| `hi` | Hindi |
| `mr` | Marathi |

---

## Authentication and roles

Supabase handles email/password login. There are two custom hooks for protecting routes:

- `use-require-auth.ts` redirects anyone who is not logged in
- `use-require-doctor.ts` limits access to the doctor dashboard to accounts with the doctor role

Route-level protection also runs at the Next.js middleware layer (`middleware.ts`).

---

## Pages

| Route | What it is |
|---|---|
| `/home` | Main dashboard |
| `/chat` | Health chat |
| `/bmi` | BMI calculator |
| `/health-tips` | Health tips browser |
| `/find-nearby-doctor` | Map-based doctor search |
| `/report` | Patient report submission |
| `/doctor/dashboard` | Doctor's patient list |
| `/doctor/report/[id]` | Individual patient report |
| `/language` | Language selector |

---

## Contributing

1. Fork the repo
2. Create a branch: `git checkout -b feature/your-feature`
3. Commit your changes: `git commit -m 'Add your feature'`
4. Push: `git push origin feature/your-feature`
5. Open a pull request

---

## Disclaimer

Sehat AI is meant for informational purposes only. It does not replace a real doctor's assessment. If you are dealing with a serious or urgent health concern, please reach out to a qualified healthcare professional or your local emergency services.

---

## License

MIT. See the [LICENSE](LICENSE) file for details.
