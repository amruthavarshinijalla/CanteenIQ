\# CanteenIQ – Full-Stack Canteen \& Food Rescue Platform



CanteenIQ is a full-stack college canteen management and food-rescue platform designed to simplify food ordering, streamline kitchen operations, and reduce food waste.



It provides dedicated interfaces for Students, Staff, and NGOs, connecting food ordering, kitchen management, and surplus food redistribution through a centralized platform.



\## Live Demo



| Component | Link |

|---|---|

| Frontend | \[CanteenIQ Application](https://canteeniq-frontend.onrender.com) |

| Backend | \[Backend API](https://canteeniq-api.onrender.com) |

| API Specification | \[OpenAPI JSON](https://canteeniq-api.onrender.com/openapi.json) |

| Health Check | \[Backend Health](https://canteeniq-api.onrender.com/health) |



\## Project Highlights



\- Three role-based interfaces for Students, Staff, and NGOs.

\- Real-time order updates using WebSockets.

\- Inventory updates during order processing.

\- Surplus food redistribution to reduce food waste.

\- NGO registration and approval workflow.

\- Containerized backend and database deployment.



\## Application Screenshots



\### Student Experience



!\[Student Dashboard](docs/screenshots/01-student-home.webp)



!\[Student Menu](docs/screenshots/02-student-menu.webp)



!\[Order Tracking](docs/screenshots/07-order-tracking.webp)



\### Staff Operations



!\[Staff Dashboard](docs/screenshots/09-staff-overview.webp)



!\[Kitchen Queue](docs/screenshots/10-staff-kitchen-queue.webp)



\### Food Rescue



!\[Surplus Food Management](docs/screenshots/12-staff-surplus-food.webp)



\## Features



\### Student



\- Secure registration and login.

\- Browse available food items.

\- Add food items to cart.

\- Place orders with simulated payment.

\- Track order progress.

\- View order history and pickup information.



\### Staff



\- Staff dashboard with order statistics.

\- Kitchen order management.

\- Update order statuses.

\- Manage food menu and inventory.

\- Create surplus food listings.

\- Review and approve NGO registrations.

\- Monitor NGO claims.

\- View food demand predictions.



\### NGO



\- NGO registration and staff approval.

\- Browse available surplus food.

\- View food details and available quantities.

\- Claim surplus food.

\- View claim history.



\## Technology Stack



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



\## System Architecture



```mermaid

flowchart TD

&#x20;   A\[Student] --> F\[React Frontend]

&#x20;   B\[Staff] --> F

&#x20;   C\[NGO] --> F



&#x20;   F --> G\[FastAPI Backend]



&#x20;   G --> H\[JWT Authentication]

&#x20;   G --> I\[REST APIs]

&#x20;   G --> J\[WebSockets]



&#x20;   I --> K\[SQLAlchemy ORM]

&#x20;   K --> L\[(PostgreSQL Database)]



&#x20;   G --> M\[Order Management]

&#x20;   G --> N\[Surplus Food Management]

&#x20;   G --> O\[Demand Predictions]

```



\## Key Technical Implementations



\- Role-based access control for Student, Staff, and NGO users.

\- JWT authentication and bcrypt password hashing.

\- PostgreSQL database integration using SQLAlchemy.

\- Alembic database migrations.

\- WebSocket-based order updates.

\- Inventory updates during order processing.

\- NGO approval workflow.

\- Surplus food donation and claim management.

\- Demand prediction using historical order information.

\- Backend testing using Pytest.



\## API Endpoints



| Functionality | Endpoint |

|---|---|

| Registration | `/api/auth/register` |

| Login | `/api/auth/login` |

| Current User | `/api/auth/me` |

| Pending NGO Requests | `/api/auth/ngo/pending` |

| Approve NGO | `/api/auth/ngo/{user\_id}/approve` |

| Menu | `/api/menu/` |

| Orders | `/api/orders/` |

| Staff Orders | `/api/orders/staff` |

| Update Order Status | `/api/orders/{order\_id}/status` |

| Surplus Food | `/api/surplus/` |

| Claims | `/api/claims/` |

| My Claims | `/api/claims/my` |

| Demand Predictions | `/api/demand/predictions` |

| WebSocket | `/ws/orders` |

| Health Check | `/health` |



\## Project Structure



```text

CanteenIQ/

├── backend/

│   ├── app/

│   ├── alembic/

│   ├── tests/

│   ├── requirements.txt

│   └── Dockerfile

│

├── frontend/

│   ├── src/

│   └── package.json

│

├── docs/

│   └── screenshots/

│       ├── 01-student-home.webp

│       ├── 02-student-menu.webp

│       ├── 03-student-cart.webp

│       ├── 04-pickup-time.webp

│       ├── 05-order-confirmation.webp

│       ├── 06-active-order-dashboard.webp

│       ├── 07-order-tracking.webp

│       ├── 08-order-history.webp

│       ├── 09-staff-overview.webp

│       ├── 10-staff-kitchen-queue.webp

│       ├── 11-staff-menu-availability.webp

│       └── 12-staff-surplus-food.webp

│

├── docker-compose.yml

└── README.md

```



\## Local Setup



\### Prerequisites



\- Git

\- Docker Desktop

\- Node.js and npm

\- Python 3.12+ (for running backend tools and tests outside Docker)



\### 1. Clone Repository



```bash

git clone https://github.com/amruthavarshinijalla/CanteenIQ.git

cd CanteenIQ

```



\### 2. Configure Environment Variables



Configure the environment variables required by the backend and frontend using the project's environment configuration.



Ensure the database connection and frontend API URL match your local setup.



Do not commit `.env` files or private credentials to the repository.



\### 3. Start Backend and Database Using Docker



From the project root directory:



```bash

docker compose up --build

```



This starts the services defined in Docker Compose, including the backend and PostgreSQL database.



\### 4. Start Frontend



Open another terminal:



```bash

cd frontend

npm install

npm run dev

```



If required, configure the frontend API URL:



```env

VITE\_API\_URL=http://127.0.0.1:8000

```



Open the local frontend URL displayed in the terminal.



\## Testing



Run backend tests from the configured backend environment:



```bash

pytest -v

```



\## Demo Access



\- \*\*Student:\*\* Register directly through the application.

\- \*\*Staff:\*\* Demo credentials are available upon request.

\- \*\*NGO:\*\* Register and wait for staff approval.



Staff passwords and private environment variables are intentionally excluded from this public repository.



\## Future Improvements



\- Real payment gateway integration.

\- Enhanced demand forecasting.

\- Advanced analytics and reporting.

\- Improved order and claim notifications.

\- QR-based pickup verification.

\- Expanded automated testing and monitoring.



\## Project Goal



CanteenIQ aims to improve campus food management while reducing food waste by connecting students, canteen staff, and registered NGOs through a unified full-stack platform.



\---



\*\*Built with React, TypeScript, FastAPI, PostgreSQL, and Docker.\*\*

