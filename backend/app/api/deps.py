from typing import Annotated

from fastapi import Depends, HTTPException, Path, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from jwt import InvalidTokenError
from sqlalchemy.orm import Session

from app.core.security import read_access_token
from app.db.base import MAX_INT
from app.db.session import get_db
from app.models.user import User
from app.services import analysis_runs as run_service
from app.services.auth_sessions import get_session_user
from app.services import connections as connection_service
from app.services import findings as finding_service
from app.services import query_logs as query_log_service

# Номер записи в адресе: целое от 1 до MAX_INT, иначе FastAPI ответит 422
IdPath = Annotated[int, Path(ge=1, le=MAX_INT)]
DbSession = Annotated[Session, Depends(get_db)]
bearer_scheme = HTTPBearer(auto_error=False)


def get_current_user(
    db: DbSession,
    credentials: Annotated[HTTPAuthorizationCredentials | None, Depends(bearer_scheme)],
) -> User:
    unauthorized = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Invalid or expired access token",
        headers={"WWW-Authenticate": "Bearer"},
    )
    if credentials is None:
        raise unauthorized
    try:
        user_id, session_id = read_access_token(credentials.credentials)
    except (InvalidTokenError, ValueError) as exc:
        raise unauthorized from exc

    user = get_session_user(db, user_id, session_id)
    if user is None:
        raise unauthorized
    return user


CurrentUser = Annotated[User, Depends(get_current_user)]


def get_connection_or_404(db, connection_id, owner_id):
    connection = connection_service.get_connection(db, connection_id, owner_id)
    if connection is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Connection not found")
    return connection


def get_run_or_404(db, run_id, owner_id):
    run = run_service.get_run(db, run_id, owner_id)
    if run is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Run not found")
    return run


def get_finding_or_404(db, finding_id, owner_id):
    finding = finding_service.get_finding(db, finding_id, owner_id)
    if finding is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Finding not found")
    return finding


def get_query_log_or_404(db, entry_id, owner_id):
    entry = query_log_service.get_entry(db, entry_id, owner_id)
    if entry is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Query log entry not found")
    return entry
