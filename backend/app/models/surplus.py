
from sqlalchemy import (
    Column,
    Integer,
    String,
    Text,
    DateTime,
    ForeignKey,
    CheckConstraint
)
from sqlalchemy.sql import func

from app.db.session import Base


class SurplusFood(Base):

    __tablename__ = "surplus_food"

    __table_args__ = (
        CheckConstraint(
            "quantity >= 0",
            name="check_surplus_quantity_positive"
        ),
    )

    id = Column(Integer, primary_key=True, index=True)

    staff_id = Column(
        Integer,
        ForeignKey("users.id"),
        nullable=False
    )

    food_name = Column(String(150), nullable=False)

    description = Column(Text, nullable=True)

    quantity = Column(Integer, nullable=False)

    expiry_time = Column(DateTime(timezone=True), nullable=False)

    status = Column(
        String(20),
        nullable=False,
        default="available"
    )

    created_at = Column(
        DateTime(timezone=True),
        server_default=func.now(),
        nullable=False
    )
