# InterviewAI

AI-powered interview practice simulator.

## Stack

- **Frontend**: React, Vite, TypeScript, Tailwind CSS, shadcn/ui, TanStack Query, Recharts
- **Backend**: Express, TypeScript, Prisma, PostgreSQL, JWT, Zod
- **AI**: Local Ollama (configurable model)

## Quick Start

```bash
# 1. Start PostgreSQL
docker compose up -d

# 2. Backend
cd backend
cp .env.example .env   # edit if needed
npm install
npx prisma db push
npx tsx prisma/seed.ts
npm run dev

# 3. Frontend (new terminal)
cd frontend
npm install
npm run dev
```

## Environment

See `.env` files in `backend/` and `frontend/`.

Ollama must be running locally at `http://localhost:11434` with model `llama3` (or change via `OLLAMA_MODEL`).
# InterviewAi
