from fastapi import APIRouter, status

from app.api.deps import CurrentUser, DbSession, IdPath, get_finding_or_404, get_run_or_404
from app.schemas.finding import FindingCreate, FindingRead, FindingUpdate
from app.services import findings as service

router = APIRouter(tags=["findings"])


@router.post(
    "/runs/{run_id}/findings",
    response_model=FindingRead,
    status_code=status.HTTP_201_CREATED,
)
def create_finding(run_id: IdPath, data: FindingCreate, user: CurrentUser, db: DbSession):
    run = get_run_or_404(db, run_id, user.id)
    return service.create_finding(db, run, data)


@router.get(
    "/runs/{run_id}/findings",
    response_model=list[FindingRead],
    status_code=status.HTTP_200_OK,
)
def list_findings(run_id: IdPath, user: CurrentUser, db: DbSession):
    get_run_or_404(db, run_id, user.id)
    return service.get_findings(db, run_id)


@router.get("/findings/{finding_id}", response_model=FindingRead, status_code=status.HTTP_200_OK)
def get_finding(finding_id: IdPath, user: CurrentUser, db: DbSession):
    return get_finding_or_404(db, finding_id, user.id)


@router.patch("/findings/{finding_id}", response_model=FindingRead, status_code=status.HTTP_200_OK)
def update_finding(finding_id: IdPath, data: FindingUpdate, user: CurrentUser, db: DbSession):
    finding = get_finding_or_404(db, finding_id, user.id)
    return service.update_finding(db, finding, data)


@router.delete("/findings/{finding_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_finding(finding_id: IdPath, user: CurrentUser, db: DbSession):
    finding = get_finding_or_404(db, finding_id, user.id)
    service.delete_finding(db, finding)
