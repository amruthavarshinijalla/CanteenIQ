
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api.auth import router as auth_router
from app.api.menu import router as menu_router
from app.api.orders import router as orders_router
from app.api.websocket import router as websocket_router
from app.api.surplus import router as surplus_router
from app.api.claims import router as claims_router
from app.api.demand import router as demand_router
from app.core.config import settings


app = FastAPI(
    title="SmartCanteen API",
    version="0.3.0",
    description="Full-stack canteen and food-rescue platform"
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        origin.strip()
        for origin in settings.cors_origins.split(",")
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"]
)

app.include_router(auth_router)
app.include_router(menu_router)
app.include_router(orders_router)
app.include_router(websocket_router)
app.include_router(surplus_router)
app.include_router(claims_router)
app.include_router(demand_router)


@app.get("/health", tags=["Health"])
def health():
    return {
        "status": "ok",
        "service": "smartcanteen-api"
    }
@app.get("/", tags=["Health"])
def root():
    return {
        "message": "Welcome to CanteenIQ API",
        "status": "running",
        "documentation": "/docs"
    }
