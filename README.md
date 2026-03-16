# EviVault Assistant

A full-stack RAG platform that transforms organizational policy documents into an intelligent assistant, delivering citation-backed answers grounded in enterprise knowledge.

![EviVault Assistant Dashboard](./assets/evivault-dashboard-tablet.png)

## Overview

| | |
|---|---|
| **Stack** | React 19, FastAPI, ChromaDB, SentenceTransformers, JWT, RAG Pipeline |
| **Core value** | Replaces fragmented document search with grounded, verifiable answers |

## Features

- **Document ingestion**: Upload PDF, DOCX, TXT, MD. Auto-parsed, chunked, embedded into ChromaDB.
- **RAG Q&A with citations**:  Semantic retrieval + LLM generation with source references, confidence scoring, and an evidence panel.
- **Grounded abstention**: Refuses to answer when retrieval similarity falls below 0.35 threshold.
- **Extractive fallback**: Works without an OpenAI key by returning relevant chunk excerpts directly.
- **Role-based access**: JWT auth with admin, researcher, and user roles.
- **Admin dashboard**: User management, usage analytics, and evaluation metrics.

## Quick Start

```bash
# Backend
cd backend && python -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt && python seed.py
uvicorn app.main:app --reload --port 8000

# Frontend
cd frontend && npm install && npm run dev
```

Open http://localhost:5173 — login with `researcher@ola.ai` / `admin123`

## Production

```bash
docker compose up --build
```

## Project Layout

```
backend/
  app/
    api/            Route handlers (auth, documents, ask, users)
    services/       Ingestion, retrieval, generation, vectorstore
    models.py       SQLAlchemy ORM models
    schemas.py      Pydantic request/response schemas
    auth.py         JWT authentication utilities
    config.py       Environment settings
  eval/             Golden set evaluation harness
  seed.py           Demo data seeder
frontend/
  src/
    pages/          Chat, Documents, Analytics, Evaluations, UserManager
    api.js          API client
    App.jsx         Router, layout, auth state
seed_data/          5 sample AI research lab policy documents
prompts/            System prompt for grounded generation
```

## API

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| POST | `/api/auth/register` | No | Create account |
| POST | `/api/auth/login` | No | Get JWT token |
| GET | `/api/auth/me` | Yes | Current user |
| POST | `/api/documents/upload` | Yes | Upload & ingest |
| GET | `/api/documents/` | Yes | List documents |
| DELETE | `/api/documents/{id}` | Yes | Delete document |
| POST | `/api/ask` | Yes | RAG Q&A |
| GET | `/api/users/` | Admin | List users |
| GET | `/health` | No | Health check |

## Environment

See [.env.example](.env.example) for configuration. The app works without an OpenAI API key using extractive fallback.
