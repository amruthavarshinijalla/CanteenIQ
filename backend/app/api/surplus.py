
from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.db.session import get_db
from app.models.surplus import SurplusFood
from app.models.user import User, UserRole
from app.schemas.surplus import SurplusFoodCreate, SurplusFoodResponse
from app.api.deps import require_roles

router = APIRouter(prefix="/api/surplus", tags=["Surplus Food"])


# Staff can create surplus food posts
@router.post("/", response_model=SurplusFoodResponse, status_code=201)
def create_surplus(
    data: SurplusFoodCreate,
    db: Session = Depends(get_db),
    staff: User = Depends(require_roles(UserRole.staff))
):
    if data.expiry_time <= datetime.now(timezone.utc):
        raise HTTPException(
            status_code=400,
            detail="Expiry time must be in the future"
        )

    food = SurplusFood(
        staff_id=staff.id,
        food_name=data.food_name,
        description=data.description,
        quantity=data.quantity,
        expiry_time=data.expiry_time,
        status="available"
    )

    db.add(food)
    db.commit()
    db.refresh(food)

    return food


# Approved NGOs can view available surplus food
@router.get("/", response_model=list[SurplusFoodResponse])
def get_available_surplus(
    db: Session = Depends(get_db),
    ngo: User = Depends(require_roles(UserRole.ngo))
):
    now = datetime.now(timezone.utc)

    # Find and mark expired food posts
    expired_foods = (
        db.query(SurplusFood)
        .filter(
            SurplusFood.status == "available",
            SurplusFood.expiry_time <= now
        )
        .all()
    )

    for food in expired_foods:
        food.status = "expired"

    db.commit()

    # Return only available, non-expired food
    foods = (
        db.query(SurplusFood)
        .filter(
            SurplusFood.status == "available",
            SurplusFood.expiry_time > now,
            SurplusFood.quantity > 0
        )
        .order_by(SurplusFood.expiry_time.asc())
        .all()
    )

    return foods
