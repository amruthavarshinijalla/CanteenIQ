
from sqlalchemy import (
    Column,
    Integer,
    DateTime,
    ForeignKey,
    CheckConstraint,
    UniqueConstraint
)
from sqlalchemy.sql import func

from app.db.session import Base


class FoodClaim(Base):
    __tablename__ = "food_claims"

    __table_args__ = (
        CheckConstraint(
            "quantity > 0",
            name="check_claim_quantity_positive"
        ),
        UniqueConstraint(
            "surplus_food_id",
            "ngo_id",
            name="unique_ngo_surplus_claim"
        ),
    )

    id = Column(Integer, primary_key=True, index=True)

    surplus_food_id = Column(
        Integer,
        ForeignKey("surplus_food.id"),
        nullable=False
    )

    ngo_id = Column(
        Integer,
        ForeignKey("users.id"),
        nullable=False
    )

    quantity = Column(Integer, nullable=False)

    claimed_at = Column(
        DateTime(timezone=True),
        server_default=func.now(),
        nullable=False
    )
