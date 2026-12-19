from pydantic import BaseModel


class DemandPredictionResponse(BaseModel):
    menu_item_id: int
    food_name: str
    total_orders: int
    average_daily_demand: float
    predicted_demand: int
    actual_demand: int
    prediction_accuracy: float | None = None
    recommendation: str