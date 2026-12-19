
"""Add menu items table

Revision ID: 4aee8a242b6a
Revises: 0001_create_users
"""
from alembic import op
import sqlalchemy as sa

revision = "4aee8a242b6a"
down_revision = "0001_create_users"
branch_labels = None
depends_on = None


def upgrade():
    op.create_table(
        "menu_items",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("name", sa.String(120), nullable=False),
        sa.Column("description", sa.Text(), nullable=True),
        sa.Column("price", sa.Numeric(10, 2), nullable=False),
        sa.Column("category", sa.String(80), nullable=False),
        sa.Column("stock_quantity", sa.Integer(), nullable=False, server_default="0"),
        sa.Column("is_available", sa.Boolean(), nullable=False, server_default=sa.true()),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            server_default=sa.func.now(),
            nullable=False
        ),
        sa.Column(
            "updated_at",
            sa.DateTime(timezone=True),
            server_default=sa.func.now(),
            nullable=False
        ),
        sa.CheckConstraint("price > 0", name="check_menu_price_positive"),
        sa.CheckConstraint(
            "stock_quantity >= 0",
            name="check_menu_stock_nonnegative"
        )
    )

    op.create_index(
        "ix_menu_items_id",
        "menu_items",
        ["id"],
        unique=False
    )


def downgrade():
    op.drop_index("ix_menu_items_id", table_name="menu_items")
    op.drop_table("menu_items")
