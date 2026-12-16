import pytest

from app.calculator import calculate_dca


def test_zero_return_is_just_the_sum_of_deposits():
    r = calculate_dca(initial_investment=0, monthly_investment=1000, years=1, annual_return_rate=0)
    assert r.total_principal == 12000
    assert r.total_value == 12000
    assert r.compound_profit == 0


def test_monthly_deposits_match_annuity_formula():
    # 12%/yr -> 1%/month. Future value of an ordinary annuity:
    # 100 * ((1.01^12 - 1) / 0.01) = 1268.25
    r = calculate_dca(0, 100, 1, 12)
    assert r.total_value == pytest.approx(1268.25, abs=0.01)
    assert r.total_principal == 1200
    assert r.compound_profit == pytest.approx(68.25, abs=0.01)


def test_lump_sum_compounds_monthly():
    # 1000 * 1.01^12 = 1126.83; the 1 monthly deposit at 0 keeps maths simple
    r = calculate_dca(1000, 0.0000001, 1, 12)
    assert r.total_value == pytest.approx(1126.83, abs=0.01)


def test_yearly_breakdown_has_year_zero_to_n():
    r = calculate_dca(5000, 500, 10, 8)
    assert [row.year for row in r.yearly_breakdown] == list(range(0, 11))
    assert r.yearly_breakdown[0].total_value == 5000
    last = r.yearly_breakdown[-1]
    assert last.total_value == r.total_value
    assert last.total_principal == r.total_principal == 5000 + 500 * 120


def test_value_grows_every_year_with_positive_return():
    r = calculate_dca(0, 1000, 20, 7)
    values = [row.total_value for row in r.yearly_breakdown]
    assert values == sorted(values)
