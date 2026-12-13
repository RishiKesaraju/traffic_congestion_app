from datetime import datetime, timedelta

from fastapi.testclient import TestClient

from app.main import app

client = TestClient(app)


def _history(n=12, speed=55.0):
    t0 = datetime(2026, 1, 5, 8, 0)
    return [{"timestamp": (t0 + timedelta(minutes=5 * i)).isoformat(), "speed": speed} for i in range(n)]


def test_health():
    assert client.get("/health").json()["status"] == "ok"


def test_predict_persistence_shape():
    r = client.post("/predict", json={"dataset": "METR-LA", "sensor_id": "s1", "horizon_minutes": 30, "history": _history()})
    assert r.status_code == 200
    body = r.json()
    assert len(body["predictions"]) == 6
    assert all(p["speed"] == 55.0 for p in body["predictions"])


def test_bad_horizon_rejected():
    r = client.post("/predict", json={"dataset": "METR-LA", "sensor_id": "s1", "horizon_minutes": 20, "history": _history()})
    assert r.status_code == 422


def test_unknown_model_404():
    r = client.post("/predict", json={"dataset": "METR-LA", "sensor_id": "s1", "model_id": "nope", "horizon_minutes": 15, "history": _history()})
    assert r.status_code == 404
