from fastapi import Depends, FastAPI, HTTPException, Request, status
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from sqlalchemy import text

from app.api.routes import analysis_runs, auth, connections, findings, query_logs, query_stats, schema_snapshots
from app.core.errors import ConflictError
from app.db.session import get_db

app = FastAPI()
app.include_router(auth.router)
app.include_router(connections.router)
app.include_router(analysis_runs.router)
app.include_router(findings.router)
app.include_router(query_logs.router)
app.include_router(query_stats.router)
app.include_router(schema_snapshots.router)


@app.exception_handler(RequestValidationError)
async def validation_error_handler(request: Request, exc: RequestValidationError):
    # FastAPI включает исходное значение поля в ошибку, в том числе для паролей.
    errors = [
        {"loc": error["loc"], "msg": error["msg"], "type": error["type"]}
        for error in exc.errors()
    ]
    return JSONResponse(status_code=422, content={"detail": errors})


@app.exception_handler(ConflictError)
async def conflict_error_handler(request: Request, exc: ConflictError):
    return JSONResponse(status_code=status.HTTP_409_CONFLICT, content={"detail": str(exc)})


@app.get("/health")
def health_check():
    return {"status": "ok"}


@app.get("/health/db")
def health_check_db(db=Depends(get_db)):
    try:
        db.execute(text("SELECT 1"))
        return {"status": "ok", "database": "reachable"}
    except Exception:
        raise HTTPException(status_code=503, detail="Database unreachable")
