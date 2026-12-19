from datetime import datetime
from decimal import Decimal
from pydantic import BaseModel, Field
from typing import List


class OrderItemCreate(BaseModel):
    menu_item_id: int = Field(gt=0)
    quantity: int = Field(gt=0)


class OrderCreate(BaseModel):
    items: List[OrderItemCreate] = Field(min_length=1)


class OrderItemResponse(BaseModel):
    menu_item_id: int
    quantity: int
    unit_price: Decimal

    class Config:
        from_attributes = True



class OrderResponse(BaseModel):
    id: int
    student_id: int
    total_amount: Decimal
    status: str
    payment_status: str
    created_at: datetime
    items: List[OrderItemResponse]

    class Config:
        from_attributes = True

from typing import Literal

class OrderStatusUpdate(BaseModel):
    status: Literal["preparing", "ready", "collected", "cancelled"]