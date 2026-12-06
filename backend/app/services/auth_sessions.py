from datetime import datetime, timedelta, timezone
from hashlib import sha256
from secrets import token_urlsafe

from sqlalchemy import func, select, update
from sqlalchemy.orm import Session

from app.core.config import settings
from app.models.auth_session import AuthSession
from app.models.user import User


def hash_refresh_token(token: str) -> str:
    return sha256(token.encode()).hexdigest()


def create_session(db: Session, user_id: int) -> tuple[AuthSession, str]:
    refresh_token = token_urlsafe(32)
    session = AuthSession(
        user_id=user_id,
        refresh_token_hash=hash_refresh_token(refresh_token),
        expires_at=datetime.now(timezone.utc) + timedelta(seconds=settings.auth_refresh_ttl_seconds),
    )
    db.add(session)
    db.commit()
    db.refresh(session)
    return session, refresh_token


def get_refresh_session(db: Session, refresh_token: str) -> AuthSession | None:
    return db.scalar(
        select(AuthSession)
        .where(
            AuthSession.refresh_token_hash == hash_refresh_token(refresh_token),
            AuthSession.revoked_at.is_(None),
            AuthSession.expires_at > func.now(),
        )
        .with_for_update()
    )


def revoke_session(db: Session, refresh_token: str) -> None:
    db.execute(
        update(AuthSession)
        .where(
            AuthSession.refresh_token_hash == hash_refresh_token(refresh_token),
            AuthSession.revoked_at.is_(None),
        )
        .values(revoked_at=func.now())
    )
    db.commit()


def get_session_user(db: Session, user_id: int, session_id: int) -> User | None:
    return db.scalar(
        select(User)
        .join(AuthSession, AuthSession.user_id == User.id)
        .where(
            User.id == user_id,
            AuthSession.id == session_id,
            AuthSession.revoked_at.is_(None),
            AuthSession.expires_at > func.now(),
        )
    )
