from datetime import datetime
from pydantic import BaseModel, ConfigDict, Field, SecretStr, EmailStr


class UserCreate(BaseModel):
    email: EmailStr = Field(max_length=254)
    password: SecretStr = Field(min_length=15, max_length=128)



class UserRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    email: str
    created_at: datetime
