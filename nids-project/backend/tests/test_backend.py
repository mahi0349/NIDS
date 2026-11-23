"""
NIDS Backend - Comprehensive Test Suite
Tests authentication, ML engine, traffic analysis, alerts, and dashboard APIs.
"""
import pytest
from fastapi.testclient import TestClient

from app.main import app
from app.database.session import SessionLocal, init_db
from app.models.user import User
from app.core.security import hash_password
from app.ml.sample_data import generate_sample_dataset
from app.ml.preprocessing import get_dataset_info, preprocess_dataset
from app.ml.engine import train_model, ALGORITHM_MAP

client = TestClient(app)


@pytest.fixture(scope="session", autouse=True)
def setup_test_db():
    init_db()
    db = SessionLocal()
    # Ensure test admin user exists
    admin = db.query(User).filter(User.username == "testadmin").first()
    if not admin:
        admin = User(
            username="testadmin",
            email="testadmin@nids.local",
            hashed_password=hash_password("admin123"),
            full_name="Test Administrator",
            role="admin",
            is_active=True,
        )
        db.add(admin)
        db.commit()
    db.close()


def get_auth_token():
    res = client.post("/api/auth/login", json={"username": "testadmin", "password": "admin123"})
    assert res.status_code == 200, res.text
    return res.json()["access_token"]


def test_health_check():
    res = client.get("/api/health")
    assert res.status_code == 200
    assert res.json() == {"status": "healthy"}


def test_auth_login_invalid():
    res = client.post("/api/auth/login", json={"username": "wrong", "password": "wrong"})
    assert res.status_code == 401


def test_auth_login_success():
    token = get_auth_token()
    assert token is not None


def test_auth_get_me():
    token = get_auth_token()
    headers = {"Authorization": f"Bearer {token}"}
    res = client.get("/api/auth/me", headers=headers)
    assert res.status_code == 200
    data = res.json()
    assert data["username"] == "testadmin"
    assert data["role"] == "admin"


def test_sample_dataset_generation_and_ml_training():
    token = get_auth_token()
    headers = {"Authorization": f"Bearer {token}"}

    # 1. Generate sample dataset via API
    res = client.post("/api/datasets/generate-sample?num_records=200", headers=headers)
    assert res.status_code == 200, res.text
    data = res.json()
    dataset_id = data["dataset_id"]
    assert dataset_id is not None
    assert data["num_rows"] == 200

    # 2. Train models on the dataset
    train_res = client.post(
        "/api/models/train",
        headers=headers,
        json={
            "dataset_id": dataset_id,
            "algorithms": ["random_forest", "decision_tree", "logistic_regression"]
        }
    )
    assert train_res.status_code == 200, train_res.text
    models = train_res.json()["models"]
    assert len(models) == 3
    for m in models:
        assert m["status"] == "trained"
        assert m["accuracy"] > 0.5
        assert m["f1_score"] > 0.5


def test_model_prediction_api():
    token = get_auth_token()
    headers = {"Authorization": f"Bearer {token}"}

    # Test prediction
    features = {
        "duration": 0,
        "protocol_type": "tcp",
        "service": "http",
        "flag": "SF",
        "src_bytes": 1000,
        "dst_bytes": 2000,
        "count": 5,
        "srv_count": 5,
        "same_srv_rate": 1.0,
        "diff_srv_rate": 0.0,
    }
    res = client.post(
        "/api/models/predict",
        headers=headers,
        json={"features": features, "model_name": "random_forest"}
    )
    assert res.status_code == 200, res.text
    pred = res.json()
    assert pred["prediction"] in ["normal", "attack"]
    assert 0.0 <= pred["confidence"] <= 1.0


def test_traffic_analyze_and_alerts():
    token = get_auth_token()
    headers = {"Authorization": f"Bearer {token}"}

    # Upload or generate traffic records by analyzing
    res = client.post(
        "/api/traffic/analyze",
        headers=headers,
        json={"analyze_all_unprocessed": True, "model_name": "random_forest"}
    )
    assert res.status_code == 200


