"""
NIDS - Pydantic schemas for all API models
"""
from datetime import datetime
from typing import Optional, List, Any, Dict
from pydantic import BaseModel, Field, ConfigDict


# ---- Auth Schemas ----
class LoginRequest(BaseModel):
    username: str
    password: str

class RegisterRequest(BaseModel):
    username: str = Field(..., min_length=3, max_length=50)
    email: str = Field(..., pattern=r"^[^@\s]+@[^@\s]+\.[^@\s]+$")
    password: str = Field(..., min_length=6)
    full_name: str = ""

class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: "UserResponse"

class UserResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    username: str
    email: str
    full_name: str
    role: str
    is_active: bool
    created_at: Optional[datetime] = None

class PasswordChangeRequest(BaseModel):
    current_password: str
    new_password: str = Field(..., min_length=6)

class UserUpdateRequest(BaseModel):
    full_name: Optional[str] = None
    email: Optional[str] = None


# ---- Dashboard Schemas ----
class DashboardSummary(BaseModel):
    total_traffic: int = 0
    normal_traffic: int = 0
    attack_traffic: int = 0
    attack_percentage: float = 0.0
    critical_alerts: int = 0
    total_alerts: int = 0
    new_alerts: int = 0
    models_trained: int = 0
    datasets_loaded: int = 0

class TrafficTrend(BaseModel):
    date: str
    total: int = 0
    normal: int = 0
    attack: int = 0

class AttackDistribution(BaseModel):
    category: str
    count: int

class SeverityDistribution(BaseModel):
    severity: str
    count: int


# ---- Traffic Schemas ----
class TrafficRecordResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    timestamp: Optional[datetime] = None
    source_ip: str = "0.0.0.0"
    destination_ip: str = "0.0.0.0"
    source_port: int = 0
    destination_port: int = 0
    protocol: str = "TCP"
    duration: float = 0.0
    src_bytes: int = 0
    dst_bytes: int = 0
    service: str = ""
    flag: str = ""
    prediction: Optional[str] = None
    attack_category: Optional[str] = None
    confidence: Optional[float] = None
    model_used: Optional[str] = None
    data_source: str = "csv_import"

class TrafficUploadResponse(BaseModel):
    message: str
    records_imported: int = 0
    dataset_id: Optional[int] = None
    errors: List[str] = []

class TrafficAnalyzeRequest(BaseModel):
    record_ids: Optional[List[int]] = None
    model_name: Optional[str] = None
    analyze_all_unprocessed: bool = False

class TrafficAnalyzeResponse(BaseModel):
    message: str
    total_analyzed: int = 0
    normal_count: int = 0
    attack_count: int = 0
    alerts_generated: int = 0


# ---- Alert Schemas ----
class AlertResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    timestamp: Optional[datetime] = None
    source_ip: str = ""
    destination_ip: str = ""
    source_port: int = 0
    destination_port: int = 0
    protocol: str = ""
    attack_category: str = ""
    severity: str = ""
    confidence: float = 0.0
    description: str = ""
    status: str = ""
    model_used: str = ""
    traffic_record_id: Optional[int] = None
    notes: str = ""
    acknowledged_by: Optional[str] = None
    resolved_by: Optional[str] = None
    acknowledged_at: Optional[datetime] = None
    resolved_at: Optional[datetime] = None
    created_at: Optional[datetime] = None

class AlertUpdateRequest(BaseModel):
    status: Optional[str] = None
    notes: Optional[str] = None

class AlertNoteRequest(BaseModel):
    note: str


# ---- Dataset Schemas ----
class DatasetResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    name: str
    filename: str
    file_size: int = 0
    num_rows: int = 0
    num_columns: int = 0
    columns_info: str = "[]"
    column_types: str = "{}"
    missing_values: str = "{}"
    class_distribution: str = "{}"
    description: str = ""
    dataset_type: str = ""
    status: str = ""
    training_status: str = ""
    data_source: str = ""
    uploaded_at: Optional[datetime] = None

class DatasetPreview(BaseModel):
    columns: List[str] = []
    rows: List[Dict[str, Any]] = []
    total_rows: int = 0


# ---- ML Model Schemas ----
class MLModelResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    name: str
    display_name: str
    algorithm: str
    accuracy: float = 0.0
    precision_score: float = 0.0
    recall: float = 0.0
    f1_score: float = 0.0
    confusion_matrix: str = "[]"
    classification_report: str = "{}"
    training_samples: int = 0
    testing_samples: int = 0
    feature_count: int = 0
    training_time_seconds: float = 0.0
    is_active: bool = False
    status: str = ""
    dataset_name: str = ""
    trained_at: Optional[datetime] = None
    notes: str = ""

class TrainRequest(BaseModel):
    dataset_id: int
    algorithms: List[str] = ["random_forest", "decision_tree", "logistic_regression"]

class PredictRequest(BaseModel):
    features: Dict[str, Any]
    model_name: Optional[str] = None
    save_alert: bool = True

class PredictResponse(BaseModel):
    prediction: str
    attack_category: str = "N/A"
    confidence: float = 0.0
    model_used: str = ""
    alert_id: Optional[int] = None


# ---- Report Schemas ----
class ReportSummary(BaseModel):
    total_traffic: int = 0
    normal_traffic: int = 0
    attack_traffic: int = 0
    attack_categories: List[AttackDistribution] = []
    severity_breakdown: List[SeverityDistribution] = []
    model_performance: List[MLModelResponse] = []
    alert_history: List[Dict[str, Any]] = []
    detection_trends: List[TrafficTrend] = []


# ---- Pagination ----
class PaginatedResponse(BaseModel):
    items: List[Any] = []
    total: int = 0
    page: int = 1
    page_size: int = 25
    total_pages: int = 0

class MonitoringStatus(BaseModel):
    is_running: bool = False
    packets_captured: int = 0
    start_time: Optional[datetime] = None
    message: str = ""
