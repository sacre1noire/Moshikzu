from datetime import datetime, timedelta, timezone
from uuid import uuid4

import jwt
from pwdlib import PasswordHash

from app.core.config import settings
from app.db.base import MAX_INT


password_hasher = PasswordHash.recommended()
JWT_ALGORITHM = "HS256"
JWT_ISSUER = "moshikzu"
JWT_AUDIENCE = "moshikzu-api"


def hash_password(password: str) -> str:
    return password_hasher.hash(password)


def verify_password(password: str, hashed_password: str) -> bool:
    return password_hasher.verify(password, hashed_password)


def create_access_token(user_id: int, session_id: int) -> str:
    now = datetime.now(timezone.utc)
    return jwt.encode(
        {
            "sub": str(user_id),
            "sid": session_id,
            "jti": uuid4().hex,
            "iat": now,
            "exp": now + timedelta(seconds=settings.auth_access_ttl_seconds),
            "iss": JWT_ISSUER,
            "aud": JWT_AUDIENCE,
        },
        settings.jwt_secret.get_secret_value(),
        algorithm=JWT_ALGORITHM,
    )


def read_access_token(token: str) -> tuple[int, int]:
    claims = jwt.decode(
        token,
        settings.jwt_secret.get_secret_value(),
        algorithms=[JWT_ALGORITHM],
        issuer=JWT_ISSUER,
        audience=JWT_AUDIENCE,
        options={"require": ["sub", "sid", "jti", "iat", "exp"]},
    )
    user_id = int(claims["sub"])
    session_id = claims["sid"]
    if not (1 <= user_id <= MAX_INT and type(session_id) is int and 1 <= session_id <= MAX_INT):
        raise jwt.InvalidTokenError("Invalid access token claims")
    return user_id, session_id
