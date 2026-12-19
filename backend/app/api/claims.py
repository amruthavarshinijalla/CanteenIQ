
from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.db.session import get_db
from app.api.deps import require_roles
from app.models.user import User, UserRole
from app.models.surplus import SurplusFood
from app.models.claim import FoodClaim
from app.schemas.claim import (
    FoodClaimCreate,
    FoodClaimResponse,
    StaffFoodClaimResponse
)

router = APIRouter(
    prefix="/api/claims",
    tags=["Food Claims"]
)


# Staff can view all NGO claims
@router.get(
    "/",
    response_model=list[StaffFoodClaimResponse]
)
def get_all_claims(
    db: Session = Depends(get_db),
    staff: User = Depends(require_roles(UserRole.staff))
):
    claims = (
        db.query(
            FoodClaim.id,
            FoodClaim.surplus_food_id,
            SurplusFood.food_name,
            FoodClaim.ngo_id,
            User.name.label("ngo_name"),
            User.email.label("ngo_email"),
            FoodClaim.quantity,
            FoodClaim.claimed_at
        )
        .join(
            SurplusFood,
            FoodClaim.surplus_food_id == SurplusFood.id
        )
        .join(
            User,
            FoodClaim.ngo_id == User.id
        )
        .order_by(FoodClaim.claimed_at.desc())
        .all()
    )

    return claims


# NGO can view its own claims
@router.get(
    "/my",
    response_model=list[FoodClaimResponse]
)
def get_my_claims(
    db: Session = Depends(get_db),
    ngo: User = Depends(require_roles(UserRole.ngo))
):
    claims = (
        db.query(FoodClaim)
        .filter(FoodClaim.ngo_id == ngo.id)
        .order_by(FoodClaim.claimed_at.desc())
        .all()
    )

    return claims


# NGO can claim surplus food
@router.post(
    "/{surplus_id}",
    response_model=FoodClaimResponse,
    status_code=201
)
def claim_surplus_food(
    surplus_id: int,
    data: FoodClaimCreate,
    db: Session = Depends(get_db),
    ngo: User = Depends(require_roles(UserRole.ngo))
):
    food = (
        db.query(SurplusFood)
        .filter(SurplusFood.id == surplus_id)
        .with_for_update()
        .first()
    )

    if not food:
        raise HTTPException(
            status_code=404,
            detail="Surplus food not found"
        )

    if food.status != "available":
        raise HTTPException(
            status_code=400,
            detail="This food is no longer available"
        )

    if food.expiry_time <= datetime.now(timezone.utc):
        raise HTTPException(
            status_code=400,
            detail="This food has expired"
        )

    if data.quantity > food.quantity:
        raise HTTPException(
            status_code=400,
            detail="Requested quantity exceeds available quantity"
        )

    existing_claim = (
        db.query(FoodClaim)
        .filter(
            FoodClaim.surplus_food_id == surplus_id,
            FoodClaim.ngo_id == ngo.id
        )
        .first()
    )

    if existing_claim:
        raise HTTPException(
            status_code=400,
            detail="This NGO has already claimed this food post"
        )

    claim = FoodClaim(
        surplus_food_id=surplus_id,
        ngo_id=ngo.id,
        quantity=data.quantity
    )

    food.quantity -= data.quantity

    if food.quantity == 0:
        food.status = "claimed"

    try:
        db.add(claim)
        db.commit()
        db.refresh(claim)
        return claim
    except Exception:
        db.rollback()
        raise
