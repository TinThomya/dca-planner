"""Request / response models. Pydantic does the backend validation here.

`strict=True` stops Pydantic from silently turning strings like "100" or
booleans into numbers, so non-numeric input is rejected with a 400.
`allow_inf_nan=False` rejects NaN / Infinity.
"""

from datetime import datetime

from pydantic import BaseModel, ConfigDict, Field, field_validator

MAX_AMOUNT = 1_000_000_000  # 1 billion: a sanity cap so results stay finite
MAX_YEARS = 50
MAX_RATE = 100  # percent per year


class DcaInput(BaseModel):
    model_config = ConfigDict(strict=True, extra="forbid")

    initial_investment: float = Field(
        default=0, ge=0, le=MAX_AMOUNT, allow_inf_nan=False,
        description="Optional lump sum invested at the start (0 or more).",
    )
    monthly_investment: float = Field(
        gt=0, le=MAX_AMOUNT, allow_inf_nan=False,
        description="Amount invested every month (must be more than 0).",
    )
    years: int = Field(ge=1, le=MAX_YEARS, description="Duration in whole years (1-50).")
    annual_return_rate: float = Field(
        ge=0, le=MAX_RATE, allow_inf_nan=False,
        description="Expected annual return in percent (0-100).",
    )


class YearRowOut(BaseModel):
    year: int
    total_principal: float
    total_value: float
    total_profit: float


class DcaResultOut(BaseModel):
    total_principal: float
    compound_profit: float
    total_value: float
    yearly_breakdown: list[YearRowOut]


MAX_NAME_LENGTH = 100


class PlanCreate(DcaInput):
    name: str = Field(min_length=1, max_length=MAX_NAME_LENGTH)

    @field_validator("name", mode="before")
    @classmethod
    def strip_name(cls, v):
        # Strip *before* the length checks run, so "  name  " is measured the
        # same way the frontend measures it (frontend trims first, too).
        # Non-strings are passed through and rejected by strict mode.
        return v.strip() if isinstance(v, str) else v


class PlanSummary(BaseModel):
    """Row shown in the saved plans list (no yearly breakdown)."""

    id: int
    name: str
    created_at: datetime
    initial_investment: float
    monthly_investment: float
    years: int
    annual_return_rate: float
    total_principal: float
    compound_profit: float
    total_value: float


class PlanDetail(PlanSummary):
    yearly_breakdown: list[YearRowOut]
