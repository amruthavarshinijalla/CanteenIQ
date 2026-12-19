
from datetime import datetime, timedelta, timezone

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from sqlalchemy import func

from app.db.session import get_db
from app.api.deps import require_roles
from app.models.user import User, UserRole
from app.models.menu import MenuItem
from app.models.order import Order, OrderItem
from app.schemas.demand import DemandPredictionResponse

router = APIRouter(
    prefix="/api/demand",
    tags=["Demand Prediction"]
)


@router.get(
    "/predictions",
    response_model=list[DemandPredictionResponse]
)
def get_demand_predictions(
    db: Session = Depends(get_db),
    staff: User = Depends(require_roles(UserRole.staff))
):
    now = datetime.now(timezone.utc)

    # Forecast: use the latest 14 days to estimate the next 7 days.
    forecast_start = now - timedelta(days=14)

    # Backtest: use the 14 days before the latest 7 days
    # to predict demand in the latest 7 days.
    training_start = now - timedelta(days=21)
    training_end = now - timedelta(days=7)
    evaluation_start = training_end

    menu_items = (
        db.query(MenuItem)
        .filter(MenuItem.is_available == True)
        .all()
    )

    results = []

    for item in menu_items:

        def get_quantity(start, end):
            quantity = (
                db.query(
                    func.coalesce(func.sum(OrderItem.quantity), 0)
                )
                .join(Order, Order.id == OrderItem.order_id)
                .filter(
                    OrderItem.menu_item_id == item.id,
                    Order.created_at >= start,
                    Order.created_at < end,
                    Order.status != "cancelled"
                )
                .scalar()
            )
            return int(quantity)

        # Recent history for the next 7-day forecast.
        recent_quantity = get_quantity(forecast_start, now)

        average_daily_demand = recent_quantity / 14
        predicted_demand = round(average_daily_demand * 7)

        # Historical backtest.
        training_quantity = get_quantity(
            training_start,
            training_end
        )

        actual_demand = get_quantity(
            evaluation_start,
            now
        )

        backtest_prediction = round(
            (training_quantity / 14) * 7
        )

        if training_quantity == 0 and actual_demand == 0:
            accuracy = None
            accuracy_message = (
                "Not enough historical data to calculate accuracy."
            )
        else:
            error = abs(backtest_prediction - actual_demand)

            denominator = max(backtest_prediction, actual_demand)

            accuracy = round(
                max(0, 1 - error / denominator) * 100,
                2
            )

            accuracy_message = (
                f"Historical prediction accuracy: {accuracy}%."
            )

        if recent_quantity == 0:
            recommendation = (
                "No recent orders. Monitor demand before increasing stock. "
                + accuracy_message
            )
        elif item.stock_quantity < predicted_demand:
            recommendation = (
                "Increase stock to meet predicted demand. "
                + accuracy_message
            )
        else:
            recommendation = (
                "Current stock appears sufficient. "
                + accuracy_message
            )

        results.append(
            DemandPredictionResponse(
                menu_item_id=item.id,
                food_name=item.name,
                total_orders=recent_quantity,
                average_daily_demand=round(
                    average_daily_demand, 2
                ),
                predicted_demand=predicted_demand,
                actual_demand=actual_demand,
                prediction_accuracy=accuracy,
                recommendation=recommendation
            )
        )

    return results
