"""Queue SQL windows and store per-connection embedding cache and novelty scores."""

import sqlalchemy as sa
from alembic import op
from sqlalchemy.dialects.postgresql import JSONB

revision = "d0a7e83c4241"
down_revision = "91d2e6c1f837"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.add_column("query_windows", sa.Column("ml_status", sa.String(), nullable=False, server_default="disabled"))
    op.add_column("query_windows", sa.Column("ml_claimed_at", sa.DateTime(timezone=True)))
    op.add_column("query_windows", sa.Column("ml_error", sa.Text()))
    op.create_index("ix_query_windows_ml_status_id", "query_windows", ["ml_status", "id"])
    op.add_column("query_samples", sa.Column("ml_analysis", JSONB()))
    op.create_table(
        "query_embeddings",
        sa.Column("connection_id", sa.Integer(), sa.ForeignKey("connections.id", ondelete="CASCADE"), primary_key=True),
        sa.Column("normalizer_version", sa.String(), primary_key=True),
        sa.Column("model_digest", sa.String(), primary_key=True),
        sa.Column("template_hash", sa.String(), primary_key=True),
        sa.Column("vector", sa.LargeBinary(), nullable=False),
    )


def downgrade() -> None:
    op.drop_table("query_embeddings")
    op.drop_column("query_samples", "ml_analysis")
    op.drop_index("ix_query_windows_ml_status_id", table_name="query_windows")
    op.drop_column("query_windows", "ml_error")
    op.drop_column("query_windows", "ml_claimed_at")
    op.drop_column("query_windows", "ml_status")
