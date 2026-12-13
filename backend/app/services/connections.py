from sqlalchemy import delete, select

from app.core.connection_passwords import encrypt_password
from app.models.connection import Connection
from app.models.query_stats import QueryMonitor


def create_connection(db, data, owner_id):
    connection = Connection(
        owner_id=owner_id,
        encrypted_password=encrypt_password(data.password),
        **data.model_dump(exclude={"password"}),
    )
    db.add(connection)
    db.commit()
    db.refresh(connection)
    return connection


def get_connections(db, owner_id):
    return db.scalars(
        select(Connection).where(Connection.owner_id == owner_id).order_by(Connection.id.desc())
    ).all()


def get_connection(db, connection_id, owner_id):
    return db.scalar(select(Connection).where(Connection.id == connection_id, Connection.owner_id == owner_id))


def update_connection(db, connection, data):
    changes = data.model_dump(exclude_unset=True, exclude_none=True)
    db.refresh(connection, with_for_update=True)
    target_fields = {"host", "port", "database", "username"}
    if "password" in changes or any(changes[key] != getattr(connection, key) for key in target_fields & changes.keys()):
        # После смены реквизитов пользователь включает сбор для новой цели отдельно.
        db.execute(delete(QueryMonitor).where(QueryMonitor.connection_id == connection.id))
    if "password" in changes:
        connection.encrypted_password = encrypt_password(changes.pop("password"))
    for key, value in changes.items():
        setattr(connection, key, value)
    db.commit()
    db.refresh(connection)
    return connection


def delete_connection(db, connection):
    db.delete(connection)
    db.commit()
