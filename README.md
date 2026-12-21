# CanteenIQ – Full-Stack Canteen & Food Rescue Platform

CanteenIQ is a full-stack canteen management and food rescue platform designed to simplify campus food ordering, streamline kitchen operations, and reduce food wastage through surplus food redistribution.

The platform provides separate interfaces for Students, Staff, and NGOs, with real-time order updates, inventory management, NGO approval, surplus food claims, and demand forecasting.

## Live Application

| Component | Link |
|---|---|
| Frontend Application | https://canteeniq-frontend.onrender.com |
| Backend API | https://canteeniq-api.onrender.com |
| API Specification (OpenAPI JSON) | https://canteeniq-api.onrender.com/openapi.json |
| Backend Health Check | https://canteeniq-api.onrender.com/health |

## User Roles and Features

### 1. Student

- Register and log in securely.
- Browse available food items.
- View menu and item availability.
- Add items to cart.
- Place food orders.
- Complete simulated payments.
- Track order status.
- View previous orders.

### 2. Staff

- Access the staff dashboard.
- View and manage student orders.
- Monitor kitchen operations.
- Update order statuses.
- Add, update, and manage menu items.
- Manage food inventory.
- Monitor surplus food.
- Review NGO registration requests.
- Approve eligible NGOs.
- Monitor surplus food claims.
- View demand forecasting results.

### 3. NGO

- Register an NGO account.
- Access the platform after staff approval.
- Browse available surplus food.
- Claim available surplus food.
- View personal claim history.

## Technology Stack

| Layer | Technologies |
|---|---|
| Frontend | React, TypeScript, Vite |
| Backend | Python, FastAPI |
| Database | PostgreSQL |
| ORM | SQLAlchemy |
| Migrations | Alembic |
| Authentication | JWT, bcrypt |
| Real-Time Communication | WebSockets |
| Containerization | Docker, Docker Compose |
| Testing | Pytest |
| Deployment | Render |

## System Architecture

```mermaid
flowchart TD
    A[Student / Staff / NGO] --> B[React Frontend]
    B --> C[FastAPI Backend]
    C --> D[JWT Authentication]
    C --> E[SQLAlchemy ORM]
    E --> F[(PostgreSQL Database)]
    C --> G[WebSocket Communication]
    C --> H[Demand Forecasting]
    C --> I[Surplus Food Management]
```

## Key Technical Implementations

- **JWT Authentication:** Secure user authentication and role-based access.
- **Password Hashing:** Passwords are hashed using bcrypt.
- **REST API:** FastAPI endpoints for application operations.
- **Database Management:** PostgreSQL with SQLAlchemy ORM.
- **Database Migrations:** Alembic for schema version control.
- **Real-Time Updates:** WebSocket-based order status notifications.
- **Inventory Management:** Updates food availability when orders are placed.
- **Surplus Food Management:** Allows NGOs to claim available surplus food.
- **Demand Forecasting:** Provides predictions based on available order history.
- **Containerization:** Docker and Docker Compose for local deployment.
- **Automated Testing:** Pytest-based backend testing.

## API Endpoints

| Module | Endpoint | Purpose |
|---|---|---|
| Authentication | `/api/auth/register` | User registration |
| Authentication | `/api/auth/login` | User login |
| Authentication | `/api/auth/me` | Current user details |
| Authentication | `/api/auth/ngo/pending` | Pending NGO requests |
| Menu | `/api/menu/` | Retrieve menu |
| Orders | `/api/orders/` | Create and retrieve orders |
| Orders | `/api/orders/staff` | Staff order management |
| Orders | `/api/orders/{order_id}/pay` | Simulated payment |
| Orders | `/api/orders/{order_id}/status` | Update order status |
| Surplus | `/api/surplus/` | Manage surplus food |
| Claims | `/api/claims/` | Manage food claims |
| Demand | `/api/demand/predictions` | Demand predictions |
| WebSocket | `/ws/orders` | Real-time order updates |
| Health | `/health` | Backend health status |

## Project Structure

