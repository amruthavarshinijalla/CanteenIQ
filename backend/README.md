# SmartCanteen API — Phase 1

FastAPI + PostgreSQL + SQLAlchemy + Alembic + JWT.

## Local run (without Docker)
1. Create and activate a Python virtual environment.
2. `pip install -r requirements.txt`
3. Create a PostgreSQL database and copy `.env.example` to `.env`.
4. Set `DATABASE_URL` in `.env`.
5. `alembic upgrade head`
6. `uvicorn app.main:app --reload`

API docs: http://localhost:8000/docs

## Endpoints
- `POST /api/auth/register` — student or NGO registration. NGO registrations remain pending.
- `POST /api/auth/login` — login and receive JWT.
- `GET /api/auth/me` — current approved user.
- `GET /api/auth/ngo/pending` — staff-only pending NGO list.
- `POST /api/auth/ngo/{user_id}/approve` — staff-only NGO approval.
- `GET /health` — health check.

Public registration intentionally cannot create staff accounts. Provision staff credentials through a trusted administrative process before deployment.
