from pydantic import Field, SecretStr
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env")
    database_url: str
    jwt_secret: SecretStr = Field(min_length=32)
    connection_encryption_key: SecretStr = Field(min_length=64, max_length=64)
    auth_access_ttl_seconds: int = Field(default=900, gt=0)
    auth_refresh_ttl_seconds: int = Field(default=604800, gt=0)
    auth_cookie_secure: bool = True
    query_interval_seconds: int = Field(default=60, ge=5)
    table_changes_per_minute: int = Field(default=1000, gt=0)


settings = Settings()
