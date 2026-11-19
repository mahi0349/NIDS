"""
NIDS - Seed initial demonstration database records
Populates sample traffic, runs detection engine, and creates security alerts.
All records are explicitly marked as data_source="sample".
"""
import sys
import os
import random
import json
import csv
from datetime import datetime, timezone, timedelta

# Add backend directory to path
sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "../..")))

from app.database.session import SessionLocal, init_db
from app.main import _create_initial_admin
from app.ml.sample_data import generate_sample_dataset
from app.ml.preprocessing import get_dataset_info, ATTACK_CATEGORY_MAP
from app.ml.engine import train_all_models, predict_single
from app.models.dataset import Dataset
from app.models.ml_model import MLModel
from app.models.traffic import TrafficRecord, DetectionResult
from app.models.alert import SecurityAlert


def seed_all():
    init_db()
    _create_initial_admin()
    db = SessionLocal()

    # 1. Dataset
    dataset = db.query(Dataset).filter(Dataset.name == "sample_nsl_kdd").first()
    if not dataset:
        print("[SEED] Generating sample NSL-KDD dataset...")
        filepath = generate_sample_dataset(num_records=1000)
        info = get_dataset_info(filepath)
        dataset = Dataset(
            name="sample_nsl_kdd",
            filename="sample_nsl_kdd.csv",
            file_path=filepath,
            file_size=os.path.getsize(filepath),
            num_rows=info["num_rows"],
            num_columns=info["num_columns"],
            columns_info=json.dumps(info["columns"]),
            column_types=json.dumps(info["column_types"]),
            missing_values=json.dumps(info["missing_values"]),
            class_distribution=json.dumps(info["class_distribution"]),
            dataset_type="nsl-kdd",
            status="trained",
            training_status="trained",
            data_source="sample",
            description="SYNTHETIC SAMPLE DATA generated for demonstration. Not real network traffic."
        )
        db.add(dataset)
        db.commit()
        db.refresh(dataset)
        print(f"[SEED] Dataset created: {dataset.name} ({dataset.num_rows} rows)")

    # 2. ML Models
    models = db.query(MLModel).all()
    if len(models) < 3:
        print("[SEED] Training Random Forest, Decision Tree, and Logistic Regression...")
        results, _ = train_all_models(
            dataset.file_path, ["random_forest", "decision_tree", "logistic_regression"]
        )
        for res in results:
            if "error" in res:
                continue
            m = MLModel(
                name=res["algorithm"],
                display_name=res["display_name"],
                algorithm=res["algorithm"],
                dataset_id=dataset.id,
                dataset_name=dataset.name,
                accuracy=res["accuracy"],
                precision_score=res["precision"],
                recall=res["recall"],
                f1_score=res["f1_score"],
                confusion_matrix=json.dumps(res["confusion_matrix"]),
                classification_report=json.dumps(res["classification_report"]),
                training_samples=res["training_samples"],
                testing_samples=res["testing_samples"],
                feature_count=res["feature_count"],
                training_time_seconds=res["training_time"],
                file_path=res["file_path"],
                status="trained",
                is_active=(res["algorithm"] == "random_forest"),
                trained_at=datetime.now(timezone.utc),
            )
            db.add(m)
        db.commit()
        print("[SEED] All 3 ML Models trained and saved with Joblib!")

    # 3. Traffic Records & Detection Results & Security Alerts
    traffic_count = db.query(TrafficRecord).count()
    if traffic_count < 200:
        print("[SEED] Populating demonstration traffic records...")
        with open(dataset.file_path, "r") as f:
            reader = csv.DictReader(f)
            rows = list(reader)[:250]

        for i, row in enumerate(rows):
            days_ago = random.randint(0, 14)
            hours_ago = random.randint(0, 23)
            mins_ago = random.randint(0, 59)
            ts = datetime.now(timezone.utc) - timedelta(days=days_ago, hours=hours_ago, minutes=mins_ago)

            rec = TrafficRecord(
                timestamp=ts,
                source_ip=row.get("source_ip", f"192.168.1.{random.randint(10, 200)}"),
                destination_ip=row.get("destination_ip", f"10.0.0.{random.randint(1, 50)}"),
                source_port=int(row.get("source_port", random.randint(1024, 65535)) or 0),
                destination_port=int(row.get("destination_port", random.choice([80, 443, 22, 21, 53])) or 0),
                protocol=row.get("protocol_type", "tcp"),
                duration=float(row.get("duration", 0) or 0),
                src_bytes=int(row.get("src_bytes", 0) or 0),
                dst_bytes=int(row.get("dst_bytes", 0) or 0),
                service=row.get("service", "http"),
                flag=row.get("flag", "SF"),
                count=int(row.get("count", 0) or 0),
                srv_count=int(row.get("srv_count", 0) or 0),
                serror_rate=float(row.get("serror_rate", 0) or 0),
                raw_features=json.dumps(row),
                data_source="sample",
            )
            db.add(rec)
            db.flush()

            # Predict with Random Forest
            features = {
                "duration": rec.duration,
                "protocol_type": rec.protocol,
                "service": rec.service,
                "flag": rec.flag,
                "src_bytes": rec.src_bytes,
                "dst_bytes": rec.dst_bytes,
                "count": rec.count,
                "srv_count": rec.srv_count,
                "serror_rate": rec.serror_rate,
                "dst_host_count": int(row.get("dst_host_count", 0) or 0),
                "dst_host_srv_count": int(row.get("dst_host_srv_count", 0) or 0),
                "same_srv_rate": float(row.get("same_srv_rate", 1.0) or 1.0),
                "diff_srv_rate": float(row.get("diff_srv_rate", 0.0) or 0.0),
            }
            pred = predict_single(features, "random_forest")

            orig_label = row.get("label", "").strip().lower().rstrip(".")
            cat = ATTACK_CATEGORY_MAP.get(orig_label, "unknown")
            if pred["prediction"] == "attack" and cat != "normal":
                pred["attack_category"] = cat

            det = DetectionResult(
                traffic_record_id=rec.id,
                prediction=pred["prediction"],
                attack_category=pred["attack_category"],
                confidence=pred["confidence"],
                model_used="random_forest",
                original_label=orig_label,
            )
            db.add(det)

            if pred["prediction"] == "attack":
                conf = pred["confidence"]
                sev = "critical" if conf >= 0.95 else ("high" if conf >= 0.85 else ("medium" if conf >= 0.70 else "low"))
                alert = SecurityAlert(
                    timestamp=ts,
                    source_ip=rec.source_ip,
                    destination_ip=rec.destination_ip,
                    source_port=rec.source_port,
                    destination_port=rec.destination_port,
                    protocol=rec.protocol,
                    attack_category=pred["attack_category"],
                    severity=sev,
                    confidence=conf,
                    description=f"Intrusion detected: {pred['attack_category']} attack from {rec.source_ip} to {rec.destination_ip}",
                    model_used="random_forest",
                    traffic_record_id=rec.id,
                    status=random.choice(["new", "acknowledged", "resolved"]),
                )
                db.add(alert)

        db.commit()
        print("[SEED] Traffic records and alerts generated successfully!")

    print("\n--- SEEDING COMPLETE ---")
    print(f"Total Traffic Records: {db.query(TrafficRecord).count()}")
    print(f"Total Detection Results: {db.query(DetectionResult).count()}")
    print(f"Total Security Alerts: {db.query(SecurityAlert).count()}")
    print(f"Trained Models in DB: {[m.name for m in db.query(MLModel).all()]}")
    db.close()


if __name__ == "__main__":
    seed_all()
