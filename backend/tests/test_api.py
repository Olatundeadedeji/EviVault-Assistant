import os
import pytest

# Use SQLite in-memory for tests
os.environ["DATABASE_URL"] = "sqlite:///./test.db"
os.environ["CHROMA_PERSIST_DIR"] = "./test_chroma"
os.environ["UPLOAD_DIR"] = "./test_uploads"

from fastapi.testclient import TestClient
from app.main import app
from app.database import init_db, engine

client = TestClient(app)


@pytest.fixture(autouse=True)
def setup():
    init_db()
    yield
    engine.dispose()
    for path in ["./test.db", "./test_chroma", "./test_uploads"]:
        try:
            if os.path.isdir(path):
                import shutil
                shutil.rmtree(path, ignore_errors=True)
            elif os.path.exists(path):
                os.remove(path)
        except OSError:
            pass


def test_health():
    response = client.get("/health")
    assert response.status_code == 200
    assert response.json()["status"] == "ok"


def test_register_and_login():
    # Register
    res = client.post("/api/auth/register", json={
        "email": "test@example.com",
        "name": "Test User",
        "password": "testpass123",
    })
    assert res.status_code == 201
    data = res.json()
    assert "access_token" in data
    assert data["user"]["email"] == "test@example.com"

    # Login
    res = client.post("/api/auth/login", json={
        "email": "test@example.com",
        "password": "testpass123",
    })
    assert res.status_code == 200
    assert "access_token" in res.json()


def test_protected_route_requires_auth():
    res = client.get("/api/documents/")
    assert res.status_code == 401


def test_ask_requires_auth():
    res = client.post("/api/ask", json={"question": "test?"})
    assert res.status_code == 401
