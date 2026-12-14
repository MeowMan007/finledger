"""Store customer-supplied UPI evidence separately from payment records."""

from alembic import op
import sqlalchemy as sa

revision = '0008'
down_revision = '0007'


def upgrade():
    op.create_table(
        'upi_payment_proofs',
        sa.Column('org_id', sa.String(), primary_key=True),
        sa.Column('payment_id', sa.String(), primary_key=True),
        sa.Column('screenshot', sa.LargeBinary(), nullable=False),
        sa.ForeignKeyConstraint(['org_id', 'payment_id'], ['payments.org_id', 'payments.id']),
    )
    if op.get_bind().dialect.name == 'postgresql':
        op.execute('ALTER TABLE upi_payment_proofs ENABLE ROW LEVEL SECURITY')
        op.execute("""
            CREATE POLICY tenant_scope ON upi_payment_proofs
            USING (org_id = current_setting('app.org_id', true))
            WITH CHECK (org_id = current_setting('app.org_id', true))
        """)
        op.execute("""
            DO $$
            BEGIN
                IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'finledger_app') THEN
                    GRANT SELECT, INSERT, UPDATE ON upi_payment_proofs TO finledger_app;
                END IF;
            END $$;
        """)


def downgrade():
    raise RuntimeError('UPI evidence requires a forward migration')
