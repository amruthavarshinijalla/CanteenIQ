
"""add surplus food table

Revision ID: 9b7478ce1c32
Revises: 1da16e2a3bfa
"""

from alembic import op
import sqlalchemy as sa

revision = '9b7478ce1c32'
down_revision = '1da16e2a3bfa'
branch_labels = None
depends_on = None


def upgrade():
    op.create_table(
        'surplus_food',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('staff_id', sa.Integer(), nullable=False),
        sa.Column('food_name', sa.String(length=150), nullable=False),
        sa.Column('description', sa.Text(), nullable=True),
        sa.Column('quantity', sa.Integer(), nullable=False),
        sa.Column('expiry_time', sa.DateTime(timezone=True), nullable=False),
        sa.Column('status', sa.String(length=20), nullable=False),
        sa.Column(
            'created_at',
            sa.DateTime(timezone=True),
            server_default=sa.text('now()'),
            nullable=False
        ),
        sa.CheckConstraint(
            'quantity > 0',
            name='check_surplus_quantity_positive'
        ),
        sa.ForeignKeyConstraint(['staff_id'], ['users.id']),
        sa.PrimaryKeyConstraint('id')
    )

    op.create_index(
        op.f('ix_surplus_food_id'),
        'surplus_food',
        ['id'],
        unique=False
    )


def downgrade():
    op.drop_index(
        op.f('ix_surplus_food_id'),
        table_name='surplus_food'
    )

    op.drop_table('surplus_food')
