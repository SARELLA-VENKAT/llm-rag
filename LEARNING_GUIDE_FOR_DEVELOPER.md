# 🚀 Developer Masterclass & Architecture Guide: LLM-RAG Startup Feasibility Engine

Welcome! This guide is written specifically for you as a **Full-Stack Web Developer** to understand every layer, architectural pattern, security protocol, and design choice in this application.

---

## 📚 Table of Contents

1. [Tech Stack Overview & Architecture](#1-tech-stack-overview--architecture)
2. [Security Architecture: Fortress Grade](#2-security-architecture-fortress-grade)
3. [Next.js 14+ App Router & NextAuth.js Tutorial](#3-nextjs-14-app-router--nextauthjs-tutorial)
4. [FastAPI, Async SQLAlchemy & Pydantic v2](#4-fastapi-async-sqlalchemy--pydantic-v2)
5. [The RAG Engine (ChromaDB + Multi-LLM Synthesis)](#5-the-rag-engine-chromadb--multi-llm-synthesis)
6. [Real-time Progress Streaming via Server-Sent Events (SSE)](#6-real-time-progress-streaming-via-server-sent-events-sse)
7. [AES-256-GCM API Key Encryption](#7-aes-256-gcm-api-key-encryption)
8. [How to Run & Develop Locally](#8-how-to-run--develop-locally)

---

## 1. Tech Stack Overview & Architecture

This application consists of two decoupled services:

```
+------------------------------------+          +-------------------------------------+
|        Next.js 14 Frontend         |  Bearer  |          FastAPI Backend            |
|  - App Router (React Server Comp)  | -------->|  - Async REST API & SSE Streams     |
|  - NextAuth.js (Google OAuth 2.0)  |   JWT    |  - Pydantic v2 Input Validation    |
|  - Fortress Gatekeeper Middleware  |          |  - Async SQLAlchemy + PostgreSQL    |
|  - Cyber-Fortress Vanilla CSS      |          |  - Local ChromaDB Vector Store      |
+------------------------------------+          +-------------------------------------+
```

### Why these choices? (Ponytail Senior Dev Principles)
- **Next.js 14 (App Router):** First-class Server Components reduce JavaScript bundle size sent to the browser.
- **FastAPI:** High-performance Python async framework natively integrated with Pydantic for validation and automatic OpenAPI `/docs`.
- **PostgreSQL with JSONB:** Instead of creating 6 separate database tables for market, customer, competitor, business, technical, and risk analyses, we store structured JSON inside PostgreSQL `JSONB` columns. This allows instant querying while avoiding migration bloat.
- **ChromaDB:** In-process vector database stored locally in `./chromadb_data`. No external vector infrastructure required.

---

## 2. Security Architecture: Fortress Grade

Security was designed from day 0 to prevent unauthorized access, route tampering, injection attacks, and credential leaks.

### Ring 1: Next.js Fortress Gatekeeper Middleware (`frontend/middleware.ts`)
Before any page renders on the server, Next.js executes `middleware.ts`:
```typescript
const sessionToken = request.cookies.get("next-auth.session-token")?.value;
if (!sessionToken && !isPublicRoute) {
  return NextResponse.redirect(new URL("/login", request.url));
}
```
- **Bypassing Attempt (`/about`, `/dashboard`, `/reports`):** If an attacker types `/dashboard` or tries URL manipulation without an active Google session cookie, `middleware.ts` intercepts the HTTP request *before page compilation* and redirects to `/login`.

### Ring 2: FastAPI JWT Bearer Verification (`backend/auth.py`)
Every API endpoint in FastAPI depends on `get_current_user`:
```python
async def get_current_user(credentials: HTTPAuthorizationCredentials = Depends(security)):
    payload = jwt.decode(token, settings.jwt_secret, algorithms=["HS256"])
```
If an unauthenticated client sends a request directly to FastAPI, it is rejected with `401 Unauthorized`.

### Ring 3: AES-256-GCM Encryption for API Keys (`backend/services/crypto.py`)
User API keys (OpenRouter/Anthropic/OpenAI) are encrypted using AES-256-GCM before writing to PostgreSQL:
```python
def encrypt_api_key(api_key: str) -> str:
    aesgcm = AESGCM(key)
    nonce = os.urandom(12)
    return base64.b64encode(nonce + aesgcm.encrypt(nonce, api_key.encode(), None)).decode()
```

---

## 3. Next.js 14+ App Router & NextAuth.js Tutorial

### NextAuth.js v5 Handlers (`frontend/lib/auth.ts`)
NextAuth manages the OAuth 2.0 handshake with Google:
1. User clicks **Sign in with Google**.
2. Google redirects back to `/api/auth/callback/google`.
3. NextAuth exchanges authorization code for tokens and issues an encrypted HTTP-only session cookie (`next-auth.session-token`).

### Suspense Boundaries & Dynamic Client Hooks
In Next.js App Router static optimization, dynamic hooks (`useSearchParams()`, `usePathname()`) must be wrapped inside a `<Suspense>` boundary:
```tsx
<Suspense fallback={<div>Loading...</div>}>
  <AnalyzeForm />
</Suspense>
```
This ensures Next.js can static-prerender page shells while dynamic runtime query parameters stream in seamlessly.

---

## 4. FastAPI, Async SQLAlchemy & Pydantic v2

### Async Database Sessions (`backend/database.py`)
FastAPI uses Python's `asyncio` loop with `sqlalchemy.ext.asyncio`:
```python
async def get_db():
    async with async_session() as session:
        yield session
        await session.commit()
```

### Pydantic v2 Validation (`backend/schemas.py`)
Every incoming payload is strictly validated. If a request misses required fields or fails length constraints, Pydantic automatically rejects it with HTTP 422:
```python
class AnalyzeRequest(BaseModel):
    startup_idea: str = Field(..., min_length=10, max_length=5000)
    target_market: Optional[str] = None
```

---

## 5. The RAG Engine (ChromaDB + Multi-LLM Synthesis)

### How Retrieval-Augmented Generation (RAG) Works Here:
```
1. Idea Submitted -> 2. Web Collector -> 3. Text Chunker -> 4. ChromaDB Vector Embeddings -> 5. Semantic Search -> 6. Multi-LLM Prompt Synthesis
```
- **InformationCollector (`backend/services/collector.py`):** Gathers raw web data, industry trends, and competitor signals.
- **DataProcessor (`backend/services/processor.py`):** Chunks text into ~500 word blocks with 50-word overlap, computes vector embeddings, and indexes them into ChromaDB.
- **RAGEngine (`backend/services/rag.py`):** Queries ChromaDB cosine distance for top-5 relevant chunks per vector (e.g. Market, Customer, Competitor).
- **MultiLLMClient (`backend/services/llm.py`):** Unified interface routing prompts to OpenRouter, Anthropic, OpenAI, Gemini, or Groq.

---

## 6. Real-time Progress Streaming via Server-Sent Events (SSE)

Instead of complex WebSockets, we use **Server-Sent Events (SSE)** via FastAPI's `StreamingResponse` (`backend/routes/analyze.py`):
```python
@router.get("/stream/{report_id}")
async def stream_progress(report_id: str):
    async def event_generator():
        while True:
            item = await queue.get()
            yield f"data: {json.dumps(item)}\n\n"
    return StreamingResponse(event_generator(), media_type="text/event-stream")
```
The browser consumes this using native `EventSource` or HTTP stream reading, displaying live 0% to 100% pipeline progress in the UI!

---

## 7. How to Run & Develop Locally

### Backend Setup:
```bash
cd backend
python -m venv venv
venv\Scripts\activate
pip install -r requirements.txt
uvicorn main:app --reload --port 8000
```
- API Documentation available at: `http://localhost:8000/docs`

### Frontend Setup:
```bash
cd frontend
npm install
npm run dev
```
- Web Application available at: `http://localhost:3000`

---

### 🎓 Summary
You now possess a complete enterprise-grade full-stack architecture combining Next.js 14 SSR, NextAuth Google OAuth, FastAPI async ORM, AES-256 encryption, local ChromaDB RAG, and multi-LLM synthesis. You are ready to build, extend, and deploy!
