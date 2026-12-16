# 🤖 LLM Follow-Up & Context File — Phases 1 & 2 Completed

> **For any LLM Assistant (VS Code / Cursor / Windsurf):** Read this file carefully before making any edits or writing code in this repository.

---

## 1. Project Overview & Philosophy

- **Project:** LLM-RAG Startup Idea Feasibility & Market Validation Engine.
- **Goal:** Users input a startup idea; the platform uses multi-source RAG (retrieval-augmented generation) + multi-LLM synthesis to generate a comprehensive 6-vector feasibility assessment report (Market, Customer, Competitor, Business/Unit Economics, Technical, Risk) with a score (0.0 to 10.0) and verdict (`proceed`, `improve`, `not_viable`).
- **Development Philosophy:** **Ponytail Mode** — Minimal, ultra-clean code that solves real problems without unnecessary dependencies or boilerplate.

---

## 2. Technology Stack & Key Decisions

| Layer | Choice | Rationale & Rules |
|---|---|---|
| **Frontend** | Next.js 14+ (App Router, TypeScript) | Server & Client Components, CSS Modules / Vanilla CSS Custom Properties |
| **Auth** | NextAuth.js v5 (Auth.js) | Google OAuth 2.0 + JWT session strategy |
| **Route Security** | `frontend/middleware.ts` | **Fortress Gatekeeper**: All routes (`/dashboard`, `/analyze`, `/reports`, `/settings`) require valid session token. Unauthenticated users are redirected to `/login`. |
| **Backend API** | Python FastAPI (Async) | Async SQLAlchemy 2.0, Pydantic v2 validation |
| **Database** | PostgreSQL | 4 core tables (`users`, `reports`, `api_usage`, `knowledge_sources`) with JSONB report columns |
| **Vector DB** | ChromaDB (Local Persistent) | Embeddings generated and retrieved in-process |
| **Encryption** | AES-256-GCM (`backend/services/crypto.py`) | User API keys encrypted at rest |
| **Styling** | Vanilla CSS (`frontend/app/globals.css`) | Dark Cyber-Fortress theme with CSS custom variables & glassmorphism |

---

## 3. Directory & File Structure

```
MAJOR PROJECT/
├── PHASE_1_AND_2_LLM_FOLLOWUP.md       # THIS FILE — LLM Context & Rules
├── LEARNING_GUIDE_FOR_DEVELOPER.md     # Developer Learning Guide
├── frontend/                           # Next.js App Router
│   ├── middleware.ts                   # 🔒 Fortress Security Route Gatekeeper
│   ├── lib/
│   │   ├── auth.ts                     # NextAuth config with Google Provider
│   │   └── api.ts                      # Centralized Backend API Client
│   ├── components/
│   │   ├── Navbar.tsx                  # Top nav with user avatar & fortress badge
│   │   ├── Sidebar.tsx                 # Left nav with Suspense-wrapped links
│   │   └── SessionProviderWrapper.tsx # Client wrapper for NextAuth
│   └── app/
│       ├── globals.css                 # Cyber-Fortress Design System & CSS variables
│       ├── layout.tsx                  # Root layout with SessionProvider
│       ├── page.tsx                    # Redirects to /dashboard
│       ├── login/page.tsx              # Fortress Google Sign-in Page
│       ├── dashboard/page.tsx          # Main Dashboard & stats overview
│       ├── analyze/page.tsx            # Submit startup idea + SSE progress bar
│       ├── reports/page.tsx            # Reports Library List view
│       ├── reports/[id]/page.tsx       # 6-Dimension Feasibility Report detail view
│       └── settings/page.tsx           # AES-256 API Key & Model preferences
└── backend/                            # FastAPI Python Backend
    ├── main.py                         # FastAPI App, CORS, SlowAPI rate limiting
    ├── config.py                       # Settings & Environment Variables
    ├── database.py                     # Async SQLAlchemy Engine & Session Generator
    ├── models.py                       # SQLAlchemy ORM Models (User, Report, ApiUsage, KnowledgeSource)
    ├── schemas.py                      # Pydantic v2 Request & Response schemas
    ├── auth.py                         # JWT Bearer Token validation dependency
    ├── routes/
    │   ├── health.py                   # GET /api/v1/health
    │   ├── users.py                    # GET /me, PUT /me/settings, GET /me/usage
    │   ├── reports.py                  # GET /reports, GET /reports/{id}, DELETE /reports/{id}
    │   └── analyze.py                  # POST /analyze, GET /stream/{report_id} (SSE)
    └── services/
        ├── collector.py                # Web Scraping & Market Intelligence gatherer
        ├── processor.py                # Text Chunking & ChromaDB vector store manager
        ├── rag.py                      # RAG Semantic Retrieval Engine
        ├── llm.py                      # Multi-LLM client (OpenRouter, Anthropic, OpenAI, Gemini, Groq)
        ├── analyzer.py                 # 6-Dimension Feasibility Synthesizer
        └── crypto.py                   # AES-256-GCM encryption/decryption
```

---

## 4. STRICT RULES FOR FUTURE EDITS

1. **DO NOT bypass security or middleware:** Always enforce auth via `frontend/middleware.ts` and `backend/auth.py` (`get_current_user`).
2. **DO NOT store plain-text API keys:** Always use `encrypt_api_key()` from `backend/services/crypto.py` before saving to DB.
3. **DO NOT introduce Tailwind CSS unless asked:** Use `globals.css` custom properties (`var(--accent-cyan)`, `var(--bg-card)`).
4. **DO NOT use dynamic hooks (`useSearchParams`, `usePathname`, `use`) outside `<Suspense>` boundaries** in Next.js client components — static prerendering will fail.
5. **Keep JSONB for reports flexible:** Do not split `Report` into 6 separate database tables. JSONB columns (`market_analysis`, `customer_analysis`, etc.) maintain zero-migration flexibility.

---

## 5. Current Progress & Next Steps (Phase 3)

- **Phase 1 (Foundation & Security):** Completed 100%. NextAuth, Middleware, FastAPI JWT, Pydantic, SQLAlchemy, Cyber-Fortress UI.
- **Phase 2 (Core Engine & RAG):** Completed 100%. Web Collector, ChromaDB Processor, RAG Engine, Multi-LLM Client, Analyzer, SSE progress stream.
- **Phase 3 (Next Phase - Enhancement & Deploy):**
  - Live API integration testing with production OpenRouter key.
  - PDF export of reports.
  - Deep scraping via Google News & Crunchbase endpoints.
  - Vercel + Railway deployment configuration.
