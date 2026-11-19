"""
NIDS - Audit Log model
"""
from datetime import datetime, timezone
from sqlalchemy import Column, Integer, String, DateTime, Text

from app.database.session import Base


class AuditLog(Base):
    __tablename__ = "audit_logs"

    id = Column(Integer, primary_key=True, index=True)
    timestamp = Column(DateTime, default=lambda: datetime.now(timezone.utc), index=True)
    user_id = Column(Integer, nullable=True)
    username = Column(String(100), default="system")
    action = Column(String(100), nullable=False, index=True)
    resource_type = Column(String(50), default="")
    resource_id = Column(Integer, nullable=True)
    details = Column(Text, default="")
    ip_address = Column(String(45), default="")
