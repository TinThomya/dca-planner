# DCA Planner & Saver

A full-stack web app for planning **Dollar-Cost Averaging (DCA)** investments.
Enter an optional lump sum, a monthly amount, a duration and an expected annual
return. The backend calculates compound growth and returns the totals plus a
year-by-year breakdown, shown as a chart and a table. Plans can be named, saved
to a database, reopened later and deleted. No login is required.

![stack](https://img.shields.io/badge/backend-FastAPI-009688) ![stack](https://img.shields.io/badge/frontend-React%20%2B%20Vite-61dafb) ![stack](https://img.shields.io/badge/database-SQLite-003b57)

## Demo video

A 1–2 minute demo (calculate, save, refresh, delete, invalid input) is in the Google Drive
folder submitted with this assignment.

## Features

- **Calculator** – form with instant validation, wired to `POST /api/calculate`
- **Results** – total principal, compound profit and total value, with a growth chart and a yearly table
- **Saved plans page** – its own page (`#/plans`) with search by name and sorting, so a long list never pushes the calculator down; each plan opens at `#/plans/{id}` with full details and can be deleted (with confirmation)
- **Loading and error states** – spinners while requests run, clear messages when the backend is down or rejects input
- **Thai / English** – a language switch in the header; the choice is remembered in `localStorage`, and numbers and dates follow the selected locale
- **Validation on both sides** – the frontend blocks bad input before sending; the backend validates again and answers `400 Bad Request` with per-field messages

## Project structure

```
dca-planner/
├── backend/                 FastAPI + SQLite
│   ├── app/
│   │   ├── main.py          routes, error handlers, CORS
│   │   ├── calculator.py    pure DCA calculation (no I/O)
│   │   ├── schemas.py       Pydantic models = backend validation rules
│   │   ├── database.py      SQLite access with parameterised queries
│   │   └── config.py        settings from environment / .env
│   ├── tests/               pytest: calculator maths + API behaviour
│   ├── requirements.txt
│   └── .env.example
└── frontend/                React + TypeScript + Vite
    ├── src/
    │   ├── App.tsx          page state and API calls
    │   ├── api.ts           typed fetch wrapper, ApiError
    │   ├── validation.ts    frontend validation (mirrors schemas.py)
    │   ├── i18n.tsx         Thai/English strings, LanguageProvider, LanguageSwitcher
    │   ├── router.ts        tiny hash router: #/, #/plans, #/plans/{id}
    │   └── components/      CalculatorForm, Results, GrowthChart, PlansPage, PlanDetailPage
    └── .env.example
```

## Getting started

Requirements: **Python 3.10+** and **Node.js 20+**.

### 1. Backend (http://localhost:8000)

```bash
cd backend
python -m venv .venv
# macOS / Linux
source .venv/bin/activate
# Windows (PowerShell)
# .venv\Scripts\Activate.ps1

pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```

On Windows, if PowerShell refuses to run `Activate.ps1`, run
`Set-ExecutionPolicy -Scope Process -ExecutionPolicy Bypass` in the same window first
(it only affects that window), or use Command Prompt with `.venv\Scripts\activate.bat`.

The SQLite file `backend/dca_plans.db` is created automatically on first start.
Interactive API docs are at http://localhost:8000/docs.

Optional: copy `.env.example` to `.env` to change the database path or allowed CORS origins.

### 2. Frontend (http://localhost:5173)

In a second terminal:

```bash
cd frontend
npm install
npm run dev
```

Open http://localhost:5173. The Vite dev server forwards `/api/*` to the backend on port 8000,
so no extra configuration is needed.

### 3. Tests

```bash
cd backend
pip install -r requirements-dev.txt
pytest
```

The suite checks the calculation against hand-computed values (annuity formula, monthly
compounding of a lump sum, 0 % return) and every API route, including invalid input
(negative, zero, non-numeric, numeric strings, booleans, out of range, missing fields,
malformed JSON, unknown plan ids).

## Deploy online (one link)

In production the backend also serves the built frontend, so the whole app runs as
**one web service at one URL** (`/` = the React app, `/api/*` = the API, `/docs` = API docs).
The `Dockerfile` builds the frontend with Node, then runs FastAPI with Uvicorn on `$PORT`.

Deploy for free on [Render](https://render.com):

1. Sign in to Render with GitHub and allow it to access this repository.
2. **New → Blueprint**, pick this repository, press **Apply** (it reads `render.yaml`).
3. Wait for the build (about 3–5 minutes). The app is live at `https://dca-planner-xxxx.onrender.com`.

Free-tier limits: the service sleeps after 15 minutes without visits, so the first visit
after that takes about a minute to wake up. Render's free disk is not permanent, so the
SQLite file (saved plans) is reset when the service restarts or redeploys.

To try the production setup locally: `cd frontend && npm run build`, then start the backend
as above and open http://localhost:8000.

## API

Base URL: `http://localhost:8000`. All bodies are JSON.

| Method | Endpoint | Description | Success |
|---|---|---|---|
| `GET` | `/api/health` | Health check | `200` |
| `POST` | `/api/calculate` | Calculate a DCA projection (nothing is saved) | `200` |
| `POST` | `/api/plans` | Save a named plan; the server recalculates the results | `201` |
| `GET` | `/api/plans` | List saved plans, newest first (summary, no yearly data) | `200` |
| `GET` | `/api/plans/{id}` | Full details of one plan, including the yearly breakdown | `200` |
| `DELETE` | `/api/plans/{id}` | Delete a plan | `204` |

### Input fields

| Field | Type | Rule |
|---|---|---|
| `initial_investment` | number | optional, default `0`, `0 – 1,000,000,000` |
| `monthly_investment` | number | required, `> 0`, `≤ 1,000,000,000` |
| `years` | integer | required, `1 – 50` |
| `annual_return_rate` | number | required, percent, `0 – 100` |
| `name` | string | `POST /api/plans` only, 1–100 characters, trimmed, not blank |

Strings such as `"100"`, booleans, `NaN`/`Infinity` and unknown fields are rejected.

### Example

```bash
curl -X POST http://localhost:8000/api/calculate \
  -H "Content-Type: application/json" \
  -d '{"initial_investment":10000,"monthly_investment":1000,"years":10,"annual_return_rate":8}'
```

```json
{
  "total_principal": 130000.0,
  "compound_profit": 75142.44,
  "total_value": 205142.44,
  "yearly_breakdown": [
    { "year": 0, "total_principal": 10000.0, "total_value": 10000.0, "total_profit": 0.0 },
    { "year": 1, "total_principal": 22000.0, "total_value": 23279.92, "total_profit": 1279.92 },
    "..."
  ]
}
```

### Errors

Every error has the same shape, so the frontend handles them in one place:

```json
{
  "error": {
    "code": 400,
    "message": "Invalid input",
    "details": [{ "field": "monthly_investment", "message": "Input should be greater than 0" }]
  }
}
```

| Status | When |
|---|---|
| `400 Bad Request` | Invalid or missing fields, malformed JSON, invalid plan id |
| `404 Not Found` | Plan id does not exist |
| `500 Internal Server Error` | Unexpected error (logged on the server, details not leaked) |

## How the calculation works

Monthly compounding with deposits at the end of each month:

```
monthly_rate = annual_return_rate / 100 / 12
value_0      = initial_investment
each month:  value = value × (1 + monthly_rate) + monthly_investment
```

Principal is the lump sum plus all deposits; profit is value minus principal.
A snapshot is taken at the end of every year (year 0 is the starting point).
The simulation loop is easy to follow and to check; the tests confirm it matches the closed-form
annuity formula `FV = P × ((1 + r)^n − 1) / r`.

When a plan is saved, the backend runs the calculation again from the inputs instead of
trusting numbers sent by the browser.

## Tech stack and why

| Layer | Choice | Reason |
|---|---|---|
| Backend | **FastAPI** (Python) | Request validation comes from type-annotated Pydantic models, so the rules live in one readable file; automatic OpenAPI docs at `/docs`; fast to build and easy to test with `TestClient`. |
| Validation | **Pydantic v2** (strict mode) | Strict mode stops silent coercion (`"100"` → `100`), so non-numeric input really is rejected. |
| Database | **SQLite** via Python's built-in `sqlite3` | Zero setup for reviewers, persists to a single file, no credentials to manage. Plain SQL with parameterised queries keeps the data layer small and explainable. |
| Frontend | **React + TypeScript + Vite** | Typed API responses catch mistakes at build time; Vite gives a fast dev server with a built-in proxy to the backend. |
| Charts | **Recharts** | Declarative React components for the growth chart. |

## Security notes

- `.env` files and the SQLite database are listed in `.gitignore`; only `.env.example` files are committed.
- All SQL uses `?` placeholders, so input is never concatenated into queries.
- CORS is limited to the origins in `CORS_ORIGINS` (default: the Vite dev server).
- Unexpected exceptions return a generic 500 message; details go to the server log only.

## AI Usage Log

- I used Claude (Claude Code) to scaffold the FastAPI backend, the React (Vite) frontend and the SQLite storage. I chose this stack because FastAPI gives built-in validation and API docs, and SQLite needs no setup.
- The first version put the saved-plans list on the same page as the calculator, which became a long scroll with many plans; I asked for it to be moved to its own page with search and sort.
- I then asked the AI to review the finished code against the assignment brief. That review found that a very large plan id returned `500` instead of a `4xx` (a SQLite integer overflow); it was fixed by limiting the id range, and a test was added.
- The same review found that the frontend and backend checked plan names differently (trailing spaces were counted before trimming), and that deleting on the plan detail page had no confirmation; both are now fixed.
- AI also helped me make the demo video as a short story with animated characters and a Thai voiceover. Every app scene in it is a real screen recording of the app running locally, with real API responses (not mock-ups).
