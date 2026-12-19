"""allow zero quantity for claimed surplus

Revision ID: 643e4c0cebfd
Revises: b35b94d043c9
"""
from alembic import op

revision = "643e4c0cebfd"
down_revision = "b35b94d043c9"
branch_labels = None
depends_on = None


def upgrade():
    op.drop_constraint(
        "check_surplus_quantity_positive",
        "surplus_food",
        type_="check"
    )

    op.create_check_constraint(
        "check_surplus_quantity_positive",
        "surplus_food",
        "quantity >= 0"
    )


def downgrade():
    op.drop_constraint(
        "check_surplus_quantity_positive",
        "surplus_food",
        type_="check"
    )

    op.create_check_constraint(
        "check_surplus_quantity_positive",
        "surplus_food",
        "quantity > 0"
    )