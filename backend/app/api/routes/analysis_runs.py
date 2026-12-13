from fastapi import APIRouter, status

from app.api.deps import CurrentUser, DbSession, IdPath, get_connection_or_404, get_run_or_404
from app.schemas.analysis_run import AnalysisRunRead, AnalysisRunUpdate
from app.services import analysis_runs as service

router = APIRouter(tags=["runs"])


@router.post(
    "/connections/{connection_id}/runs",
    response_model=AnalysisRunRead,
    status_code=status.HTTP_201_CREATED,
)
def create_run(connection_id: IdPath, user: CurrentUser, db: DbSession, automatic: bool = False):
    get_connection_or_404(db, connection_id, user.id)
    return service.create_run(db, connection_id, automatic=automatic)


@router.get(
    "/connections/{connection_id}/runs",
    response_model=list[AnalysisRunRead],
    status_code=status.HTTP_200_OK,
)
def list_runs(connection_id: IdPath, user: CurrentUser, db: DbSession):
    get_connection_or_404(db, connection_id, user.id)
    return service.get_runs(db, connection_id)


@router.get("/runs/{run_id}", response_model=AnalysisRunRead, status_code=status.HTTP_200_OK)
def get_run(run_id: IdPath, user: CurrentUser, db: DbSession):
    return get_run_or_404(db, run_id, user.id)


@router.patch("/runs/{run_id}", response_model=AnalysisRunRead, status_code=status.HTTP_200_OK)
def update_run(run_id: IdPath, data: AnalysisRunUpdate, user: CurrentUser, db: DbSession):
    run = get_run_or_404(db, run_id, user.id)
    return service.update_run(db, run, data)


@router.delete("/runs/{run_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_run(run_id: IdPath, user: CurrentUser, db: DbSession):
    run = get_run_or_404(db, run_id, user.id)
    service.delete_run(db, run)
