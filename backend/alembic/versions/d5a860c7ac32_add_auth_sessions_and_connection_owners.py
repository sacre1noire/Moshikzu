"""add auth sessions and connection owners

Revision ID: d5a860c7ac32
Revises: 68eab83eba83
"""

import sqlalchemy as sa
from alembic import op


revision = "d5a860c7ac32"
down_revision = "68eab83eba83"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.create_table(
        "auth_sessions",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("user_id", sa.Integer(), sa.ForeignKey("users.id", ondelete="CASCADE"), nullable=False),
        sa.Column("refresh_token_hash", sa.String(64), nullable=False, unique=True),
        sa.Column("expires_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("revoked_at", sa.DateTime(timezone=True)),
    )
    op.create_index("ix_auth_sessions_user_id", "auth_sessions", ["user_id"])

    # Старые подключения сохраняем. Доступ появится после явного назначения владельца.
    op.add_column("connections", sa.Column("owner_id", sa.Integer(), nullable=True))
    op.create_foreign_key(
        "fk_connections_owner_id_users", "connections", "users", ["owner_id"], ["id"], ondelete="SET NULL"
    )
    op.create_index("ix_connections_owner_id", "connections", ["owner_id"])


def downgrade() -> None:
    op.drop_index("ix_connections_owner_id", table_name="connections")
    op.drop_constraint("fk_connections_owner_id_users", "connections", type_="foreignkey")
    op.drop_column("connections", "owner_id")
    op.drop_index("ix_auth_sessions_user_id", table_name="auth_sessions")
    op.drop_table("auth_sessions")
