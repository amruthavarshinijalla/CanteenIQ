
"""add food claims table

Revision ID: b35b94d043c9
Revises: 9b7478ce1c32
"""

from alembic import op
import sqlalchemy as sa

revision = 'b35b94d043c9'
down_revision = '9b7478ce1c32'
branch_labels = None
depends_on = None


def upgrade():
    op.create_table(
        'food_claims',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('surplus_food_id', sa.Integer(), nullable=False),
        sa.Column('ngo_id', sa.Integer(), nullable=False),
        sa.Column('quantity', sa.Integer(), nullable=False),
        sa.Column(
            'claimed_at',
            sa.DateTime(timezone=True),
            server_default=sa.text('now()'),
            nullable=False
        ),
        sa.CheckConstraint(
            'quantity > 0',
            name='check_claim_quantity_positive'
        ),
        sa.ForeignKeyConstraint(
            ['ngo_id'], ['users.id']
        ),
        sa.ForeignKeyConstraint(
            ['surplus_food_id'], ['surplus_food.id']
        ),
        sa.PrimaryKeyConstraint('id'),
        sa.UniqueConstraint(
            'surplus_food_id',
            'ngo_id',
            name='unique_ngo_surplus_claim'
        )
    )

    op.create_index(
        op.f('ix_food_claims_id'),
        'food_claims',
        ['id'],
        unique=False
    )


def downgrade():
    op.drop_index(
        op.f('ix_food_claims_id'),
        table_name='food_claims'
    )
    op.drop_table('food_claims')
