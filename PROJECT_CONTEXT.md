# PROJECT_CONTEXT.md — LLM Handoff Document
<!-- 
  🤖 FOR AI ASSISTANTS: Read this file FIRST before writing any code.
  This is the single source of truth for the project state.
  Last updated: Phase 1 (In Progress) — 2026-10-07
-->

## What This Project Is

**LLM-RAG Startup Idea Feasibility & Market Validation Engine**

A web application where authenticated users submit a startup idea (text description), and the system uses RAG (Retrieval-Augmented Generation) + LLM analysis to return a comprehensive feasibility report covering:
- Market Analysis
- Customer Analysis  
- Competitor Analysis
- Business Analysis
- Technical Feasibility
- Risk Assessment
- Final Score (0-10) + Recommendation (Proceed / Improve / Not Viable)

---

## Tech Stack

| Layer | Technology | Version |
|-------|-----------|---------|
| Frontend | Next.js (App Router) | 14+ |
| Language | TypeScript | 5+ |
| Backend API | Python FastAPI | 0.115+ |
| Database | PostgreSQL (async via asyncpg) | 15+ |
| ORM | SQLAlchemy 2.0 (async) | 2.0.35 |
| Vector DB | ChromaDB (embedded, in-process) | 0.5+ |
| Auth | NextAuth.js v5 (Auth.js) + Google OAuth | 5+ |
| LLM Gateway | OpenRouter API (default) + direct provider fallback | — |
| Styling | Vanilla CSS with CSS Custom Properties | — |
| Deployment Target | Vercel (frontend) + Railway (backend) | — |

---

## Architecture

```
User → Next.js Frontend (Vercel)
         ↓ (JWT in Authorization header)
       FastAPI Backend (Railway)
         ↓
       PostgreSQL (users, reports, usage)
       ChromaDB (vector embeddings for RAG)
         ↓
       LLM Provider (OpenRouter / Claude / GPT / Gemini / Groq)
```

---

## File Structure

```
MAJOR PROJECT/
├── frontend/                      # Next.js 14 App Router
│   ├── middleware.ts               # 🔒 Auth gatekeeper — blocks all routes without session
│   ├── app/
│   │   ├── layout.tsx              # Root layout + SessionProvider
│   │   ├── globals.css             # All styles — CSS Custom Properties design system
│   │   ├── page.tsx                # Root → redirects to /dashboard
│   │   ├── login/page.tsx          # Google OAuth sign-in
│   │   ├── dashboard/page.tsx      # Main dashboard
│   │   ├── analyze/page.tsx        # Submit idea + live progress
│   │   ├── reports/page.tsx        # Reports list
│   │   ├── reports/[id]/page.tsx   # Single report detail
│   │   ├── settings/page.tsx       # API keys + model preferences
│   │   └── api/auth/[...nextauth]/route.ts  # NextAuth config
│   ├── components/                 # Shared UI components
│   └── lib/                        # auth.ts, api.ts, utils.ts
│
├── backend/                        # Python FastAPI
│   ├── main.py                     # App entry + CORS + lifespan
│   ├── config.py                   # Pydantic Settings from .env
│   ├── database.py                 # Async SQLAlchemy engine + session
│   ├── models.py                   # 4 SQLAlchemy models
│   ├── schemas.py                  # Pydantic request/response schemas
│   ├── auth.py                     # JWT verification dependency
│   ├── routes/                     # API route handlers
│   │   ├── analyze.py
│   │   ├── reports.py
│   │   ├── users.py
│   │   └── health.py
│   └── services/                   # Business logic
│       ├── collector.py            # Web scraping + data collection
│       ├── processor.py            # Text chunking + embeddings
│       ├── rag.py                  # ChromaDB retrieval
│       ├── llm.py                  # Multi-provider LLM client
│       ├── analyzer.py             # Orchestrates 6 analysis dimensions
│       └── crypto.py               # AES-256 API key encryption
│
├── PROJECT_CONTEXT.md              # THIS FILE — LLM reads this first
├── LEARNING_GUIDE.md               # Human learning reference
└── .gitignore
```

---

## Coding Conventions — MUST FOLLOW

### Ponytail Principles (Non-Negotiable)
1. **YAGNI** — Don't build what wasn't asked for
2. **Reuse** — Check if a helper/util already exists before writing new code
3. **Stdlib first** — Use Python/JS built-ins before adding dependencies
4. **Platform features** — CSS over JS, `<input type="date">` over a date picker library
5. **One line > fifty** — If it can be a one-liner, make it one
6. **Minimum code** — Only write what's needed to make it work
7. **No speculative abstractions** — No interface with one implementation, no factory for one product
8. **Deletion over addition** — Remove code before adding code
9. **Fewest files possible** — Every file must earn its existence

