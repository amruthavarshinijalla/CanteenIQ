
from datetime import datetime

from pydantic import BaseModel, Field, ConfigDict


class FoodClaimCreate(BaseModel):
    quantity: int = Field(gt=0)


class FoodClaimResponse(BaseModel):
    id: int
    surplus_food_id: int
    ngo_id: int
    quantity: int
    claimed_at: datetime

    model_config = ConfigDict(from_attributes=True)


class StaffFoodClaimResponse(BaseModel):
    id: int
    surplus_food_id: int
    food_name: str
    ngo_id: int
    ngo_name: str
    ngo_email: str
    quantity: int
    claimed_at: datetime
