from typing import Annotated

from fastapi import APIRouter, Cookie, Depends, HTTPException, Request, Response, status
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from fastapi.routing import APIRoute
from app.api.deps import CurrentUser, DbSession
from app.core.config import settings
from app.core.security import create_access_token
from app.models.auth_session import AuthSession
from app.models.user import User
from app.schemas.auth import AccessTokenRead
from app.schemas.user import UserCreate, UserLogin, UserRead
from app.services.auth_sessions import create_session, get_refresh_session, revoke_session
from app.services.users import authenticate_user, create_user


REFRESH_COOKIE = "moshikzu_refresh"
REFRESH_COOKIE_PATH = "/auth"
RefreshCookie = Annotated[str | None, Cookie(alias=REFRESH_COOKIE)]


class AuthRoute(APIRoute):
    def get_route_handler(self):
        handler = super().get_route_handler()

        async def handle_request(request: Request) -> Response:
            try:
                return await handler(request)
            except RequestValidationError as exc:
                # Входные данные могут содержать пароль, поэтому возвращаем только описание ошибки.
                errors = [
                    {"loc": error["loc"], "msg": error["msg"], "type": error["type"]}
                    for error in exc.errors()
                ]
                return JSONResponse(
                    status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
                    content={"detail": errors},
                )

        return handle_request


def require_same_origin(request: Request) -> None:
    origin = request.headers.get("origin")
    if origin is not None and origin != f"{request.url.scheme}://{request.url.netloc}":
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Origin not allowed")


router = APIRouter(
    prefix="/auth", tags=["auth"], route_class=AuthRoute, dependencies=[Depends(require_same_origin)]
)


@router.post("/register", response_model=UserRead, status_code=status.HTTP_201_CREATED)
def register_user(data: UserCreate, db: DbSession) -> User:
    return create_user(db, data)


def access_response(session: AuthSession, response: Response) -> AccessTokenRead:
    response.headers["Cache-Control"] = "no-store"
    return AccessTokenRead(
        access_token=create_access_token(session.user_id, session.id),
        expires_in=settings.auth_access_ttl_seconds,
    )


@router.post("/login", response_model=AccessTokenRead)
def login(data: UserLogin, response: Response, db: DbSession) -> AccessTokenRead:
    user = authenticate_user(db, data)
    if user is None:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid email or password")

    session, refresh_token = create_session(db, user.id)
    response.set_cookie(
        REFRESH_COOKIE,
        refresh_token,
        max_age=settings.auth_refresh_ttl_seconds,
        path=REFRESH_COOKIE_PATH,
        secure=settings.auth_cookie_secure,
        httponly=True,
        samesite="strict",
    )
    return access_response(session, response)


@router.post("/refresh", response_model=AccessTokenRead)
def refresh(response: Response, db: DbSession, refresh_token: RefreshCookie = None) -> AccessTokenRead:
    session = get_refresh_session(db, refresh_token) if refresh_token else None
    if session is None:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid or expired refresh token")

    token = access_response(session, response)
    db.commit()
    return token


@router.get("/me", response_model=UserRead)
def read_current_user(user: CurrentUser, response: Response) -> User:
    response.headers["Cache-Control"] = "no-store"
    return user


@router.post("/logout", status_code=status.HTTP_204_NO_CONTENT)
def logout(response: Response, db: DbSession, refresh_token: RefreshCookie = None) -> None:
    if refresh_token:
        revoke_session(db, refresh_token)
    response.delete_cookie(
        REFRESH_COOKIE,
        path=REFRESH_COOKIE_PATH,
        secure=settings.auth_cookie_secure,
        httponly=True,
        samesite="strict",
    )
    response.headers["Cache-Control"] = "no-store"
