# 📚 LEARNING GUIDE — Understand Every Line You Ship

> **This is YOUR file.** Not for AI. Not for production. This explains every technology, every file, 
> every architectural decision in this project. Read this to understand what you're building and WHY.
> By the end of this project, you won't just have an app — you'll have the knowledge to build another one from scratch.

---

## Table of Contents

1. [The Big Picture — How Web Apps Actually Work](#1-the-big-picture)
2. [Next.js — Your Frontend Framework](#2-nextjs)
3. [TypeScript — JavaScript That Catches Your Mistakes](#3-typescript)
4. [FastAPI — Your Backend Framework](#4-fastapi)
5. [PostgreSQL — Your Database](#5-postgresql)
6. [SQLAlchemy — Talking to the Database from Python](#6-sqlalchemy)
7. [Authentication — How Google OAuth Actually Works](#7-authentication)
8. [JWT — How the Backend Knows Who You Are](#8-jwt)
9. [Middleware — The Security Gatekeeper](#9-middleware)
10. [RAG — How AI Gets Smarter with Your Data](#10-rag)
11. [ChromaDB — Where Vectors Live](#11-chromadb)
12. [The LLM Pipeline — How We Talk to AI Models](#12-llm-pipeline)
13. [SSE — Real-Time Progress Without WebSockets](#13-sse)
14. [Security — Why Every Layer Matters](#14-security)
15. [File-by-File Breakdown — What Each File Does](#15-file-by-file)
16. [How Data Flows Through the App](#16-data-flow)
17. [Resources to Go Deeper](#17-resources)

---

## 1. The Big Picture

```
┌─────────────┐     HTTPS      ┌──────────────┐    HTTP/JWT    ┌──────────────┐
│   Browser   │ ◄────────────► │   Next.js    │ ◄────────────► │   FastAPI    │
│  (The User) │                │  (Frontend)  │                │  (Backend)   │
└─────────────┘                └──────────────┘                └──────┬───────┘
                                                                      │
                                                        ┌─────────────┼─────────────┐
                                                        ▼             ▼             ▼
                                                  ┌──────────┐ ┌──────────┐ ┌──────────┐
                                                  │PostgreSQL│ │ ChromaDB │ │LLM API   │
                                                  │(Data)    │ │(Vectors) │ │(AI Brain)│
                                                  └──────────┘ └──────────┘ └──────────┘
```

**How it works in plain English:**

1. **User opens browser** → Browser requests a page from Next.js
2. **Next.js** runs on a server (Vercel). It builds the HTML page and sends it to the browser. 
   But first, **middleware.ts** checks: "Is this user logged in?" If no → redirect to login.
3. When the user does something (submits a startup idea), the **frontend sends a request** to FastAPI
4. **FastAPI** checks the JWT token ("Is this really who they say they are?"), then processes the request
5. FastAPI talks to **PostgreSQL** (to save/read data), **ChromaDB** (to search similar documents), 
   and **LLM APIs** (to get AI analysis)
6. Results flow back: FastAPI → Next.js → Browser → User sees the result

**Key insight:** The frontend and backend are SEPARATE applications. They talk over HTTP. 
This is called a "decoupled" or "headless" architecture. Why? Because you could swap the 
frontend for a mobile app, and the backend wouldn't care.

---

## 2. Next.js

### What is it?
Next.js is a **React framework** made by Vercel. React alone is just a UI library — it can 
build components, but it doesn't know how to handle routing (URLs), server-side rendering, 
or API routes. Next.js adds all of that.

### Why we chose it (over plain React + Vite)
- **Server-Side Rendering (SSR):** Pages are built on the server FIRST, then sent to the browser. 
  This means: faster first load, better SEO, and the user can't see raw HTML/JS source that might leak info.
- **App Router:** The new routing system (since Next.js 13). Your file structure IS your URL structure:
  ```
  app/dashboard/page.tsx  →  yoursite.com/dashboard
  app/reports/page.tsx    →  yoursite.com/reports
  app/reports/[id]/page.tsx → yoursite.com/reports/abc123
  ```
  That `[id]` is a **dynamic route** — the brackets mean "any value can go here."
- **Middleware:** A special file that runs BEFORE any page loads. Perfect for auth checks.
- **Server Components:** Components that run on the server. They can directly access databases, 
  call APIs, read files — things you can't do in the browser. This is a HUGE paradigm shift.

### Key Concepts You Must Know

**Server Components vs Client Components:**
```tsx
// This is a SERVER Component (default in Next.js App Router)
// It runs on the server. The user NEVER sees this code.
// It CAN: fetch data, read env vars, access databases
// It CANNOT: use useState, useEffect, onClick handlers, browser APIs
export default async function Dashboard() {
  const data = await fetch('http://backend/api/reports')  // runs on server!
  return <div>{data}</div>
}

// This is a CLIENT Component
// Add "use client" at the top to make it run in the browser
// It CAN: use useState, useEffect, onClick, browser APIs
// It CANNOT: directly access databases or server secrets
"use client"
import { useState } from 'react'
export default function Counter() {
  const [count, setCount] = useState(0)
  return <button onClick={() => setCount(count + 1)}>{count}</button>
}
```

**When to use which:**
- Need interactivity (clicks, forms, animations)? → Client Component (`"use client"`)
- Just displaying data? → Server Component (default, no directive needed)
- Rule of thumb: Start with Server Components. Only add `"use client"` when you need browser features.

**Layout vs Page:**
- `layout.tsx` — Wraps around pages. The navbar, sidebar, footer go here. It PERSISTS across navigations (doesn't re-render when you switch pages).
- `page.tsx` — The actual page content. Each folder in `app/` has one.

---

## 3. TypeScript

### What is it?
TypeScript = JavaScript + types. It catches bugs BEFORE you run the code.

```typescript
// JavaScript — this runs, then crashes at runtime
function greet(name) {
  return name.toUpperCase()  // What if name is null? 💥 Runtime crash
}

// TypeScript — this catches the error at compile time
function greet(name: string): string {
  return name.toUpperCase()  // TypeScript knows name is always a string ✅
}

greet(42)  // ❌ TypeScript error: Argument of type 'number' is not assignable to 'string'
```

### Types you'll see in this project
```typescript
// Interface — defines the shape of an object
interface User {
  id: string
  email: string
  name: string
  avatar_url?: string  // ? means optional
}

// Type for API responses
type ApiResponse<T> = {
  data: T
  error: string | null  // string OR null
}

// Generics — T is a placeholder for any type
// ApiResponse<User> means { data: User, error: string | null }
// ApiResponse<Report[]> means { data: Report[], error: string | null }
```

### Why not just JavaScript?
In a project this size, JavaScript becomes a guessing game. TypeScript tells you:
- What shape your data has
- What function parameters to pass
- What a function returns
- What could be null/undefined

This project has ~30 files. Without types, you'd spend half your time debugging "undefined is not a function."

---

## 4. FastAPI

### What is it?
FastAPI is a Python web framework for building APIs. It's the fastest Python framework and 
does two things brilliantly: **automatic validation** and **automatic documentation**.

### Why we chose it (over Flask, Django)
- **Async by default:** It can handle many requests at the same time (crucial for LLM calls that take seconds)
- **Pydantic integration:** Define your data shape once, get validation for free
- **Auto API docs:** Visit `/docs` and you get an interactive API playground. Zero extra work
- **Type hints:** Python type hints become runtime validators

### Key Concepts

**Route = URL + Function:**
```python
from fastapi import FastAPI

app = FastAPI()

# When someone visits GET /health, run this function
@app.get("/health")
async def health_check():
    return {"status": "ok"}

# When someone sends POST /api/v1/analyze with JSON body, run this
@app.post("/api/v1/analyze")
async def analyze_idea(idea: AnalyzeRequest):  # Pydantic validates the body
    # idea.startup_idea is guaranteed to be a non-empty string
    return {"report_id": "abc123"}
```

**Pydantic — Your Data Bouncer:**
```python
from pydantic import BaseModel, Field

class AnalyzeRequest(BaseModel):
    startup_idea: str = Field(..., min_length=10, max_length=5000)
    # If someone sends {"startup_idea": ""} → 422 error automatically
    # If someone sends {"startup_idea": 42} → 422 error automatically
    # If someone sends {"wrong_field": "hello"} → 422 error automatically
    # Only valid data gets through. You never write validation code manually.
```

**Dependency Injection — The "Give Me What I Need" Pattern:**
```python
from fastapi import Depends

# This function provides a database session
async def get_db():
    session = create_session()
    yield session      # "Here's your session"
    session.close()    # "Now I'll clean up" (runs after the route finishes)

# FastAPI automatically calls get_db() and passes the result as 'db'
@app.get("/api/users")
async def get_users(db: AsyncSession = Depends(get_db)):
    # db is ready to use — FastAPI handled creation and cleanup
    users = await db.execute(select(User))
    return users
```
This is NOT magic — FastAPI sees `Depends(get_db)`, calls `get_db()`, and passes the result. 
It's just automatic function calling with cleanup. Same pattern for auth: `Depends(verify_jwt)`.

**Async/Await — Doing Multiple Things at Once:**
```python
# WITHOUT async — each LLM call blocks everything
def analyze():
    market = call_llm("market analysis")      # Wait 5 seconds
    customer = call_llm("customer analysis")  # Wait 5 more seconds
    # Total: 10 seconds

# WITH async — calls happen concurrently
async def analyze():
    market, customer = await asyncio.gather(
        call_llm("market analysis"),       # Start immediately
        call_llm("customer analysis"),     # Start immediately
    )
    # Total: ~5 seconds (they ran in parallel)
```

---

## 5. PostgreSQL

### What is it?
PostgreSQL (Postgres) is a **relational database** — it stores data in tables with rows 
and columns, like a spreadsheet. But unlike a spreadsheet, it can handle millions of rows, 
multiple users at once, and guarantees your data won't get corrupted.

### Why Postgres over MongoDB/SQLite
- **JSONB columns:** Postgres can store JSON data AND query inside it. We use this for analysis 
  results — no need for 6 separate tables. This gives us MongoDB-like flexibility with SQL reliability.
- **ACID:** Atomicity, Consistency, Isolation, Durability. If a write fails halfway, everything 
  rolls back. Your data is NEVER in a broken state.
- **Industry standard:** Every company uses Postgres. Learning it is directly career-valuable.

### Our Tables Explained

```sql
-- USERS: One row per signed-up user
-- Why UUID for id? So IDs aren't guessable (1, 2, 3 → someone could try /users/4)
-- Why encrypted_api_key? Their LLM API key is sensitive — we encrypt before storing
users (id UUID, email, name, encrypted_api_key, preferred_llm, preferred_model)

-- REPORTS: One row per analysis the user ran
-- Why JSONB columns? Each analysis type has different fields. Instead of creating
-- market_analysis_items, customer_analysis_factors, etc. tables, we store the whole
-- result as JSON. Schema can change without database migrations.
reports (id UUID, user_id FK, startup_idea, status, market_analysis JSONB, ...)

-- API_USAGE: Tracks how many tokens each user consumed (for billing/analytics)
api_usage (id, user_id FK, endpoint, tokens_in, tokens_out, cost_usd)

-- KNOWLEDGE_SOURCES: Tracks what we've scraped and stored in ChromaDB
knowledge_sources (id, source_type, title, url, content_hash)
```

---

## 6. SQLAlchemy

### What is it?
SQLAlchemy is an **ORM** (Object-Relational Mapper). It lets you work with database tables 
as Python classes instead of writing raw SQL.

```python
# WITHOUT ORM — raw SQL (error-prone, no type safety, SQL injection risk)
cursor.execute("SELECT * FROM users WHERE email = '" + email + "'")  # 💀 SQL INJECTION!

# WITH SQLAlchemy — Python objects (safe, typed, readable)
user = await session.execute(select(User).where(User.email == email))
# SQLAlchemy generates: SELECT * FROM users WHERE email = $1  (parameterized = safe)
```

### Our models.py explained
```python
class User(Base):
    __tablename__ = "users"              # Maps to the "users" table in Postgres
    id = Column(UUID, primary_key=True)  # Column definition
    email = Column(String(255), unique=True, nullable=False)
    reports = relationship("Report", back_populates="user")  # ORM relationship
    # ↑ This means: user.reports gives you all reports by this user
    # SQLAlchemy handles the JOIN query automatically
```

---

## 7. Authentication — How Google OAuth Actually Works

This is the part most tutorials skip. Here's what ACTUALLY happens when a user clicks "Sign in with Google":

```
Step 1: User clicks "Sign in with Google"
        ↓
Step 2: Browser redirects to: 
        https://accounts.google.com/o/oauth2/auth?
          client_id=YOUR_ID&
          redirect_uri=http://localhost:3000/api/auth/callback/google&
          scope=email+profile&
          response_type=code
        ↓
Step 3: Google shows its login page. User enters email/password.
        Google NEVER shares the password with us. We never see it.
        ↓
Step 4: User clicks "Allow" on Google's consent screen
        ↓
Step 5: Google redirects back to YOUR app with a one-time CODE:
        http://localhost:3000/api/auth/callback/google?code=abc123xyz
        ↓
Step 6: NextAuth.js (on YOUR server) takes that code and sends it 
        DIRECTLY to Google's token endpoint (server-to-server, not browser):
        POST https://oauth2.googleapis.com/token
          code=abc123xyz
          client_id=YOUR_ID
          client_secret=YOUR_SECRET  ← This is why it's server-side
        ↓
Step 7: Google responds with:
        - ID Token (contains user's email, name, avatar)
        - Access Token (could be used to call Google APIs — we don't need it)
        ↓
Step 8: NextAuth.js creates a SESSION (encrypted JWT cookie) containing:
        { user: { email, name, image }, expires: "..." }
        Sets it as an httpOnly cookie (JavaScript can't read it = XSS-safe)
        ↓
Step 9: User is now "logged in." Every subsequent request includes the cookie.
```

**Why OAuth instead of username/password?**
- You don't store passwords → no password database to get hacked
- Google handles 2FA, suspicious login detection, etc.
- Users don't need to create yet another account
- You get verified email addresses

---

## 8. JWT — How the Backend Knows Who You Are

JWT = JSON Web Token. It's a signed piece of data.

```
eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.    ← Header (algorithm used)
eyJlbWFpbCI6InNhaWR1QGdtYWlsLmNvbSJ9.    ← Payload (your data — email, name, expiry)
SflKxwRJSMeKKF2QT4fwpMeJf36POk6yJV_adQssw5c  ← Signature (proof it wasn't tampered with)
```

**How it works:**
1. Frontend creates the JWT (signed with `NEXTAUTH_SECRET`)
2. Frontend sends it in the `Authorization: Bearer <token>` header
3. Backend receives it, verifies the signature using the SAME secret
4. If the signature matches → the data is trustworthy
5. Backend extracts the email, finds the user in the database

**Why not just send the email directly?**
Because anyone could send `Authorization: email=saidu@gmail.com`. With JWT, you can't 
forge the token without knowing the secret key. Tampering with any byte invalidates the signature.

---

## 9. Middleware — The Security Gatekeeper

### Next.js Middleware (middleware.ts)
This file runs BEFORE any page loads. It's like a security guard at the building entrance.

```typescript
// middleware.ts — conceptual explanation
export function middleware(request) {
  // 1. Check if the user is going to a public page (login, auth callbacks)
  // 2. If yes → let them through
  // 3. If no → check for a valid session cookie
  // 4. If no cookie → redirect to /login
  // 5. If cookie exists → let them through
  // 6. If user is logged in and visits /login → redirect to /dashboard
}
```

**Why is this different from checking auth in each page?**
- Middleware runs on the SERVER, before any page code executes
- The user never sees a flash of the protected page
- You can't bypass it by manipulating the URL in the browser
- It's ONE file that protects EVERYTHING — not auth checks scattered across 10 pages

### FastAPI Middleware (in auth.py)
Same concept on the backend:
```python
async def verify_jwt(authorization: str = Header(...)):
    # 1. Extract the token from "Bearer <token>"
    # 2. Decode and verify the signature
    # 3. Check if the token is expired
    # 4. Return the user's email/id
    # If any step fails → 401 Unauthorized response
```

---

## 10. RAG — How AI Gets Smarter with Your Data

### The Problem
LLMs (ChatGPT, Claude, etc.) know a lot, but they DON'T know:
- Today's market data for a specific niche
- What competitors launched last week
- Current customer complaints in a specific industry
- Real-time business trends

If you just ask "Is an AI pet food delivery startup feasible?", the LLM gives a generic answer.

### The Solution: RAG (Retrieval-Augmented Generation)

```
WITHOUT RAG:
  User: "Is an AI pet food delivery startup feasible?"
  LLM: "Here's a generic answer based on my training data from 2 years ago..."

WITH RAG:
  1. RETRIEVE: Search our knowledge base for relevant info about:
     - Pet food market size in 2025
     - Existing competitors (Chewy, BarkBox, etc.)
     - Customer pain points from Reddit/forums
     - Delivery logistics technology
  
  2. AUGMENT: Inject this retrieved info into the LLM prompt:
     "Given the following market data: [retrieved info]
      Analyze the feasibility of: AI pet food delivery..."
  
  3. GENERATE: LLM now gives a specific, data-backed answer:
     "The global pet food market is $150B with 6% CAGR. 
      Key competitors include Chewy ($8.9B revenue) and BarkBox...
      Customer surveys on Reddit indicate 67% want personalization..."
```

### How the pipeline works technically:

```
1. COLLECT: Scrape market reports, competitor websites, Reddit posts
2. CHUNK: Split long documents into ~500-token pieces (LLMs have context limits)
3. EMBED: Convert each chunk into a "vector" — a list of 384 numbers that 
   represents the MEANING of the text
   "The pet food market is growing" → [0.23, -0.41, 0.87, ...]
4. STORE: Save vectors in ChromaDB
5. QUERY: When user asks about "AI pet food delivery":
   - Convert the query into a vector too
   - Find the 10 most SIMILAR vectors in ChromaDB
   - These are the most relevant chunks of information
6. PROMPT: Send those chunks + the question to the LLM
```

---

## 11. ChromaDB

### What is it?
ChromaDB is a **vector database** — it stores vectors (lists of numbers) and finds similar ones fast.

### Why "embedded" (in-process)?
ChromaDB can run as a separate server OR embedded directly inside your Python app. We use 
embedded mode because:
- Zero infrastructure: no separate server to manage
- Starts instantly with your FastAPI app
- For our scale (thousands of documents, not millions), it's plenty fast
- If we outgrow it, we can switch to hosted ChromaDB or Pinecone later

```python
import chromadb

# This is literally ALL the setup code:
client = chromadb.PersistentClient(path="./chromadb_data")
collection = client.get_or_create_collection("startup_knowledge")

# Store a document:
collection.add(
    documents=["The global pet food market reached $150B in 2025"],
    ids=["doc_001"],
    metadatas=[{"source": "market_report", "year": 2025}]
)

# Search for similar documents:
results = collection.query(
    query_texts=["pet food industry size"],
    n_results=5
)
# Returns the 5 most semantically similar documents
```

---

## 12. The LLM Pipeline

### Multi-Provider Architecture

```python
# Our llm.py has ONE function that works with ANY provider:
async def generate(prompt: str, context: str, provider: str, api_key: str) -> str:
    if provider == "openrouter":
        return await call_openrouter(prompt, context, api_key)
    elif provider == "anthropic":
        return await call_anthropic(prompt, context, api_key)
    # ... etc
```

### What is OpenRouter?
OpenRouter is an API gateway that gives you access to Claude, GPT, Gemini, Llama, and 30+ 
other models through ONE API key and ONE endpoint. Instead of integrating 5 different APIs 
with 5 different formats, you integrate ONE.

```python
# Same code, different models:
response = await httpx.post("https://openrouter.ai/api/v1/chat/completions", json={
    "model": "anthropic/claude-3.5-sonnet",  # or "openai/gpt-4o" or "google/gemini-pro"
    "messages": [{"role": "user", "content": prompt}]
})
```

---

## 13. SSE — Real-Time Progress Without WebSockets

### What is SSE (Server-Sent Events)?
SSE is a browser-native way to receive real-time updates from a server. Unlike WebSockets 
(which are bidirectional), SSE is one-way: server → browser.

**Why SSE over WebSockets?**
- Built into every browser: `new EventSource('/api/stream')` — done
- No library needed (WebSockets usually need socket.io which is 60KB)
- Perfect for our use case: server sends progress updates, user just watches
- Simpler to implement on both sides

```javascript
// Frontend — 3 lines of code:
const source = new EventSource('/api/v1/reports/abc123/stream')
source.onmessage = (event) => {
  const data = JSON.parse(event.data)
  setProgress(data.progress)  // Update the progress bar
  setStep(data.step)          // "Collecting data..." → "Analyzing market..."
}

// Backend — streams events:
async def stream_progress(report_id: str):
    yield f"data: {json.dumps({'step': 'collecting', 'progress': 20})}\n\n"
    # ... do work ...
    yield f"data: {json.dumps({'step': 'analyzing', 'progress': 60})}\n\n"
    # ... do more work ...
    yield f"data: {json.dumps({'step': 'complete', 'progress': 100})}\n\n"
```

---

## 14. Security — Why Every Layer Matters

### Defense in Depth = Multiple Walls

Think of a castle:
- **Outer wall** = middleware.ts (redirects unauthenticated users)
- **Inner wall** = FastAPI JWT check (verifies the token is real)
- **Guards at every door** = Pydantic validation (blocks malformed data)
- **Locked treasure room** = AES-256 encryption (API keys are encrypted at rest)
- **Arrow slits** = Rate limiting (you can only make X requests per minute)
- **Moat** = CORS (only YOUR domain can make requests to the API)

If an attacker gets past the outer wall, they hit the inner wall. Past that, the guards. 
Past that, the encrypted vault. Each layer independently protects the system.

### Common Attacks and How We Prevent Them

| Attack | What it is | Our defense |
|--------|-----------|-------------|
| **URL Manipulation** | Changing `/login` to `/dashboard` in the address bar | middleware.ts checks auth before rendering ANY page |
| **SQL Injection** | `'; DROP TABLE users; --` in input fields | SQLAlchemy parameterized queries — SQL is never built from strings |
| **XSS** | Injecting `<script>alert('hacked')</script>` | React auto-escapes all rendered content. CSP headers block inline scripts |
| **CSRF** | Tricking a logged-in user into making unwanted requests | NextAuth.js CSRF tokens on every mutation |
| **Brute Force** | Trying thousands of requests to overwhelm the system | SlowAPI rate limiting: 5 analyses/hour, 60 reads/minute |
| **Token Theft** | Stealing the session cookie via JavaScript | `httpOnly` cookie — JavaScript literally cannot access it |
| **Man-in-the-Middle** | Intercepting traffic between browser and server | HTTPS encryption (Vercel provides this automatically) |

---

## 15. File-by-File Breakdown

### Backend Files

| File | One-Line Purpose | Key Concept It Teaches |
|------|-----------------|----------------------|
| `config.py` | Reads environment variables | Pydantic Settings, `@lru_cache` |
| `database.py` | Creates database connection | Async SQLAlchemy, dependency injection |
| `models.py` | Defines table structures as Python classes | ORM, relationships, JSONB |
| `schemas.py` | Defines what API requests/responses look like | Pydantic validation, serialization |
| `auth.py` | Verifies JWT tokens from the frontend | JWT decoding, FastAPI dependencies |
| `main.py` | Starts the app, configures CORS/middleware | FastAPI lifespan, CORS, app structure |
| `routes/analyze.py` | Handles "analyze this startup idea" | Background tasks, SSE streaming |
| `routes/reports.py` | CRUD for reports | REST API design, query params |
| `routes/users.py` | User settings and API key management | Encryption, user preferences |
| `routes/health.py` | "Is the server alive?" endpoint | Health checks, deployment monitoring |
| `services/llm.py` | Talks to AI models | httpx, async HTTP, provider abstraction |
| `services/rag.py` | Searches ChromaDB for relevant context | Vector similarity, embeddings |
| `services/collector.py` | Scrapes web data | aiohttp, BeautifulSoup, async scraping |
| `services/processor.py` | Chunks text and creates embeddings | NLP preprocessing, sentence-transformers |
| `services/analyzer.py` | Orchestrates the 6 analysis dimensions | Pipeline pattern, prompt engineering |
| `services/crypto.py` | Encrypts/decrypts API keys | AES-256-GCM, cryptography library |

### Frontend Files

| File | One-Line Purpose | Key Concept It Teaches |
|------|-----------------|----------------------|
| `middleware.ts` | Blocks unauthenticated access to ALL routes | Next.js middleware, cookie checking |
| `app/layout.tsx` | Root wrapper — navbar, providers, global styles | React context, layout persistence |
| `app/globals.css` | Every style in the entire app | CSS Custom Properties, design systems |
| `app/login/page.tsx` | Google sign-in button | NextAuth.js `signIn()`, OAuth flow |
| `app/dashboard/page.tsx` | Main page after login | Server Components, data fetching |
| `app/analyze/page.tsx` | Form to submit startup idea + progress | Client Components, SSE, forms |
| `app/reports/page.tsx` | List of all analysis reports | Data tables, pagination, filtering |
| `app/reports/[id]/page.tsx` | Detailed view of one report | Dynamic routes, params |
| `app/settings/page.tsx` | API key management, model selection | Forms, encrypted storage |
| `app/api/auth/[...nextauth]/route.ts` | NextAuth.js configuration | OAuth providers, callbacks, JWT |
| `lib/auth.ts` | NextAuth config (exported for use in middleware) | Auth configuration, session shape |
| `lib/api.ts` | HTTP client for calling the backend | fetch wrapper, JWT injection, error handling |
| `components/*.tsx` | Reusable UI pieces | Component composition, props |

---

## 16. How Data Flows Through the App

### Login Flow
```
Browser → /login page → User clicks "Sign in with Google" 
→ Google OAuth screen → User approves → Google sends code back 
→ NextAuth exchanges code for token → Creates session cookie 
→ Redirects to /dashboard
```

### Analysis Flow
```
/analyze page → User types startup idea → Clicks "Analyze"
→ Frontend sends POST /api/v1/analyze with JWT + idea text
→ Backend validates JWT → validates input → creates report (status=pending)
→ Returns report_id → Frontend opens SSE connection to /reports/{id}/stream
→ Backend starts background task:
    → Collect web data (market, competitors, customers)
    → Chunk and embed data into ChromaDB
    → RAG-retrieve relevant chunks for each analysis dimension
    → Send to LLM with structured prompts
    → Save results to PostgreSQL (status=completed)
    → Send final SSE event
→ Frontend receives "complete" → Fetches full report → Renders it
```

---

## 17. Resources to Go Deeper

### Next.js
- 🎓 [Next.js Official Tutorial](https://nextjs.org/learn) — THE best starting point, interactive
- 📖 [App Router Docs](https://nextjs.org/docs/app) — Reference for everything
- 🎥 [Theo's Next.js Explanation](https://www.youtube.com/watch?v=d5x0JCZbAJs) — Quick mental model

### FastAPI
- 🎓 [FastAPI Official Tutorial](https://fastapi.tiangolo.com/tutorial/) — Extremely well-written
- 📖 [Pydantic V2 Docs](https://docs.pydantic.dev/latest/) — Understand validation
- 🎥 [ArjanCodes FastAPI](https://www.youtube.com/watch?v=SORiTsvnU28) — Practical walkthrough

### PostgreSQL & SQLAlchemy
- 🎓 [SQLAlchemy 2.0 Tutorial](https://docs.sqlalchemy.org/en/20/tutorial/) — Official, comprehensive
- 📖 [PostgreSQL JSONB](https://www.postgresql.org/docs/current/datatype-json.html) — Why JSONB is powerful

### Authentication
- 🎓 [NextAuth.js Docs](https://authjs.dev/) — Our exact auth library
- 📖 [OAuth 2.0 Simplified](https://aaronparecki.com/oauth-2-simplified/) — Best OAuth explainer on the internet
- 🎥 [Fireship JWT in 100 Seconds](https://www.youtube.com/watch?v=UBUNrFtufWo) — Quick JWT mental model

### RAG & LLMs
- 🎓 [RAG from Scratch (LangChain)](https://github.com/langchain-ai/rag-from-scratch) — Build RAG step by step
- 📖 [ChromaDB Docs](https://docs.trychroma.com/) — Our vector database
- 📖 [OpenRouter Docs](https://openrouter.ai/docs) — Multi-model API gateway

### Security
- 🎓 [OWASP Top 10](https://owasp.org/www-project-top-ten/) — The 10 most critical web app security risks
- 📖 [Web Security Basics (MDN)](https://developer.mozilla.org/en-US/docs/Web/Security) — Mozilla's security guide

---

> **Remember:** Every expert was once a beginner who refused to stay one. 
> You're not vibe coding — you're LEARNING to build. That's the difference 
> between someone who uses tools and someone who understands them.
> 
> Every file in this project exists to teach you something. Read it. Question it. 
> Break it. Fix it. That's how you become a full-stack developer.
