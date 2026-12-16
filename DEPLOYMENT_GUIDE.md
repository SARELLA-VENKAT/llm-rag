# Venture Engine — GitHub and Vercel Deployment Guide

This is the manual deployment process for the Venture Engine frontend and FastAPI backend.

## 1. Important production decisions

Before deployment, understand these limitations:

1. **Do not use the local SQLite database on Vercel.** Vercel functions are serverless and read-only in many layers, and local files are not persistent. Use PostgreSQL on Neon, Supabase, or Railway.
2. **Do not rely on `backend/chromadb_data` on Vercel.** It is local disk storage and will not persist reliably. Use Chroma Cloud or another hosted vector database, or deploy the backend on a persistent server.
3. **FastAPI background tasks can be interrupted by serverless functions.** For reliable reports, move analysis to a queue/job worker or use a persistent backend host.
4. **Vercel serverless is not ideal for `sentence-transformers` and ChromaDB's large dependencies.** The initial backend package may exceed function size/time limits. Persistent container hosting (Railway, Render, Fly.io, Azure Container Apps) is often more reliable.
5. **Do not commit `.env`, `.env.local`, database files, virtual environments, or API keys.** Rotate every secret previously exposed in screenshots or chat.

For a first Vercel deployment, this guide shows two Vercel projects: `venture-engine-frontend` and `venture-engine-backend`.

---

## 2. Prepare secrets

Generate a strong NextAuth secret:

```powershell
openssl rand -base64 48
```

Generate a separate strong backend JWT secret:

```powershell
openssl rand -hex 32
```

Generate a separate encryption key for stored API keys. The code uses Fernet-compatible AES encryption behavior; use a valid Fernet key from Python:

```powershell
cd "c:\Users\saidu\Desktop\MAJOR PROJECT\backend"
.\venv\Scripts\python.exe -c "from cryptography.fernet import Fernet; print(Fernet.generate_key().decode())"
```

Keep these values private:

- `NEXTAUTH_SECRET`
- `GOOGLE_CLIENT_ID`
- `GOOGLE_CLIENT_SECRET`
- `JWT_SECRET`
- `ENCRYPTION_KEY`
- `OPENROUTER_API_KEY`
- PostgreSQL connection URL

---

## 3. Push the project to GitHub

### Step A: Check the project

```powershell
cd "c:\Users\saidu\Desktop\MAJOR PROJECT"
dir
Get-Content .gitignore
```

Confirm these folders or files are not present in Git changes:

- `frontend/.env.local`
- `backend/.env`
- `backend/venv/`
- `backend/__pycache__/`
- `backend/feasibility.db`
- `backend/chromadb_data/`
- `frontend/.next/`
- `node_modules/`

### Step B: Initialize Git if needed

```powershell
cd "c:\Users\saidu\Desktop\MAJOR PROJECT"
git init
git branch -M main
git status
```

### Step C: Review then stage

```powershell
git add .
git status
```

If a secret or unwanted file appears:

```powershell
git reset HEAD <path>
```

Never paste a real secret into `.gitignore`; ignore the file and rotate the secret instead.

### Step D: Commit

```powershell
git commit -m "Prepare Venture Engine for deployment"
```

### Step E: Create a GitHub repository

On GitHub:

1. Click **New repository**.
2. Enter `venture-engine`.
3. Choose **Private** unless you intentionally want public source.
4. Do not initialize with README, `.gitignore`, or license.
5. Create the repository.

### Step F: Connect and push

```powershell
git remote add origin https://github.com/<YOUR_GITHUB_USERNAME>/venture-engine.git
git push -u origin main
```

If `origin` already exists:

```powershell
git remote set-url origin https://github.com/<YOUR_GITHUB_USERNAME>/venture-engine.git
git push -u origin main
```

Verify the repository contains:

- `frontend/`
- `backend/`
- `PROJECT_CONTEXT.md`
- deployment guide
- no secrets or databases

---

## 4. Create the production PostgreSQL database

Do not keep `sqlite+aiosqlite:///./feasibility.db` in production.

### Neon setup

1. Create a Neon project.
2. Copy the PostgreSQL connection string.
3. If it starts with `postgresql://`, convert it to:

```text
postgresql+asyncpg://<rest-of-url>
```

Example:

```text
postgresql+asyncpg://user:password@host/database?sslmode=require
```

The backend database module is async SQLAlchemy and already supports asyncpg.

Set this as the backend environment variable:

```text
DATABASE_URL=postgresql+asyncpg://...
```

