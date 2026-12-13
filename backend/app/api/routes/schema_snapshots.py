from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, Query

from app.api.deps import CurrentUser, DbSession, IdPath, get_connection_or_404
from app.db.base import MAX_INT
from app.models.schema_snapshot import SchemaSnapshot
from app.schemas.schema_snapshot import SnapshotRead, TableDetails, TableVersion
from app.services.schema_snapshots import get_snapshot, get_table_history

router = APIRouter(prefix="/connections/{connection_id}/schema", tags=["schema"])


def resolve_snapshot(
    connection_id: IdPath,
    user: CurrentUser,
    db: DbSession,
    run_id: Annotated[int | None, Query(ge=1, le=MAX_INT)] = None,
) -> SchemaSnapshot | None:
    get_connection_or_404(db, connection_id, user.id)
    snapshot = get_snapshot(db, connection_id, user.id, run_id)
    if snapshot is None and run_id is not None:
        raise HTTPException(status_code=404, detail="Schema snapshot not found")
    return snapshot


Snapshot = Annotated[SchemaSnapshot | None, Depends(resolve_snapshot)]


@router.get("", response_model=SnapshotRead | None)
def read_schema(snapshot: Snapshot):
    return snapshot


@router.get("/table/history", response_model=list[TableVersion])
def read_table_history(
    connection_id: IdPath,
    user: CurrentUser,
    db: DbSession,
    schema_name: Annotated[str, Query(min_length=1)],
    name: Annotated[str, Query(min_length=1)],
):
    get_connection_or_404(db, connection_id, user.id)
    return get_table_history(db, connection_id, user.id, schema_name, name)


@router.get("/table", response_model=TableDetails)
def read_table(
    snapshot: Snapshot,
    schema_name: Annotated[str, Query(min_length=1)],
    name: Annotated[str, Query(min_length=1)],
):
    if snapshot is not None:
        for table in snapshot.tables:
            if table["schema_name"] == schema_name and table["name"] == name:
                available = {(item["schema_name"], item["name"]) for item in snapshot.tables}
                keys = [
                    {
                        **key,
                        "target_available": (key["references_schema"], key["references_table"]) in available,
                    }
                    for key in table["foreign_keys"]
                ]
                return {**table, "run_id": snapshot.run_id, "foreign_keys": keys}
    raise HTTPException(status_code=404, detail="Table not found in schema snapshot")
