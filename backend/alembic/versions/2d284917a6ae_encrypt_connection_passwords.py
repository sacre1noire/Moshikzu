"""Encrypt existing PostgreSQL connection passwords."""

import sqlalchemy as sa
from alembic import op

from app.core.connection_passwords import decrypt_password, encrypt_password

revision = "2d284917a6ae"
down_revision = "d5a860c7ac32"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.alter_column("connections", "password", new_column_name="encrypted_password")
    db = op.get_bind()
    rows = db.execute(sa.text("SELECT id, encrypted_password FROM connections"))
    for connection_id, password in rows:
        encrypted = encrypt_password(password)
        if decrypt_password(encrypted) != password:
            raise RuntimeError("Connection password verification failed")
        db.execute(
            sa.text("UPDATE connections SET encrypted_password = :value WHERE id = :id"),
            {"id": connection_id, "value": encrypted},
        )


def downgrade() -> None:
    op.alter_column("connections", "encrypted_password", new_column_name="password")
    db = op.get_bind()
    rows = db.execute(sa.text("SELECT id, password FROM connections"))
    for connection_id, encrypted in rows:
        db.execute(
            sa.text("UPDATE connections SET password = :value WHERE id = :id"),
            {"id": connection_id, "value": decrypt_password(encrypted)},
        )