```text
CanteenIQ/
│
├── backend/
│   ├── app/
│   │   ├── api/
│   │   ├── core/
│   │   ├── db/
│   │   ├── models/
│   │   ├── schemas/
│   │   └── main.py
│   │
│   ├── alembic/
│   ├── tests/
│   ├── create_staff.py
│   ├── seed_menu.py
│   ├── requirements.txt
│   └── Dockerfile
│
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   ├── pages/
│   │   ├── utils/
│   │   ├── App.tsx
│   │   └── main.tsx
│   └── package.json
│
├── docker-compose.yml
└── README.md
```

## Installation and Local Setup

### Prerequisites

- Python 3.12+
- Node.js and npm
- PostgreSQL 16 or Docker
- Git

### 1. Clone the repository

```bash
git clone https://github.com/amruthavarshinijalla/CanteenIQ.git

cd CanteenIQ
```

### 2. Backend Setup

```powershell
cd backend

python -m venv venv

.\venv\Scripts\Activate.ps1

pip install -r requirements.txt
```

Configure the backend environment variables in your local `.env` file. Set the database connection string and other required application settings.

Run database migrations:

```powershell
alembic upgrade head
```

Start the backend:

```powershell
uvicorn app.main:app --reload
```

Backend runs locally at:

```text
http://127.0.0.1:8000
```

### 3. Frontend Setup

Open another terminal:

```powershell
cd frontend

npm install
```

Configure the frontend API URL in `.env`:

```env
VITE_API_URL=http://127.0.0.1:8000
```

Start the frontend:

```powershell
npm run dev
```

Open the local frontend URL displayed in your terminal.

### 4. Docker Setup

From the project root:

```powershell
docker compose up --build
```

## Testing

Run backend tests:

```powershell
cd backend

pytest -v
```

## Recruiter Demo Access

CanteenIQ supports three user roles.

- **Student:** Create an account directly through the application.
- **Staff:** Demo account credentials are available upon request.
- **NGO:** Register an account and wait for staff approval.

For security reasons, staff passwords and private environment variables are not included in this public repository.

## Student Dashboard Screenshots

The student interface provides a complete food-ordering experience, from browsing the menu to tracking orders.

### 1. Student Home Dashboard
<img width="2048" height="1072" alt="image" src="https://github.com/user-attachments/assets/b0dec08a-70a4-45da-881c-09fbeea7fa9f" />


### 2. Food Menu
<img width="2048" height="1094" alt="image" src="https://github.com/user-attachments/assets/2b7a9477-dc76-4695-8680-facf0ca29af5" />


### 3. Shopping Cart
<img width="2048" height="1093" alt="image" src="https://github.com/user-attachments/assets/49ac7a98-085d-486d-8571-7681ae8a7879" />


### 4. Pickup Time Selection
<img width="2048" height="1088" alt="image" src="https://github.com/user-attachments/assets/32b6beed-2653-4723-ae5a-21b09919c9ff" />


### 5. Order Confirmation
<img width="2048" height="1085" alt="image" src="https://github.com/user-attachments/assets/d52df798-3338-4ede-ba99-00a394bfb7bb" />


### 6. Order Tracking
<img width="2048" height="1085" alt="image" src="https://github.com/user-attachments/assets/6a402cc0-c1dc-4470-88cb-7be16251bfc7" />


### 7. Home Dashboard with Active Order
<img width="2048" height="1092" alt="image" src="https://github.com/user-attachments/assets/e6f61b56-2f53-40c1-a5fa-38de13f399e1" />


### 8. Orders and Order History
<img width="2048" height="1101" alt="image" src="https://github.com/user-attachments/assets/5f07310e-55b8-473e-a7b1-9457645ada58" />


## Future Improvements

- Integrate a real payment gateway.
- Improve demand forecasting using additional historical data.
- Add advanced analytics and reporting.
- Introduce enhanced notification functionality.
- Improve automated integration and deployment testing.

## Project Goal

The goal of CanteenIQ is to build a centralized, scalable, and user-friendly campus food management system that improves canteen operations while encouraging food redistribution and reducing food wastage.

---

**Developed as a Full-Stack Development Project.**
