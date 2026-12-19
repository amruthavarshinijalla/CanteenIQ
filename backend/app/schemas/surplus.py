
from datetime import datetime
from pydantic import BaseModel, Field, ConfigDict


class SurplusFoodCreate(BaseModel):
    food_name: str = Field(min_length=2, max_length=150)
    description: str | None = None
    quantity: int = Field(gt=0)
    expiry_time: datetime


class SurplusFoodResponse(BaseModel):
    id: int
    staff_id: int
    food_name: str
    description: str | None
    quantity: int
    expiry_time: datetime
    status: str
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)
