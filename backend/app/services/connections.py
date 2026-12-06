from sqlalchemy import select

from app.models.connection import Connection


def create_connection(db, data, owner_id):
    connection = Connection(owner_id=owner_id, **data.model_dump())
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
    for key, value in data.model_dump(exclude_unset=True, exclude_none=True).items():
        setattr(connection, key, value)
    db.commit()
    db.refresh(connection)
    return connection


def delete_connection(db, connection):
    db.delete(connection)
    db.commit()
