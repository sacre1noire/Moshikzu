from sqlalchemy import select

from app.models.connection import Connection
from app.models.query_log_entry import QueryLogEntry


def create_entry(db, connection_id, data):
    entry = QueryLogEntry(connection_id=connection_id, **data.model_dump())
    db.add(entry)
    db.commit()
    db.refresh(entry)
    return entry


def get_entries(db, connection_id):
    return db.scalars(
        select(QueryLogEntry)
        .where(QueryLogEntry.connection_id == connection_id)
        .order_by(QueryLogEntry.id.desc())
    ).all()


def get_entry(db, entry_id, owner_id):
    return db.scalar(
        select(QueryLogEntry)
        .join(QueryLogEntry.connection)
        .where(QueryLogEntry.id == entry_id, Connection.owner_id == owner_id)
    )


def update_entry(db, entry, data):
    for key, value in data.model_dump(exclude_unset=True, exclude_none=True).items():
        setattr(entry, key, value)
    db.commit()
    db.refresh(entry)
    return entry


def delete_entry(db, entry):
    db.delete(entry)
    db.commit()
