from contextlib import contextmanager
from collections.abc import Iterator

import psycopg
from cryptography.fernet import InvalidToken

from app.core.connection_passwords import decrypt_password
from app.models.connection import Connection


class TargetDatabaseError(Exception):
    """Сообщение для пользователя без реквизитов и технических подробностей драйвера."""


def _database_error(error: psycopg.Error) -> str:
    # При отказе на этапе подключения libpq иногда возвращает только текст без SQLSTATE.
    message = str(error).lower()
    if error.sqlstate in {"28P01", "28000"} or "authentication failed" in message:
        return "PostgreSQL отклонил вход. Проверьте пользователя и пароль."
    if error.sqlstate == "42501" or "permission denied" in message or "pg_hba.conf" in message:
        return "Недостаточно прав для доступа к базе данных."
    if error.sqlstate == "3D000" or ("database" in message and "does not exist" in message):
        return "База данных не найдена. Проверьте её название."
    if error.sqlstate == "57014" or "timeout" in message or "timed out" in message:
        return "Истекло время ожидания ответа PostgreSQL."
    return "Не удалось подключиться к PostgreSQL. Проверьте хост, порт и доступность сервера."


@contextmanager
def open_target(connection: Connection) -> Iterator[psycopg.Connection]:
    try:
        password = decrypt_password(connection.encrypted_password)
    except InvalidToken:
        raise TargetDatabaseError("Не удалось расшифровать пароль. Проверьте ключ или задайте пароль заново.") from None

    if connection.host.startswith(("/", "@")) or "," in connection.host or any(c.isspace() for c in connection.host):
        raise TargetDatabaseError("Укажите один хост PostgreSQL или IP-адрес.")

    try:
        with psycopg.connect(
            host=connection.host,
            port=connection.port,
            dbname=connection.database,
            user=connection.username,
            password=password,
            connect_timeout=5,
            application_name="moshikzu",
            options="-c default_transaction_read_only=on -c statement_timeout=10000 -c search_path=pg_catalog",
        ) as target:
            yield target
    except psycopg.Error as error:
        raise TargetDatabaseError(_database_error(error)) from None


def check_connection(connection: Connection) -> None:
    with open_target(connection) as target:
        target.execute("SELECT 1").fetchone()
