"""FastAPI application: routes, error handling and CORS.

Error format: every error response is JSON shaped like
    {"error": {"code": 400, "message": "...", "details": [...]}}
so the frontend can show errors the same way everywhere.
"""

import logging
from contextlib import asynccontextmanager
from dataclasses import asdict

from fastapi import FastAPI, HTTPException, Path, Request
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse, Response
from fastapi.staticfiles import StaticFiles
from starlette.exceptions import HTTPException as StarletteHTTPException

from . import config, database
from .calculator import calculate_dca
from .schemas import DcaInput, DcaResultOut, PlanCreate, PlanDetail, PlanSummary

logger = logging.getLogger("dca")


@asynccontextmanager
async def lifespan(app: FastAPI):
    database.init_db()  # create the table on startup if it does not exist
    yield


app = FastAPI(title="DCA Planner API", version="1.0.0", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=config.CORS_ORIGINS,
    allow_methods=["GET", "POST", "DELETE"],
    allow_headers=["Content-Type"],
)


# ---------- error handlers ----------

def _error(code: int, message: str, details: list | None = None) -> JSONResponse:
    body = {"error": {"code": code, "message": message}}
    if details:
        body["error"]["details"] = details
    return JSONResponse(status_code=code, content=body)


@app.exception_handler(RequestValidationError)
async def validation_error_handler(request: Request, exc: RequestValidationError):
    # FastAPI's default is 422; the brief asks for 400 Bad Request.
    details = [
        {
            "field": ".".join(str(p) for p in err["loc"] if p not in ("body", "path")),
            "message": err["msg"],
        }
        for err in exc.errors()
    ]
    return _error(400, "Invalid input", details)


@app.exception_handler(StarletteHTTPException)
async def http_error_handler(request: Request, exc: StarletteHTTPException):
    return _error(exc.status_code, str(exc.detail))


@app.exception_handler(Exception)
async def unhandled_error_handler(request: Request, exc: Exception):
    # Log the real error on the server, never leak internals to the client.
    logger.exception("Unhandled error")
    return _error(500, "Internal server error")


# ---------- routes ----------

def _run(inputs: DcaInput) -> dict:
    result = calculate_dca(
        initial_investment=inputs.initial_investment,
        monthly_investment=inputs.monthly_investment,
        years=inputs.years,
        annual_return_rate=inputs.annual_return_rate,
    )
    return asdict(result)


@app.get("/api/health")
def health():
    return {"status": "ok"}


@app.post("/api/calculate", response_model=DcaResultOut)
def calculate(inputs: DcaInput):
    return _run(inputs)


@app.post("/api/plans", response_model=PlanDetail, status_code=201)
def create_plan(plan: PlanCreate):
    # Results are recalculated on the server rather than trusted from the client.
    inputs = plan.model_dump(exclude={"name"})
    result = _run(DcaInput(**inputs))
    plan_id = database.insert_plan(plan.name, inputs, result)
    return database.get_plan(plan_id)


@app.get("/api/plans", response_model=list[PlanSummary])
def list_plans():
    return database.list_plans()


# SQLite stores INTEGER ids as signed 64-bit, so anything bigger cannot exist.
# Capping it here turns a huge id into a clean 400 instead of an
# OverflowError (500) from the database driver.
MAX_PLAN_ID = 2**63 - 1
PlanId = Path(ge=1, le=MAX_PLAN_ID, description="Plan id")


@app.get("/api/plans/{plan_id}", response_model=PlanDetail)
def get_plan(plan_id: int = PlanId):
    plan = database.get_plan(plan_id)
    if plan is None:
        raise HTTPException(status_code=404, detail=f"Plan {plan_id} not found")
    return plan


@app.delete("/api/plans/{plan_id}", status_code=204)
def delete_plan(plan_id: int = PlanId):
    if not database.delete_plan(plan_id):
        raise HTTPException(status_code=404, detail=f"Plan {plan_id} not found")
    return Response(status_code=204)


# ---------- frontend ----------

# Mounted last so every /api route above takes priority.
# Only active when the frontend has been built (npm run build); in development
# the Vite dev server serves the frontend instead.
if config.FRONTEND_DIST.is_dir():
    app.mount("/", StaticFiles(directory=config.FRONTEND_DIST, html=True), name="frontend")
