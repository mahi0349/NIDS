"""
NIDS - ML Model metadata model
"""
from datetime import datetime, timezone
from sqlalchemy import Column, Integer, String, Float, DateTime, Text, Boolean

from app.database.session import Base


class MLModel(Base):
    __tablename__ = "ml_models"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(100), nullable=False)  # random_forest, decision_tree, logistic_regression
    display_name = Column(String(100), nullable=False)
    algorithm = Column(String(100), nullable=False)
    version = Column(String(20), default="1.0")
    file_path = Column(String(500), nullable=True)
    dataset_id = Column(Integer, nullable=True)
    dataset_name = Column(String(200), default="")
    accuracy = Column(Float, default=0.0)
    precision_score = Column(Float, default=0.0)
    recall = Column(Float, default=0.0)
    f1_score = Column(Float, default=0.0)
    confusion_matrix = Column(Text, default="[]")  # JSON
    classification_report = Column(Text, default="{}")  # JSON
    training_samples = Column(Integer, default=0)
    testing_samples = Column(Integer, default=0)
    feature_count = Column(Integer, default=0)
    training_time_seconds = Column(Float, default=0.0)
    is_active = Column(Boolean, default=False)  # Currently selected model
    is_default = Column(Boolean, default=False)
    status = Column(String(20), default="untrained")  # untrained, training, trained, failed
    trained_at = Column(DateTime, nullable=True)
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc))
    notes = Column(Text, default="Model metrics are computed on the held-out test split and may not reflect real-world detection performance.")
