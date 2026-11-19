"""
NIDS - Traffic Record and Detection Result models
"""
from datetime import datetime, timezone
from sqlalchemy import Column, Integer, String, Float, DateTime, Text, ForeignKey
from sqlalchemy.orm import relationship

from app.database.session import Base


class TrafficRecord(Base):
    __tablename__ = "traffic_records"

    id = Column(Integer, primary_key=True, index=True)
    timestamp = Column(DateTime, default=lambda: datetime.now(timezone.utc), index=True)
    source_ip = Column(String(45), default="0.0.0.0", index=True)
    destination_ip = Column(String(45), default="0.0.0.0", index=True)
    source_port = Column(Integer, default=0)
    destination_port = Column(Integer, default=0)
    protocol = Column(String(20), default="TCP", index=True)
    duration = Column(Float, default=0.0)
    src_bytes = Column(Integer, default=0)
    dst_bytes = Column(Integer, default=0)
    service = Column(String(50), default="")
    flag = Column(String(20), default="")
    land = Column(Integer, default=0)
    wrong_fragment = Column(Integer, default=0)
    urgent = Column(Integer, default=0)
    hot = Column(Integer, default=0)
    num_failed_logins = Column(Integer, default=0)
    logged_in = Column(Integer, default=0)
    num_compromised = Column(Integer, default=0)
    root_shell = Column(Integer, default=0)
    su_attempted = Column(Integer, default=0)
    num_root = Column(Integer, default=0)
    num_file_creations = Column(Integer, default=0)
    num_shells = Column(Integer, default=0)
    num_access_files = Column(Integer, default=0)
    count = Column(Integer, default=0)
    srv_count = Column(Integer, default=0)
    serror_rate = Column(Float, default=0.0)
    srv_serror_rate = Column(Float, default=0.0)
    rerror_rate = Column(Float, default=0.0)
    srv_rerror_rate = Column(Float, default=0.0)
    same_srv_rate = Column(Float, default=0.0)
    diff_srv_rate = Column(Float, default=0.0)
    dst_host_count = Column(Integer, default=0)
    dst_host_srv_count = Column(Integer, default=0)
    dst_host_same_srv_rate = Column(Float, default=0.0)
    dst_host_diff_srv_rate = Column(Float, default=0.0)
    dst_host_same_src_port_rate = Column(Float, default=0.0)
    dst_host_serror_rate = Column(Float, default=0.0)
    dst_host_srv_serror_rate = Column(Float, default=0.0)
    dst_host_rerror_rate = Column(Float, default=0.0)
    dst_host_srv_rerror_rate = Column(Float, default=0.0)
    # Raw feature JSON for flexible storage
    raw_features = Column(Text, default="{}")
    # Dataset link
    dataset_id = Column(Integer, ForeignKey("datasets.id"), nullable=True)
    # Data source tracking
    data_source = Column(String(50), default="csv_import")  # csv_import, live_capture, sample

    # Relationship to detection result
    detection = relationship("DetectionResult", back_populates="traffic_record", uselist=False)


class DetectionResult(Base):
    __tablename__ = "detection_results"

    id = Column(Integer, primary_key=True, index=True)
    traffic_record_id = Column(Integer, ForeignKey("traffic_records.id"), index=True)
    prediction = Column(String(20), index=True)  # normal, attack
    attack_category = Column(String(50), default="unknown", index=True)
    confidence = Column(Float, default=0.0)
    model_used = Column(String(100), default="")
    predicted_at = Column(DateTime, default=lambda: datetime.now(timezone.utc))
    # Original label from dataset if available
    original_label = Column(String(50), nullable=True)

    traffic_record = relationship("TrafficRecord", back_populates="detection")
