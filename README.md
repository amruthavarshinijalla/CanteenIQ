# SmartCanteen – Full-Stack Canteen & Food Rescue Management System

SmartCanteen is a full-stack web application designed to simplify college canteen operations and reduce food waste. It connects students, canteen staff, and NGOs through a centralized platform for food ordering, order tracking, surplus food management, and food donation claims.

## Features

### Student
- Register and log in securely.
- Browse the canteen menu.
- View available food items.
- Add items to the cart and place orders.
- Make mock payments.
- View order history and track order status.

### Staff
- Staff authentication and dashboard.
- Manage menu items and availability.
- View and manage student orders.
- Update order status: Placed, Preparing, Ready, and Collected.
- Create surplus food donation posts.
- Review and approve NGO registrations.
- Monitor NGO food claims.
- View demand forecasting recommendations.

### NGO
- Register an NGO account.
- Wait for staff approval before accessing the NGO dashboard.
- Browse available surplus food.
- Claim available food donations.
- View personal food claim history.

## Technology Stack

| Layer | Technologies |
|---|---|
| Frontend | React, TypeScript, Vite |
| Styling | CSS |
| Backend | Python, FastAPI |
| Database | PostgreSQL |
| ORM | SQLAlchemy |
| Database migrations | Alembic |
| Authentication | JWT |
| API documentation | Swagger / OpenAPI |
| Containerization | Docker, Docker Compose |
| Testing | Pytest |

## Key Technical Implementations

- Role-based access control for students, staff, and NGOs.
- JWT-based authentication.
- Staff-controlled NGO approval workflow.
- Database-backed menu, orders, surplus food, and claims.
- Transactional stock updates and row locking for safer concurrent operations.
- Order lifecycle management.
- Surplus food quantity tracking.
- Demand forecasting using historical order data.
- WebSocket support for real-time updates.
- API validation and error handling.

**Payment note:** Payments are currently simulated. No real payment gateway or financial transactions are integrated.

## Project Structure

```text
SmartCanteen/
│
├── backend/
│   ├── app/
│   │   ├── api/
│   │   ├── core/
│   │   ├── models/
│   │   └── schemas/
│   ├── alembic/
│   ├── tests/
│   ├── create_staff.py
│   ├── seed_menu.py
│   └── requirements.txt
│
├── src/
│   ├── utils/
│   ├── App.tsx
│   ├── data.ts
│   ├── main.tsx
│   ├── styles.css
│   └── types.ts
│
├── docker-compose.yml
├── package.json
└── README.md
```

## Prerequisites

Install the following:

- Node.js 20 or later
- Python 3.11 or later
- Docker Desktop
- Git

## Run the Project Locally

### 1. Clone the repository

```bash
git clone YOUR_GITHUB_REPOSITORY_URL
cd SmartCanteen
```

### 2. Configure the backend

Create your environment file using the example:

```bash
cd backend
copy .env.example .env
cd ..
```

Update the environment variables in `backend/.env` as required. Use a secure JWT secret for your local environment.

### 3. Start the backend and database

From the project root:

```bash
docker compose up --build -d
```

Check the backend health:

```text
http://localhost:8000/health
```

Open interactive API documentation:

```text
http://localhost:8000/docs
```

### 4. Start the frontend

Open another terminal in the project root:

```bash
npm install
npm run dev
```

Open the local URL displayed by Vite, usually:

```text
http://localhost:5173
```

If that port is occupied, Vite may use another port, such as 5174.

## Database Migrations

The database schema is managed using Alembic.

To check the current migration:

```bash
docker compose exec api alembic current
```

To apply migrations manually:

```bash
docker compose exec api alembic upgrade head
```

## Testing

Run backend tests inside the API container:

```bash
docker compose exec api python -m pytest -q
```

Build the frontend:

```bash
npm run build
```

## Important Project Notes

- NGO accounts require staff approval before login.
- Food claim quantities are checked against available surplus stock.
- Order and claim operations use database transactions and locking to help prevent overselling.
- Payment functionality is currently a mock implementation.
- Use environment variables for credentials and secrets. Never commit `.env` files.

## Future Improvements

- Integration with a real payment gateway.
- Production deployment and monitoring.
- Enhanced analytics and demand forecasting.
- Automated notifications for order and donation updates.
- Additional security and performance testing.

## Project Goal

SmartCanteen aims to improve the college canteen experience while supporting food redistribution. By connecting students, staff, and NGOs, the platform helps manage food orders efficiently and makes surplus food available for donation instead of waste.
