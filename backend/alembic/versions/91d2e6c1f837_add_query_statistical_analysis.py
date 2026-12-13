"""Store the statistical assessment made when collecting a SQL sample."""

import sqlalchemy as sa
from alembic import op
from sqlalchemy.dialects.postgresql import JSONB

revision = "91d2e6c1f837"
down_revision = "16fbcc013b22"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.add_column("query_samples", sa.Column("statistical_analysis", JSONB(), nullable=True))


def downgrade() -> None:
    op.drop_column("query_samples", "statistical_analysis")
