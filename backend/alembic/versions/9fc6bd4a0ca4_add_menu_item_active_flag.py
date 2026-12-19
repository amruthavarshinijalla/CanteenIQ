"""add menu item active flag

Revision ID: 9fc6bd4a0ca4
Revises: 643e4c0cebfd
Create Date: 2026-12-18 00:49:51.370188
"""
from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

revision = '9fc6bd4a0ca4'
down_revision = '643e4c0cebfd'
branch_labels = None
depends_on = None

def upgrade():
    op.add_column(
        'menu_items',
        sa.Column(
            'is_active',
            sa.Boolean(),
            nullable=False,
            server_default=sa.true()
        )
    )


def downgrade():
    op.drop_column('menu_items', 'is_active')
