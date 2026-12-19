
from collections import defaultdict

from fastapi import APIRouter, Depends, HTTPException, status, BackgroundTasks
from sqlalchemy.orm import Session

from app.db.session import get_db
from app.models.menu import MenuItem
from app.models.order import Order, OrderItem
from app.models.user import User, UserRole
from app.schemas.order import (
    OrderCreate,
    OrderResponse,
    OrderStatusUpdate
)
from app.api.deps import require_roles
from app.websocket_manager import manager

router = APIRouter(prefix="/api/orders", tags=["Orders"])


# 1. Place a new order
@router.post(
    "/",
    response_model=OrderResponse,
    status_code=status.HTTP_201_CREATED
)
def place_order(
    data: OrderCreate,
    background_tasks: BackgroundTasks,
    db: Session = Depends(get_db),
    student: User = Depends(require_roles(UserRole.student))
):
    try:
        quantities = defaultdict(int)

        for item in data.items:
            quantities[item.menu_item_id] += item.quantity

        menu_items = (
            db.query(MenuItem)
            .filter(MenuItem.id.in_(quantities.keys()))
            .order_by(MenuItem.id)
            .with_for_update()
            .all()
        )

        if len(menu_items) != len(quantities):
            raise HTTPException(
                status_code=404,
                detail="Menu item not found"
            )

        total = 0
        order_lines = []

        for menu_item in menu_items:
            quantity = quantities[menu_item.id]

            if not menu_item.is_available:
                raise HTTPException(
                    status_code=400,
                    detail=f"{menu_item.name} is unavailable"
                )

            if menu_item.stock_quantity < quantity:
                raise HTTPException(
                    status_code=400,
                    detail=f"Not enough stock for {menu_item.name}"
                )

            total += menu_item.price * quantity
            order_lines.append((menu_item, quantity))

        order = Order(
            student_id=student.id,
            total_amount=total,
            status="placed",
            payment_status="pending"
        )

        db.add(order)
        db.flush()

        for menu_item, quantity in order_lines:
            menu_item.stock_quantity -= quantity

            db.add(
                OrderItem(
                    order_id=order.id,
                    menu_item_id=menu_item.id,
                    quantity=quantity,
                    unit_price=menu_item.price
                )
            )

        db.commit()
        db.refresh(order)

        background_tasks.add_task(
            manager.broadcast,
            {
                "event": "order_placed",
                "order_id": order.id,
                "student_id": student.id,
                "status": order.status
            }
        )

        return order

    except Exception:
        db.rollback()
        raise


# 2. Get student order history
@router.get("/", response_model=list[OrderResponse])
def get_my_orders(
    db: Session = Depends(get_db),
    student: User = Depends(require_roles(UserRole.student))
):
    return (
        db.query(Order)
        .filter(Order.student_id == student.id)
        .order_by(Order.created_at.desc())
        .all()
    )

# Staff: Get all student orders
@router.get("/staff", response_model=list[OrderResponse])
def get_all_orders(
    db: Session = Depends(get_db),
    staff: User = Depends(require_roles(UserRole.staff))
):
    return (
        db.query(Order)
        .order_by(Order.created_at.desc())
        .all()
    )



# 3. Mock payment
@router.post("/{order_id}/pay", response_model=OrderResponse)
def mock_payment(
    order_id: int,
    background_tasks: BackgroundTasks,
    db: Session = Depends(get_db),
    student: User = Depends(require_roles(UserRole.student))
):
    order = (
        db.query(Order)
        .filter(
            Order.id == order_id,
            Order.student_id == student.id
        )
        .with_for_update()
        .first()
    )

    if not order:
        raise HTTPException(
            status_code=404,
            detail="Order not found"
        )

    if order.status == "cancelled":
        raise HTTPException(
            status_code=400,
            detail="Cannot pay for a cancelled order"
        )

    if order.payment_status == "paid":
        raise HTTPException(
            status_code=400,
            detail="Payment already completed"
        )

    order.payment_status = "paid"

    db.commit()
    db.refresh(order)

    background_tasks.add_task(
        manager.broadcast,
        {
            "event": "payment_completed",
            "order_id": order.id,
            "student_id": student.id,
            "payment_status": order.payment_status
        }
    )

    return order


# 4. Staff updates order status
@router.put("/{order_id}/status", response_model=OrderResponse)
def update_order_status(
    order_id: int,
    data: OrderStatusUpdate,
    background_tasks: BackgroundTasks,
    db: Session = Depends(get_db),
    staff: User = Depends(require_roles(UserRole.staff))
):
    order = (
        db.query(Order)
        .filter(Order.id == order_id)
        .with_for_update()
        .first()
    )

    if not order:
        raise HTTPException(
            status_code=404,
            detail="Order not found"
        )

    allowed_transitions = {
        "placed": ["preparing", "cancelled"],
        "preparing": ["ready", "cancelled"],
        "ready": ["collected", "cancelled"]
    }

    if data.status not in allowed_transitions.get(order.status, []):
        raise HTTPException(
            status_code=400,
            detail="Invalid order status transition"
        )

    if data.status == "cancelled":

        if order.payment_status == "paid":
            raise HTTPException(
                status_code=400,
                detail="Paid orders cannot be cancelled without a refund"
            )

        for item in order.items:
            menu_item = db.get(MenuItem, item.menu_item_id)

            if menu_item:
                menu_item.stock_quantity += item.quantity

    order.status = data.status

    db.commit()
    db.refresh(order)

    background_tasks.add_task(
        manager.broadcast,
        {
            "event": "order_status_updated",
            "order_id": order.id,
            "student_id": order.student_id,
            "status": order.status
        }
    )

    return order
