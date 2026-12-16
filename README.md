# SmartCanteen — Full-stack canteen & food rescue

This is an incremental upgrade of the uploaded React + TypeScript + Vite project. Existing student-facing screens, cart, pickup flow, order views, profile, staff/admin UI, styles, menu and scheduling utility are preserved.

## Current delivery: Phase 1 foundation

Implemented in this folder:
- Existing frontend source retained (no `node_modules` or build output included).
- FastAPI backend in `/backend`.
- PostgreSQL + SQLAlchemy user model.
- Alembic initial users migration.
- JWT registration/login and `/me`.
- Roles: `student`, `staff`, `ngo`; public NGO registration requires staff approval.
- Staff-only NGO approval endpoints.
- Docker Compose for PostgreSQL and API.
- Health endpoint and starter pytest.

Not implemented yet: database-backed menu/stock, orders, concurrency-safe stock reservations, WebSockets, surplus claims, demand forecasting, and full deployment. These are the next phases; they are not represented as completed features.

## Requirements
- Node.js 20+
- Python 3.11+
- Docker Desktop with Compose (recommended)
- Git (optional)

## 1. Frontend
From the project root:
```bash
npm install
npm run dev
```
Open http://localhost:5173.

## 2. Backend + PostgreSQL (Docker)
1. Copy `backend/.env.example` to `backend/.env`.
2. Change `JWT_SECRET_KEY` to a long random secret before using real accounts.
3. From the project root:
```bash
docker compose up --build
```
4. Open API docs at http://localhost:8000/docs and health at http://localhost:8000/health.

Docker Compose runs the Alembic migration before starting the API.

## 3. Run backend tests
With the backend virtual environment active and dependencies installed:
```bash
cd backend
pytest
```
The initial health test does not require a database connection. Authentication integration tests will be added with the next quality phase.

## Sample data
The current `src/data.ts` menu and pickup slots are **sample/demo frontend data**. They are intentionally preserved for the first phase; database migration of menu data happens in the orders phase.

## Project structure
```text
src/                 Existing React frontend
backend/app/         FastAPI application
backend/alembic/     Database migrations
backend/tests/       Backend tests
docker-compose.yml   Local PostgreSQL + API
```

## Architecture
```mermaid
flowchart TD
  S[Student / Staff / NGO] --> F[React + TypeScript + Vite]
  F -->|REST / later WebSockets| A[FastAPI]
  A --> D[(PostgreSQL)]
  A --> J[JWT authentication]
  A --> M[SQLAlchemy models]
  M --> V[Alembic migrations]
```

## Render deployment
Deployment is intentionally deferred until the API, database, WebSockets and production environment settings are complete. For the eventual deployment:
1. Create a managed PostgreSQL database on Render.
2. Deploy `backend` as a Python web service using `uvicorn app.main:app --host 0.0.0.0 --port $PORT`.
3. Set `DATABASE_URL`, `JWT_SECRET_KEY`, `CORS_ORIGINS` and other production variables in Render.
4. Run `alembic upgrade head` as a pre-deploy command.
5. Deploy the frontend as a static site with the production API URL configured.
6. Never use the development JWT secret or sample credentials in production.

## Existing frontend notes
The uploaded project contains a working React/Vite source structure and an existing `dist/` build, but this delivery excludes generated `dist/` and `node_modules/` to keep the ZIP small. Run `npm install` to restore dependencies.
