"""DCA (Dollar-Cost Averaging) compound return engine.

Model
-----
* The optional lump sum is invested at month 0.
* Every month the portfolio grows by the monthly rate, then the monthly
  contribution is added (contribution at the END of the month).
* Monthly rate = annual rate / 12 (nominal annual rate, compounded monthly).

This is a pure function with no I/O so it can be unit-tested in isolation.
"""

from dataclasses import dataclass


@dataclass(frozen=True)
class YearRow:
    year: int
    total_principal: float
    total_value: float
    total_profit: float


@dataclass(frozen=True)
class DcaResult:
    total_principal: float
    compound_profit: float
    total_value: float
    yearly_breakdown: list[YearRow]


def _round(x: float) -> float:
    return round(x, 2)


def calculate_dca(
    initial_investment: float,
    monthly_investment: float,
    years: int,
    annual_return_rate: float,
) -> DcaResult:
    """Simulate month by month and record a snapshot at the end of each year.

    `annual_return_rate` is a percentage, e.g. 8 means 8% per year.
    """
    monthly_rate = annual_return_rate / 100 / 12

    value = initial_investment
    principal = initial_investment

    # Year 0 = the starting point, so a chart begins at the lump sum.
    rows = [YearRow(0, _round(principal), _round(value), 0.0)]

    for month in range(1, years * 12 + 1):
        value = value * (1 + monthly_rate) + monthly_investment
        principal += monthly_investment

        if month % 12 == 0:
            rows.append(
                YearRow(
                    year=month // 12,
                    total_principal=_round(principal),
                    total_value=_round(value),
                    total_profit=_round(value - principal),
                )
            )

    return DcaResult(
        total_principal=_round(principal),
        compound_profit=_round(value - principal),
        total_value=_round(value),
        yearly_breakdown=rows,
    )
