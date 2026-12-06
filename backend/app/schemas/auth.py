from typing import Literal

from pydantic import BaseModel


class AccessTokenRead(BaseModel):
    access_token: str
    expires_in: int
    token_type: Literal["bearer"] = "bearer"
