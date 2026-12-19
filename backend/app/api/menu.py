
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.db.session import get_db
from app.models.menu import MenuItem
from app.models.user import User, UserRole
from app.schemas.menu import (
    MenuItemCreate,
    MenuItemUpdate,
    MenuItemResponse
)
from app.api.deps import require_roles


router = APIRouter(prefix="/api/menu", tags=["Menu"])


# View active food items, including sold-out items (public)
@router.get("/", response_model=list[MenuItemResponse])
def get_menu(db: Session = Depends(get_db)):
    return (
        db.query(MenuItem)
        .filter(MenuItem.is_active == True)
        .order_by(MenuItem.id)
        .all()
    )


# View one available food item (public)
@router.get("/{item_id}", response_model=MenuItemResponse)
def get_menu_item(item_id: int, db: Session = Depends(get_db)):
    item = db.get(MenuItem, item_id)

    if not item or not item.is_available or item.stock_quantity <= 0:
        raise HTTPException(
            status_code=404,
            detail="Menu item not found or unavailable"
        )

    return item


# Add a food item (staff only)
@router.post(
    "/",
    response_model=MenuItemResponse,
    status_code=status.HTTP_201_CREATED
)
def create_menu_item(
    data: MenuItemCreate,
    db: Session = Depends(get_db),
    staff: User = Depends(require_roles(UserRole.staff))
):
    item = MenuItem(**data.model_dump())

    db.add(item)
    db.commit()
    db.refresh(item)

    return item


# Update a food item (staff only)
@router.put("/{item_id}", response_model=MenuItemResponse)
def update_menu_item(
    item_id: int,
    data: MenuItemUpdate,
    db: Session = Depends(get_db),
    staff: User = Depends(require_roles(UserRole.staff))
):
    item = db.get(MenuItem, item_id)

    if not item:
        raise HTTPException(status_code=404, detail="Menu item not found")

    updates = data.model_dump(exclude_unset=True)

    for field in ("name", "price", "category", "stock_quantity", "is_available"):
        if field in updates and updates[field] is None:
            raise HTTPException(
                status_code=422,
                detail=f"{field} cannot be null"
            )

    for field, value in updates.items():
        setattr(item, field, value)

    db.commit()
    db.refresh(item)

    return item


# Deactivate a food item instead of permanently deleting it (staff only)
@router.delete("/{item_id}")
def delete_menu_item(
    item_id: int,
    db: Session = Depends(get_db),
    staff: User = Depends(require_roles(UserRole.staff))
):
    item = db.get(MenuItem, item_id)

    if not item:
        raise HTTPException(status_code=404, detail="Menu item not found")

    item.is_active = False
    db.commit()

    return {"message": "Menu item deactivated successfully"}
