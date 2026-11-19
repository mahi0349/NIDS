"""
NIDS - Dataset model
"""
from datetime import datetime, timezone
from sqlalchemy import Column, Integer, String, DateTime, Text

from app.database.session import Base


class Dataset(Base):
    __tablename__ = "datasets"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(200), nullable=False)
    filename = Column(String(255), nullable=False)
    file_path = Column(String(500), nullable=False)
    file_size = Column(Integer, default=0)
    num_rows = Column(Integer, default=0)
    num_columns = Column(Integer, default=0)
    columns_info = Column(Text, default="[]")  # JSON list of column names
    column_types = Column(Text, default="{}")  # JSON dict of column types
    missing_values = Column(Text, default="{}")  # JSON dict of missing values per column
    class_distribution = Column(Text, default="{}")  # JSON dict of label distribution
    description = Column(Text, default="")
    dataset_type = Column(String(50), default="nsl-kdd")  # nsl-kdd, cic-ids2017, custom
    status = Column(String(20), default="uploaded")  # uploaded, preprocessed, trained
    training_status = Column(String(20), default="not_trained")  # not_trained, training, trained, failed
    data_source = Column(String(50), default="user_upload")  # user_upload, sample
    uploaded_at = Column(DateTime, default=lambda: datetime.now(timezone.utc))
    updated_at = Column(DateTime, default=lambda: datetime.now(timezone.utc),
                        onupdate=lambda: datetime.now(timezone.utc))
