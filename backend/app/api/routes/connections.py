from fastapi import APIRouter, status

from app.api.deps import CurrentUser, DbSession, IdPath, get_connection_or_404
from app.schemas.connection import ConnectionCheck, ConnectionCreate, ConnectionRead, ConnectionUpdate
from app.services import connections as service
from app.services.target_database import TargetDatabaseError, check_connection

router = APIRouter(prefix="/connections", tags=["connections"])


@router.post("", response_model=ConnectionRead, status_code=status.HTTP_201_CREATED)
def create_connection(data: ConnectionCreate, user: CurrentUser, db: DbSession):
    return service.create_connection(db, data, user.id)


@router.get("", response_model=list[ConnectionRead], status_code=status.HTTP_200_OK)
def list_connections(user: CurrentUser, db: DbSession):
    return service.get_connections(db, user.id)


@router.get("/{connection_id}", response_model=ConnectionRead, status_code=status.HTTP_200_OK)
def get_connection(connection_id: IdPath, user: CurrentUser, db: DbSession):
    return get_connection_or_404(db, connection_id, user.id)


@router.post("/{connection_id}/check", response_model=ConnectionCheck)
def check_target(connection_id: IdPath, user: CurrentUser, db: DbSession):
    connection = get_connection_or_404(db, connection_id, user.id)
    # Освобождаем соединение со служебной БД до обращения к внешнему серверу.
    db.expunge(connection)
    db.rollback()
    try:
        check_connection(connection)
    except TargetDatabaseError as error:
        return ConnectionCheck(reachable=False, message=str(error))
    return ConnectionCheck(reachable=True, message="PostgreSQL доступен. Проверочный запрос выполнен.")


@router.patch("/{connection_id}", response_model=ConnectionRead, status_code=status.HTTP_200_OK)
def update_connection(connection_id: IdPath, data: ConnectionUpdate, user: CurrentUser, db: DbSession):
    connection = get_connection_or_404(db, connection_id, user.id)
    return service.update_connection(db, connection, data)


@router.delete("/{connection_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_connection(connection_id: IdPath, user: CurrentUser, db: DbSession):
    connection = get_connection_or_404(db, connection_id, user.id)
    service.delete_connection(db, connection)