The Pydantic settings field is named `database_url`, so environment variable names are case-insensitive in Pydantic settings unless explicitly overridden. For consistency, use `DATABASE_URL`.

---

## 5. Prepare the FastAPI backend for Vercel

A Vercel Python deployment must have an entry module and its dependencies. Add this file before deploy:

**`backend/vercel.json`**

```json
{
  "builds": [
    {
      "src": "main.py",
      "use": "@vercel/python"
    }
  ],
  "routes": [
    {
      "src": "/(.*)",
      "dest": "main.py"
    }
  ]
}
```

Keep `backend/requirements.txt` in the backend root. Commit and push after adding it.

Confirm `backend/main.py` exports `app`:

```python
app = FastAPI(...)
```

This project already exports `app`.

Before production deployment, replace or support the following environment variables in `config.py`:

- `DATABASE_URL`
- `JWT_SECRET`
- `ENCRYPTION_KEY`
- `ALLOWED_ORIGINS`
- `CHROMADB_PATH` only if a persistent vector store is used
- `OPENROUTER_API_KEY`
- `RATE_LIMIT_ANALYZE`
- `RATE_LIMIT_READ`
- `RATE_LIMIT_WRITE`

### Backend environment variables

In the Vercel backend project, add:

| Variable | Example/value |
|---|---|
| `DATABASE_URL` | `postgresql+asyncpg://...` |
| `JWT_SECRET` | generated backend secret |
| `ENCRYPTION_KEY` | generated Fernet key |
| `ALLOWED_ORIGINS` | `https://venture-engine.vercel.app` |
| `OPENROUTER_API_KEY` | your OpenRouter key |
| `CHROMADB_PATH` | `/tmp/chroma` only as an ephemeral fallback |
| `RATE_LIMIT_ANALYZE` | `5/hour` |
| `RATE_LIMIT_READ` | `60/minute` |
| `RATE_LIMIT_WRITE` | `30/minute` |

Do not use `JWT_SECRET` and `NEXTAUTH_SECRET` interchangeably. They serve related auth purposes in this code, but the frontend must sign using `NEXTAUTH_SECRET` and the backend must verify with the same secret value.

Set `JWT_SECRET` to the exact same value as `NEXTAUTH_SECRET` unless the backend auth logic is changed to read `NEXTAUTH_SECRET`.

`ALLOWED_ORIGINS` must contain the exact frontend production URL, for example:

```text
https://venture-engine.vercel.app
```

Do not include a trailing slash.

### Google credentials for backend

The backend only uses the JWT. Google credentials remain in the frontend project.

---

## 6. Deploy the backend project on Vercel

1. Open Vercel and choose **Add New → Project**.
2. Import `YOUR_GITHUB_USERNAME/venture-engine`.
3. Set **Project Name**: `venture-engine-backend`.
4. Set **Framework Preset**: Other.
5. Set **Root Directory**: `backend`.
6. Add all backend environment variables.
7. Deploy.

Use the deployed backend URL, for example:

```text
https://venture-engine-backend.vercel.app
```

Test:

```text
https://venture-engine-backend.vercel.app/
https://venture-engine-backend.vercel.app/docs
https://venture-engine-backend.vercel.app/api/v1/health
```

If the health route path is not `/api/v1/health`, check `backend/routes/health.py`.

If deployment fails because of package size or cold start, move to a persistent backend host instead of adding more serverless dependencies.

---

## 7. Configure Google OAuth

Google Console → APIs & Services → Credentials → OAuth 2.0 Client.

### Authorized JavaScript origins

```text
http://localhost:3000
https://venture-engine.vercel.app
```

### Authorized redirect URIs

```text
http://localhost:3000/api/auth/callback/google
https://venture-engine.vercel.app/api/auth/callback/google
```

Do not create a redirect URI for `/login`. The callback endpoint is always:

```text
/api/auth/callback/google
```

If Google is in Testing mode, add every allowed account under Test users.

---

## 8. Deploy the frontend project on Vercel

1. Open Vercel and choose **Add New → Project**.
2. Import the same GitHub repository.
3. Set **Project Name**: `venture-engine`.
4. Set **Framework Preset**: Next.js.
5. Set **Root Directory**: `frontend`.
6. Set **Node.js version**: 20 or 22.
7. Add the environment variables.

### Frontend environment variables