def test_dashboard_summary():
    token = get_auth_token()
    headers = {"Authorization": f"Bearer {token}"}

    res = client.get("/api/dashboard/summary", headers=headers)
    assert res.status_code == 200
    summary = res.json()
    assert "total_traffic" in summary
    assert "models_trained" in summary
    assert summary["models_trained"] >= 3


def test_alerts_list_and_update():
    token = get_auth_token()
    headers = {"Authorization": f"Bearer {token}"}

    res = client.get("/api/alerts", headers=headers)
    assert res.status_code == 200
    data = res.json()
    assert "items" in data

    if data["items"]:
        alert_id = data["items"][0]["id"]
        # Update alert
        patch_res = client.patch(
            f"/api/alerts/{alert_id}",
            headers=headers,
            json={"status": "acknowledged", "notes": "Investigating threat"}
        )
        assert patch_res.status_code == 200
        assert patch_res.json()["status"] == "acknowledged"


def test_reports_export():
    token = get_auth_token()
    headers = {"Authorization": f"Bearer {token}"}

    res_traffic = client.get("/api/reports/traffic/export", headers=headers)
    assert res_traffic.status_code == 200
    assert "text/csv" in res_traffic.headers.get("content-type", "")

    res_alerts = client.get("/api/reports/alerts/export", headers=headers)
    assert res_alerts.status_code == 200
    assert "text/csv" in res_alerts.headers.get("content-type", "")

    # Test export via query param ?token=
    res_traffic_param = client.get(f"/api/reports/traffic/export?token={token}")
    assert res_traffic_param.status_code == 200
    assert "text/csv" in res_traffic_param.headers.get("content-type", "")


def test_monitoring_start_and_stop():
    token = get_auth_token()
    headers = {"Authorization": f"Bearer {token}"}

    # Status check
    status_res = client.get("/api/monitoring/status", headers=headers)
    assert status_res.status_code == 200

    # Start monitoring
    start_res = client.post("/api/monitoring/start", headers=headers)
    assert start_res.status_code == 200
    assert start_res.json()["status"] == "running"

    # Verify status reflects running
    status_running = client.get("/api/monitoring/status", headers=headers)
    assert status_running.status_code == 200
    assert status_running.json()["is_running"] is True

    # Stop monitoring
    stop_res = client.post("/api/monitoring/stop", headers=headers)
    assert stop_res.status_code == 200

    # Verify status reflects stopped
    status_stopped = client.get("/api/monitoring/status", headers=headers)
    assert status_stopped.status_code == 200
    assert status_stopped.json()["is_running"] is False


def test_attack_category_inference_and_single_record_analyze():
    token = get_auth_token()
    headers = {"Authorization": f"Bearer {token}"}

    # Test preset DoS attack inference (Neptune-like)
    dos_features = {
        "duration": 0,
        "protocol_type": "tcp",
        "service": "private",
        "flag": "S0",
        "src_bytes": 0,
        "dst_bytes": 0,
        "count": 250,
        "srv_count": 10,
        "serror_rate": 1.0,
        "diff_srv_rate": 0.05,
    }
    pred_res = client.post(
        "/api/models/predict",
        headers=headers,
        json={"features": dos_features, "model_name": "random_forest"}
    )
    assert pred_res.status_code == 200
    data = pred_res.json()
    assert data["prediction"] == "attack"
    assert data["attack_category"] in ["DoS", "Probe", "R2L", "U2R"]
    assert data["attack_category"] != "unknown"

    # Test single record analyze endpoint
    traffic_res = client.get("/api/traffic?page=1&page_size=1", headers=headers)
    assert traffic_res.status_code == 200
    traffic_items = traffic_res.json()["items"]
    if traffic_items:
        rec_id = traffic_items[0]["id"]
        analyze_single_res = client.post(
            f"/api/traffic/{rec_id}/analyze?model_name=random_forest",
            headers=headers,
        )
        assert analyze_single_res.status_code == 200
        assert "prediction" in analyze_single_res.json()
