from sqlalchemy import select

from app.core.connection_passwords import encrypt_password
from app.models.connection import Connection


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
