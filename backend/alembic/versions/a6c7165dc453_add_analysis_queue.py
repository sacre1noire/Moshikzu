"""Track worker jobs without scheduling old manual analysis runs."""

import sqlalchemy as sa
from alembic import op

revision = "a6c7165dc453"
down_revision = "f36208ba9a42"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.add_column("analysis_runs", sa.Column("automatic", sa.Boolean(), nullable=False, server_default=sa.false()))
    op.add_column("analysis_runs", sa.Column("claimed_at", sa.DateTime(timezone=True)))
    op.add_column("analysis_runs", sa.Column("error_message", sa.Text()))
    op.create_index(
        "uq_active_analysis_per_connection",
        "analysis_runs",
        ["connection_id"],
        unique=True,
        postgresql_where=sa.text("automatic AND status IN ('pending', 'running')"),
    )


def downgrade() -> None:
    op.drop_index("uq_active_analysis_per_connection", table_name="analysis_runs")
    op.drop_column("analysis_runs", "error_message")
    op.drop_column("analysis_runs", "claimed_at")
    op.drop_column("analysis_runs", "automatic")
