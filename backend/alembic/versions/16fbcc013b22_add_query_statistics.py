"""Persist query monitoring cursors, observation windows and SQL templates."""

import sqlalchemy as sa
from alembic import op
from sqlalchemy.dialects.postgresql import JSONB

revision = "16fbcc013b22"
down_revision = "8513ebe292ab"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.create_table(
        "query_monitors",
        sa.Column("connection_id", sa.Integer(), sa.ForeignKey("connections.id", ondelete="CASCADE"), primary_key=True),
        sa.Column("stream_id", sa.Uuid(), nullable=False),
        sa.Column("next_poll", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.Column("sampled_at", sa.DateTime(timezone=True)),
        sa.Column("epoch", sa.String()),
        sa.Column("counters", JSONB(), nullable=False),
        sa.Column("error_message", sa.Text()),
    )
    op.create_table(
        "query_windows",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("connection_id", sa.Integer(), sa.ForeignKey("connections.id", ondelete="CASCADE"), nullable=False),
        sa.Column("stream_id", sa.Uuid(), nullable=False),
        sa.Column("started_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("ended_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("normalizer_version", sa.String(), nullable=False),
        sa.Column("skipped", sa.Integer(), nullable=False),
        sa.UniqueConstraint("stream_id", "ended_at"),
    )
    op.create_index("ix_query_windows_connection_id", "query_windows", ["connection_id"])
    op.create_table(
        "query_samples",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("window_id", sa.Integer(), sa.ForeignKey("query_windows.id", ondelete="CASCADE"), nullable=False),
        sa.Column("statement_key", sa.String(), nullable=False),
        sa.Column("template_hash", sa.String(), nullable=False),
        sa.Column("query", sa.Text(), nullable=False),
        sa.Column("calls", sa.BigInteger(), nullable=False),
        sa.Column("total_exec_ms", sa.Float(), nullable=False),
        sa.UniqueConstraint("window_id", "statement_key"),
    )


def downgrade() -> None:
    op.drop_table("query_samples")
    op.drop_table("query_windows")
    op.drop_table("query_monitors")
