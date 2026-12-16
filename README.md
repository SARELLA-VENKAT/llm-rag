# LR Engine — LLM-RAG Startup Idea Feasibility & Market Validation Platform

A full-stack **Retrieval-Augmented Generation (RAG) + Multi-LLM** startup feasibility platform built with **Next.js 15**, **FastAPI**, **ChromaDB**, and **PostgreSQL / SQLite**.

## Architecture

```text
.
├── .github/workflows/ci.yml   # Automated frontend lint/build & backend checks
├── backend/                   # FastAPI + SQLAlchemy Async + ChromaDB RAG + Multi-LLM
│   ├── routes/                # health, users, reports, analyze (REST + SSE stream)
│   ├── services/              # collector (News/Wiki/OSM/Serper/Tavily), processor, rag, llm, analyzer, crypto
│   ├── auth.py                # HS256 JWT verification & auto user provisioning
│   ├── config.py              # Pydantic environment configuration (dev & serverless)
│   ├── database.py            # Async SQLAlchemy (SQLite dev / PostgreSQL + asyncpg prod)
│   ├── models.py              # User, Report, ApiUsage, KnowledgeSource
│   ├── schemas.py             # Request/response Pydantic schemas
│   ├── main.py                # FastAPI entrypoint + CORS + SlowAPI rate limiting
│   ├── requirements.txt
│   └── vercel.json
├── frontend/                  # Next.js 15 App Router + NextAuth v5 + Lenis + Framer Motion
│   ├── app/                   # /, /approach, /dimensions, /playbooks, /dashboard, /analyze, /reports, /settings, /login
│   ├── components/            # SiteHeader, Navbar, Sidebar, HeroWorkbench, KineticPrimitives, SmoothScroll
│   ├── lib/                   # api.ts (typed client + SSE reader), auth.ts (Google OAuth + dev gate)
│   └── types/                 # NextAuth session type extensions
├── DEPLOYMENT_GUIDE.md        # Step-by-step GitHub, Neon/Supabase, Render, and Vercel guide
└── PROJECT_CONTEXT.md         # System overview and architecture notes
```

## Core Capabilities

- **Multi-Page Editorial & Workspace UI:** Dedicated public pages (`/`, `/approach`, `/dimensions`, `/playbooks`) with a floating capsule navbar, animated hamburger drawer, Lenis smooth scrolling, and interactive `HeroWorkbench`, paired with an authenticated workspace (`/dashboard`, `/analyze`, `/reports`, `/reports/[id]`, `/settings`).
- **Live Market Intelligence Collector:** Combines regional Google News RSS (`en-IN`, `en-GB`, `en-US`, etc.), Wikipedia context, OpenStreetMap Nominatim/Overpass hyper-local POI verification, and optional Serper/Tavily search.
- **ChromaDB RAG Pipeline:** Chunks, embeds, and retrieves top-K semantic evidence per report ID.
- **6-Lens Multi-LLM Synthesis:** Evaluates Market Fit, Customer Need, Competition & Moat, Unit Economics (CAC/LTV), Technical Feasibility, and Risks & Mitigations with OpenRouter auto-routing or user-supplied AES-256-GCM encrypted keys.
- **Real-Time SSE Progress & Exports:** Streams pipeline progress live and exports completed reports to Markdown, JSON, or Print/PDF.

## Local Development

### 1. Backend (FastAPI)

```powershell
cd backend
python -m venv venv
.\venv\Scripts\Activate.ps1
pip install -r requirements.txt
copy .env.example .env   # fill in OPENROUTER_API_KEY and local dev secrets
uvicorn main:app --host 127.0.0.1 --port 8000 --reload
```

### 2. Frontend (Next.js)

```powershell
cd frontend
npm install
copy .env.example .env.local   # set NEXTAUTH_SECRET, GOOGLE_CLIENT_ID/SECRET, NEXT_PUBLIC_API_URL
npm run dev
```

Open `http://localhost:3000` (API docs at `http://127.0.0.1:8000/docs`).

## Production Deployment

See [DEPLOYMENT_GUIDE.md](./DEPLOYMENT_GUIDE.md) for configuring Neon/Supabase PostgreSQL, persistent FastAPI hosting (Render/Railway), and Vercel (`https://llm-rag.vercel.app`) with Google OAuth.
