from base64 import urlsafe_b64encode

from cryptography.fernet import Fernet

from app.core.config import settings


def _cipher() -> Fernet:
    key = settings.connection_encryption_key.get_secret_value()
    try:
        return Fernet(urlsafe_b64encode(bytes.fromhex(key)))
    except ValueError:
        raise ValueError("CONNECTION_ENCRYPTION_KEY must contain 64 hexadecimal characters") from None


_cipher_instance = _cipher()


def encrypt_password(password: str) -> str:
    return _cipher_instance.encrypt(password.encode()).decode("ascii")


def decrypt_password(encrypted_password: str) -> str:
    return _cipher_instance.decrypt(encrypted_password).decode()
