"""Persist the checkout link and captured payment references."""

import sqlalchemy as sa
from alembic import op

revision = '0006'
down_revision = '0005'


def upgrade():
    with op.batch_alter_table('payments') as table:
        table.add_column(sa.Column('provider_link_id', sa.String(), nullable=True))
        table.add_column(sa.Column('provider_checkout_url', sa.String(), nullable=True))
        table.add_column(sa.Column('provider_payment_id', sa.String(), nullable=True))
        table.create_unique_constraint('uq_payments_provider_link', ['provider_link_id'])
        table.create_unique_constraint('uq_payments_provider_payment', ['provider_payment_id'])


def downgrade():
    raise RuntimeError('Payment confirmation references require a forward migration')
