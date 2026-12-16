"""SQLite persistence using the standard-library sqlite3 module.

One table, `plans`. The inputs and summary numbers are columns; the yearly
breakdown is stored as a JSON string because it is only ever read whole.
All queries use `?` placeholders, so user input is never pasted into SQL.
"""

import json
import sqlite3
from contextlib import contextmanager
from datetime import datetime, timezone
from typing import Iterator

from . import config

SCHEMA = """
CREATE TABLE IF NOT EXISTS plans (
    id                  INTEGER PRIMARY KEY AUTOINCREMENT,
    name                TEXT    NOT NULL,
    created_at          TEXT    NOT NULL,
    initial_investment  REAL    NOT NULL,
    monthly_investment  REAL    NOT NULL,
    years               INTEGER NOT NULL,
    annual_return_rate  REAL    NOT NULL,
    total_principal     REAL    NOT NULL,
    compound_profit     REAL    NOT NULL,
    total_value         REAL    NOT NULL,
    yearly_breakdown    TEXT    NOT NULL
)
"""

SUMMARY_COLUMNS = (
    "id, name, created_at, initial_investment, monthly_investment, years, "
    "annual_return_rate, total_principal, compound_profit, total_value"
)


@contextmanager
def get_connection() -> Iterator[sqlite3.Connection]:
    conn = sqlite3.connect(config.DATABASE_PATH)
    conn.row_factory = sqlite3.Row  # rows behave like dicts
    try:
        yield conn
        conn.commit()
    finally:
        conn.close()


def init_db() -> None:
    with get_connection() as conn:
        conn.execute(SCHEMA)


def insert_plan(name: str, inputs: dict, result: dict) -> int:
    with get_connection() as conn:
        cur = conn.execute(
            """
            INSERT INTO plans (
                name, created_at, initial_investment, monthly_investment, years,
                annual_return_rate, total_principal, compound_profit, total_value,
                yearly_breakdown
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                name,
                datetime.now(timezone.utc).isoformat(),
                inputs["initial_investment"],
                inputs["monthly_investment"],
                inputs["years"],
                inputs["annual_return_rate"],
                result["total_principal"],
                result["compound_profit"],
                result["total_value"],
                json.dumps(result["yearly_breakdown"]),
            ),
        )
        return cur.lastrowid


def list_plans() -> list[dict]:
    with get_connection() as conn:
        rows = conn.execute(
            f"SELECT {SUMMARY_COLUMNS} FROM plans ORDER BY id DESC"
        ).fetchall()
    return [dict(r) for r in rows]


def get_plan(plan_id: int) -> dict | None:
    with get_connection() as conn:
        row = conn.execute("SELECT * FROM plans WHERE id = ?", (plan_id,)).fetchone()
    if row is None:
        return None
    plan = dict(row)
    plan["yearly_breakdown"] = json.loads(plan["yearly_breakdown"])
    return plan


def delete_plan(plan_id: int) -> bool:
    """Returns True if a row was deleted, False if the id did not exist."""
    with get_connection() as conn:
        cur = conn.execute("DELETE FROM plans WHERE id = ?", (plan_id,))
        return cur.rowcount > 0
