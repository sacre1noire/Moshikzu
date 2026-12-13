"""Identify automatic findings by rule, schema, table and affected columns."""

import sqlalchemy as sa
from alembic import op
from sqlalchemy.dialects.postgresql import JSONB

revision = "8513ebe292ab"
down_revision = "a6c7165dc453"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.add_column("findings", sa.Column("schema_name", sa.String(255)))
    op.add_column("findings", sa.Column("rule_code", sa.String(64)))
    op.add_column("findings", sa.Column("affected_columns", JSONB()))


def downgrade() -> None:
    op.drop_column("findings", "affected_columns")
    op.drop_column("findings", "rule_code")
    op.drop_column("findings", "schema_name")
