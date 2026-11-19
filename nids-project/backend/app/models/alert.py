"""
NIDS - Security Alert model
"""
from datetime import datetime, timezone
from sqlalchemy import Column, Integer, String, Float, DateTime, Text

from app.database.session import Base


class SecurityAlert(Base):
    __tablename__ = "security_alerts"

    id = Column(Integer, primary_key=True, index=True)
    timestamp = Column(DateTime, default=lambda: datetime.now(timezone.utc), index=True)
    source_ip = Column(String(45), default="0.0.0.0")
    destination_ip = Column(String(45), default="0.0.0.0")
    source_port = Column(Integer, default=0)
    destination_port = Column(Integer, default=0)
    protocol = Column(String(20), default="TCP")
    attack_category = Column(String(50), default="unknown", index=True)
    severity = Column(String(20), default="medium", index=True)  # critical, high, medium, low
    confidence = Column(Float, default=0.0)
    description = Column(Text, default="")
    status = Column(String(20), default="new", index=True)  # new, acknowledged, resolved, false_positive
    model_used = Column(String(100), default="")
    traffic_record_id = Column(Integer, nullable=True)
    detection_result_id = Column(Integer, nullable=True)
    notes = Column(Text, default="")
    acknowledged_by = Column(String(100), nullable=True)
    resolved_by = Column(String(100), nullable=True)
    acknowledged_at = Column(DateTime, nullable=True)
    resolved_at = Column(DateTime, nullable=True)
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc))
    updated_at = Column(DateTime, default=lambda: datetime.now(timezone.utc),
                        onupdate=lambda: datetime.now(timezone.utc))
