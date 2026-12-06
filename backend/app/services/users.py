from psycopg.errors import UniqueViolation
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.core.errors import ConflictError
from app.core.security import hash_password, verify_password
from app.models.user import User
from app.schemas.user import UserCreate, UserLogin


DUMMY_PASSWORD_HASH = hash_password("registration-login-timing-placeholder")


def create_user(db: Session, data: UserCreate) -> User:
    user = User(
        email=data.email,
        password_hash=hash_password(data.password.get_secret_value()),
    )
    db.add(user)

    try:
        db.commit()
    except IntegrityError as exc:
        db.rollback()
        if isinstance(exc.orig, UniqueViolation) and exc.orig.diag.constraint_name == "users_email_key":
            raise ConflictError("Email already registered") from exc
        raise

    db.refresh(user)
    return user


def authenticate_user(db: Session, data: UserLogin) -> User | None:
    user = db.scalar(select(User).where(User.email == data.email))
    password_hash = user.password_hash if user is not None else DUMMY_PASSWORD_HASH
    if verify_password(data.password.get_secret_value(), password_hash):
        return user
    return None
