from datetime import datetime

from pydantic import BaseModel, ConfigDict, Field


class ColumnInfo(BaseModel):
    name: str
    type: str
    nullable: bool
    is_primary_key: bool


class IndexInfo(BaseModel):
    name: str
    access_method: str | None = None
    definition: str
    # None обозначает выражение на соответствующей позиции ключа индекса.
    columns: list[str | None]
    is_unique: bool
    is_partial: bool
    is_valid: bool


class ForeignKeyInfo(BaseModel):
    name: str
    definition: str | None = None
    columns: list[str]
    references_schema: str
    references_table: str
    references_columns: list[str]


class TableActivity(BaseModel):
    interval_seconds: float
    inserted: int
    updated: int
    deleted: int
    changes_per_minute: float


class TableInfo(BaseModel):
    activity: TableActivity | None = None
    activity_available: bool = False
    schema_name: str
    name: str
    columns: list[ColumnInfo] = Field(default_factory=list)
    primary_key: list[str] = Field(default_factory=list)
    unique_constraints: dict[str, list[str]] = Field(default_factory=dict)
    indexes: list[IndexInfo] = Field(default_factory=list)
    foreign_keys: list[ForeignKeyInfo] = Field(default_factory=list)


class ForeignKeyDetails(ForeignKeyInfo):
    target_available: bool


class TableDetails(TableInfo):
    run_id: int
    foreign_keys: list[ForeignKeyDetails] = Field(default_factory=list)


class SnapshotRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    run_id: int
    captured_at: datetime
    tables: list[TableInfo]


class TableVersion(BaseModel):
    run_id: int
    captured_at: datetime
    table: TableInfo | None
