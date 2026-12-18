import pytest

VALID = {
    "initial_investment": 10000,
    "monthly_investment": 1000,
    "years": 10,
    "annual_return_rate": 8,
}


# ---------- /api/calculate ----------

def test_calculate_ok(client):
    res = client.post("/api/calculate", json=VALID)
    assert res.status_code == 200
    body = res.json()
    assert body["total_principal"] == 130000
    assert body["total_value"] > body["total_principal"]
    assert body["compound_profit"] == pytest.approx(body["total_value"] - body["total_principal"], abs=0.01)
    assert len(body["yearly_breakdown"]) == 11


def test_initial_investment_is_optional(client):
    payload = {k: v for k, v in VALID.items() if k != "initial_investment"}
    res = client.post("/api/calculate", json=payload)
    assert res.status_code == 200
    assert res.json()["total_principal"] == 120000


@pytest.mark.parametrize(
    "field, value",
    [
        ("monthly_investment", -100),        # negative
        ("monthly_investment", 0),           # zero not allowed
        ("monthly_investment", "abc"),       # non-numeric
        ("monthly_investment", "100"),       # numeric string is still a string
        ("monthly_investment", True),        # booleans are not numbers
        ("initial_investment", -1),
        ("years", 0),
        ("years", 2.5),                      # must be whole years
        ("years", 51),
        ("annual_return_rate", -5),
        ("annual_return_rate", 101),
        ("annual_return_rate", None),
    ],
)
def test_calculate_rejects_bad_input_with_400(client, field, value):
    res = client.post("/api/calculate", json={**VALID, field: value})
    assert res.status_code == 400
    err = res.json()["error"]
    assert err["code"] == 400
    assert any(d["field"] == field for d in err["details"])


def test_missing_required_field_is_400(client):
    res = client.post("/api/calculate", json={"years": 5})
    assert res.status_code == 400


def test_malformed_json_is_400(client):
    res = client.post(
        "/api/calculate", content="{not json", headers={"Content-Type": "application/json"}
    )
    assert res.status_code == 400


def test_server_survives_bad_input(client):
    client.post("/api/calculate", json={"monthly_investment": "oops"})
    assert client.get("/api/health").status_code == 200


# ---------- /api/plans CRUD ----------

def test_plan_crud_flow(client):
    # Create
    res = client.post("/api/plans", json={**VALID, "name": "  Retirement  "})
    assert res.status_code == 201
    plan = res.json()
    assert plan["name"] == "Retirement"  # trimmed
    assert len(plan["yearly_breakdown"]) == 11
    plan_id = plan["id"]

    # List
    res = client.get("/api/plans")
    assert res.status_code == 200
    plans = res.json()
    assert [p["id"] for p in plans] == [plan_id]
    assert "yearly_breakdown" not in plans[0]

    # Detail
    res = client.get(f"/api/plans/{plan_id}")
    assert res.status_code == 200
    assert res.json()["total_value"] == plan["total_value"]

    # Delete
    assert client.delete(f"/api/plans/{plan_id}").status_code == 204
    assert client.get(f"/api/plans/{plan_id}").status_code == 404
    assert client.get("/api/plans").json() == []


def test_saved_results_are_computed_by_server(client):
    calc = client.post("/api/calculate", json=VALID).json()
    saved = client.post("/api/plans", json={**VALID, "name": "x"}).json()
    assert saved["total_value"] == calc["total_value"]


def test_client_cannot_send_its_own_results(client):
    res = client.post("/api/plans", json={**VALID, "name": "x", "total_value": 1e12})
    assert res.status_code == 400


@pytest.mark.parametrize("name", ["", "   ", "a" * 101, 123])
def test_plan_name_validation(client, name):
    res = client.post("/api/plans", json={**VALID, "name": name})
    assert res.status_code == 400


def test_plan_without_name_is_400(client):
    assert client.post("/api/plans", json=VALID).status_code == 400


def test_unknown_plan_is_404(client):
    assert client.get("/api/plans/999").status_code == 404
    assert client.delete("/api/plans/999").status_code == 404


@pytest.mark.parametrize("bad_id", ["abc", "0", "-1", "9223372036854775808", "99999999999999999999"])
def test_bad_plan_id_is_400(client, bad_id):
    assert client.get(f"/api/plans/{bad_id}").status_code == 400
    assert client.delete(f"/api/plans/{bad_id}").status_code == 400


def test_largest_valid_plan_id_is_404(client):
    big = 2**63 - 1
    assert client.get(f"/api/plans/{big}").status_code == 404
    assert client.delete(f"/api/plans/{big}").status_code == 404


def test_plan_name_is_trimmed_before_length_check(client):
    # 100 chars plus surrounding spaces: the frontend accepts it, so must the API.
    name = "a" * 100
    res = client.post("/api/plans", json={**VALID, "name": f"  {name}   "})
    assert res.status_code == 201
    assert res.json()["name"] == name
