# SPECguard AI

SPECguard AI is an evidence-first requirements intelligence workspace. It ingests requirements, policies, API specifications, architecture documents, and meeting notes, then extracts requirements, detects contradictions, maps dependencies, estimates change impact, scores risk, and recommends resolutions with source/page evidence.

## Product workflow

`Upload documents → extract requirements → detect contradictions → build dependency graph → predict change impact → risk score → recommend resolution → validate evidence`

The specialist stages are represented by separate pipeline nodes:

- Requirement Extraction
- Contradiction Detection
- Dependency Analysis
- Impact Analysis
- Risk Assessment
- Resolution
- Evidence Validation

## Run locally

The workspace uses a React/Vite dashboard and a shared Express API backed by PostgreSQL. Python users can also run the model-backed engine:

```bash
cp .env.example .env
pnpm install
pnpm --filter @workspace/db run push
pnpm --filter @workspace/api-server run dev
# in another terminal
pnpm --filter @workspace/specguard-ai run dev
```

The API uses signed JWT-compatible session tokens with an HttpOnly cookie. `SESSION_SECRET` is required in production; local development has an explicit fallback only to keep the first run easy.

## Python / LangGraph engine

The standalone FastAPI service lives in `services/specguard-engine`. It uses LangGraph when installed, keeps each specialist stage as a named graph node, and has a deterministic fallback for local validation. ChromaDB and LangChain are declared in `requirements.txt` for the model-backed deployment image.

```bash
cd services/specguard-engine
python -m venv .venv
. .venv/bin/activate
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
pytest -q
```

`POST /v1/analyze` accepts a project id and source documents and returns requirements, evidence-backed findings, dependency graph nodes/edges, risk score, and agent runs.

## Docker

```bash
docker compose up --build
```

This starts PostgreSQL, ChromaDB, and the FastAPI engine. The React and workspace API services remain runnable through their existing workspace commands and can be placed behind the same reverse proxy in deployment.

## API contract

The source of truth is `lib/api-spec/openapi.yaml`. Regenerate typed client and validation packages after editing it:

```bash
pnpm --filter @workspace/api-spec run codegen
pnpm run typecheck
```

## Verification

```bash
pnpm run typecheck
pnpm --filter @workspace/api-server run typecheck
pnpm --filter @workspace/specguard-ai run typecheck
```