"""Track customer-reported and merchant-matched UPI references."""

from alembic import op
import sqlalchemy as sa

revision = '0007'
down_revision = '0006'


def upgrade():
    with op.batch_alter_table('payments') as table:
        table.add_column(sa.Column('upi_claim', sa.String(12), nullable=True))
        table.add_column(sa.Column('upi_bank_reference', sa.String(12), nullable=True))
        table.create_unique_constraint('uq_payments_upi_bank_reference', ['org_id', 'upi_bank_reference'])


def downgrade():
    raise RuntimeError('Bank confirmation references require a forward migration')