| Variable | Production value |
|---|---|
| `NEXTAUTH_SECRET` | the generated NextAuth secret |
| `AUTH_SECRET` | optional alias; recommended to set same value |
| `AUTH_TRUST_HOST` | `true` |
| `GOOGLE_CLIENT_ID` | production Google OAuth client ID |
| `GOOGLE_CLIENT_SECRET` | production Google OAuth client secret |
| `NEXT_PUBLIC_API_URL` | `https://venture-engine-backend.vercel.app/api/v1` |

For NextAuth v5, it is safe to set both `AUTH_SECRET` and `NEXTAUTH_SECRET` to the generated secret.

Set `NEXT_PUBLIC_API_URL` without a trailing slash:

```text
https://venture-engine-backend.vercel.app/api/v1
```

### Frontend build settings

```text
Framework Preset: Next.js
Build Command: npm run build
Output Directory: leave default
Install Command: npm install
Root Directory: frontend
```

Deploy, then copy the actual Vercel hostname. Vercel may provide a name different from `venture-engine.vercel.app`.

---

## 9. Update cross-origin URLs

After the frontend deployment succeeds:

1. Copy the frontend URL exactly.
2. Open Google Console and add:
   - the frontend URL as an Authorized JavaScript origin
   - `FRONTEND_URL/api/auth/callback/google` as a redirect URI
3. Open backend Vercel environment variables.
4. Set:

```text
ALLOWED_ORIGINS=https://<exact-frontend-hostname>
```

5. Redeploy the backend.
6. Redeploy the frontend.

---

## 10. Deployment order

Use this order:

1. Push code to GitHub.
2. Create PostgreSQL database.
3. Update backend database code and remove SQLite production dependency.
4. Deploy backend.
5. Test backend `/docs` and health route.
6. Configure Google OAuth origins and callbacks.
7. Deploy frontend.
8. Set frontend API URL and auth variables.
9. Update backend CORS.
10. Redeploy both projects.
11. Test login and analysis end to end.

---

## 11. Production code changes still required

Before a reliable deployment, make these code changes:

### Database

Replace the SQLite default in `backend/config.py` or set `DATABASE_URL` to PostgreSQL.

The asyncpg package is already present, so PostgreSQL is ready for SQLAlchemy.

### ChromaDB

The current implementation uses local `backend/chromadb_data/`. For Vercel production:

- replace Chroma local persistence with a hosted vector database, or
- move the backend to a persistent container host.

### Background analysis

The route currently starts analysis in a background task. A Vercel function may freeze or terminate during longer work. Use:

- a separate worker process,
- Upstash QStash,
- Celery + Redis,
- or a persistent backend platform.

### OpenRouter key

A deployment key can be stored in `OPENROUTER_API_KEY`. User-specific keys are also encrypted by the backend, so the database and encryption key must be persistent and stable.

### Secret stability

Changing `NEXTAUTH_SECRET` will invalidate existing sessions and backend JWTs. Changing `ENCRYPTION_KEY` may make already-stored API keys unreadable.

---

## 12. Test checklist

### Local frontend

```powershell
cd "c:\Users\saidu\Desktop\MAJOR PROJECT\frontend"
npm install
npm run build
npm run dev
```

Open:

```text
http://localhost:3000
```

### Local backend

```powershell
cd "c:\Users\saidu\Desktop\MAJOR PROJECT\backend"
.\venv\Scripts\Activate.ps1
uvicorn main:app --reload --port 8000
```

Open:

```text
http://localhost:8000/docs
```

### Production tests

- homepage loads
- Google sign-in loads
- callback returns to dashboard
- frontend can call `/users/me`
- reports can be listed
- analysis can be submitted
- report status changes
- report detail loads
- settings API key can be saved
- no secrets appear in browser Network or source output

---

## 13. Rotation checklist

Immediately rotate secrets that were previously exposed:

- Google Client Secret
- OpenRouter API key
- `NEXTAUTH_SECRET`
- `JWT_SECRET`
- `ENCRYPTION_KEY`
- any database password

After rotating `ENCRYPTION_KEY`, existing encrypted API keys in the database become unreadable.

---

## 14. Recommended final architecture

For the strongest demo and academic submission:

```text
GitHub
├── frontend -> Vercel Next.js project
└── backend -> persistent FastAPI platform

PostgreSQL -> Neon/Supabase
Vector store -> hosted Chroma/alternative
LLM API -> OpenRouter
Authentication -> Google OAuth + NextAuth
```

Vercel is excellent for the frontend. A persistent FastAPI host is usually safer for this RAG application than putting SQLite, Chroma, sentence-transformers, and background analysis behind Vercel serverless functions.