### Frontend Rules
- **State**: Use `useSession()` for auth, Server Components for data, `useState` for UI. NO Redux, NO Zustand, NO external state library
- **Styling**: Vanilla CSS in `globals.css` with CSS Custom Properties. NO Tailwind, NO styled-components
- **Data fetching**: Server Components + `fetch()`. NO SWR, NO React Query (unless scale demands it later)
- **Forms**: React `useState` + server actions. NO form libraries
- **Real-time**: Server-Sent Events (SSE) via browser-native `EventSource`. NO WebSockets, NO socket.io

### Backend Rules
- **Validation**: Pydantic BaseModel for ALL inputs. NO manual parsing
- **DB queries**: SQLAlchemy ORM. NEVER raw SQL strings
- **Background work**: FastAPI `BackgroundTasks`. NO Celery, NO Redis (not at our scale)
- **Caching**: `functools.lru_cache` or HTTP cache headers. NO Redis cache
- **Error handling**: HTTPException with proper status codes. NO generic 500s

### Security Rules — NEVER VIOLATE
- Every route except `/login` and `/api/auth/*` requires authentication
- middleware.ts checks auth BEFORE page renders — no client-side-only checks
- Backend ALWAYS re-verifies JWT — never trust frontend alone
- API keys encrypted with AES-256-GCM before storing in DB
- All inputs sanitized through Pydantic models
- CORS locked to frontend domain only
- Rate limiting on all mutation endpoints
- Unknown routes return 404, not 403 (don't reveal existence)

---

## Database Models (4 Tables)

1. **users** — id, email, name, avatar_url, encrypted_api_key, preferred_llm, preferred_model
2. **reports** — id, user_id, startup_idea, status, 6x JSONB analysis columns, feasibility_score, recommendation
3. **api_usage** — id, user_id, endpoint, tokens_in, tokens_out, cost_usd
4. **knowledge_sources** — id, source_type, title, url, content_hash, chunk_count

---

## Current Phase Status

### ✅ Phase 0: Planning (COMPLETE)
- Architecture designed
- Tech stack chosen
- Security model defined
- File structure planned

### 🔨 Phase 1: Foundation (IN PROGRESS)
- [x] Next.js frontend scaffolded
- [x] Backend directory structure created
- [x] requirements.txt with all dependencies
- [x] config.py — Pydantic settings
- [x] database.py — Async SQLAlchemy setup
- [x] models.py — 4 database models
- [ ] schemas.py — Pydantic request/response
- [ ] auth.py — JWT verification
- [ ] main.py — FastAPI app with CORS + middleware
- [ ] middleware.ts — Next.js auth gatekeeper
- [ ] NextAuth.js Google OAuth config
- [ ] Login page UI
- [ ] Dashboard shell UI
- [ ] globals.css design system
- [ ] .env files with placeholders
- [ ] Install backend dependencies

### ⏳ Phase 2: Core Engine (NOT STARTED)
- Multi-provider LLM client
- Data collection service
- ChromaDB + embedding pipeline
- RAG retrieval engine
- Analysis prompts for 6 dimensions
- Full analysis pipeline

### ⏳ Phase 3: UI & Reports (NOT STARTED)
- Submit Idea page with live SSE progress
- Report view with 6 sections
- Score gauge + recommendation display
- Reports list with filters
- Settings page
- Polish + animations

### ⏳ Phase 4: Security Hardening & Deploy (NOT STARTED)
- Rate limiting
- Security headers
- CORS lockdown
- Deploy to Vercel + Railway

---

## Environment Variables Needed

### frontend/.env.local
```
NEXTAUTH_SECRET=         # openssl rand -base64 32
NEXTAUTH_URL=http://localhost:3000
GOOGLE_CLIENT_ID=        # Google Cloud Console
GOOGLE_CLIENT_SECRET=    # Google Cloud Console
NEXT_PUBLIC_API_URL=http://localhost:8000
```

### backend/.env
```
DATABASE_URL=postgresql+asyncpg://postgres:postgres@localhost:5432/feasibility_engine
ENCRYPTION_KEY=          # openssl rand -hex 32
JWT_SECRET=              # Same as NEXTAUTH_SECRET
ALLOWED_ORIGINS=http://localhost:3000
CHROMADB_PATH=./chromadb_data
```

---

## DO NOT
- Add new npm/pip dependencies without checking if stdlib or existing deps solve it
- Create wrapper classes around things that work fine as functions
- Add a state management library
- Use Tailwind or any CSS framework
- Store API keys in plaintext
- Skip JWT verification on any backend route
- Use `any` type in TypeScript — always type properly
- Create files "for later" — every file must serve a current need
