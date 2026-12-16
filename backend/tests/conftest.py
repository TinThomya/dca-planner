import pytest
from fastapi.testclient import TestClient


@pytest.fixture()
def client(tmp_path, monkeypatch):
    # Each test gets its own throwaway SQLite file.
    from app import config

    monkeypatch.setattr(config, "DATABASE_PATH", str(tmp_path / "test.db"))
    from app.main import app

    with TestClient(app) as c:  # `with` runs the startup hook (creates the table)
        yield c
