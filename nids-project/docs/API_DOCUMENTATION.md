# API Documentation & Endpoint Reference

The NIDS backend exposes a RESTful API built on **FastAPI**. All protected endpoints require a valid JWT token passed in the `Authorization: Bearer <token>` header.

Interactive Swagger UI is accessible at `http://localhost:8000/docs`.

---

## 1. Authentication Endpoints (`/api/auth`)

### `POST /api/auth/login`
Authenticate analyst credentials and receive a JWT token.
- **Request Body**:
  ```json
  {
    "username": "admin",
    "password": "admin123"
  }
  ```
- **Response `200 OK`**:
  ```json
  {
    "access_token": "eyJhbGciOi...",
    "token_type": "bearer",
    "user": {
      "id": 1,
      "username": "admin",
      "email": "admin@nids.local",
      "full_name": "System Administrator",
      "role": "admin",
      "is_active": true
    }
  }
  ```

### `POST /api/auth/register`
Create a new analyst account.
- **Request Body**:
  ```json
  {
    "username": "analyst1",
    "email": "analyst1@nids.local",
    "password": "SecurePassword123",
    "full_name": "SOC Analyst One"
  }
  ```

### `GET /api/auth/me` *(Protected)*
Retrieve the current authenticated user profile.

### `PUT /api/auth/profile` *(Protected)*
Update the authenticated user's display name or email address.

### `POST /api/auth/change-password` *(Protected)*
Update account password with verification of current password.

---

## 2. Dashboard Endpoints (`/api/dashboard`)

### `GET /api/dashboard/summary` *(Protected)*
Returns aggregate metrics calculated directly from database records.
- **Response `200 OK`**:
  ```json
  {
    "total_traffic": 200,
    "normal_traffic": 120,
    "attack_traffic": 80,
    "attack_percentage": 40.0,
    "critical_alerts": 14,
    "total_alerts": 80,
    "new_alerts": 28,
    "models_trained": 3,
    "datasets_loaded": 1
  }
  ```

### `GET /api/dashboard/traffic-trends?days=30` *(Protected)*
Returns day-by-day counts of normal and attack packets over the specified time window.

### `GET /api/dashboard/attack-distribution` *(Protected)*
Returns counts grouped by attack category (`DoS`, `Probe`, `R2L`, `U2R`).

### `GET /api/dashboard/severity-distribution` *(Protected)*
Returns alert counts grouped by severity level (`critical`, `high`, `medium`, `low`).

### `GET /api/dashboard/recent-alerts?limit=10` *(Protected)*
Returns the most recent security alerts.

### `GET /api/dashboard/recent-traffic?limit=10` *(Protected)*
Returns the most recent connection records with detection results.

---

## 3. Network Traffic Endpoints (`/api/traffic`)

### `POST /api/traffic/upload` *(Protected, multipart/form-data)*
Upload a CSV file of network packet flows.
- **Form Param**: `file`: CSV file (max 50MB)
- **Response `200 OK`**:
  ```json
  {
    "message": "Successfully imported 500 records",
    "records_imported": 500,
    "errors": []
  }
  ```

### `GET /api/traffic` *(Protected)*
Paginated query of traffic records with multi-field filtering.
- **Query Params**:
  - `page` (default 1), `page_size` (default 25)
  - `search` (IP, protocol, service substring)
  - `protocol` (`tcp`, `udp`, `icmp`)
  - `prediction` (`normal`, `attack`)
  - `source_ip`, `destination_ip`
  - `data_source` (`csv_import`, `sample`, `live_capture`)

### `GET /api/traffic/{record_id}` *(Protected)*
Retrieve the full 41-feature NSL-KDD vector for a single packet record.

### `POST /api/traffic/analyze` *(Protected)*
Run the machine learning engine against traffic records.
- **Request Body**:
  ```json
  {
    "analyze_all_unprocessed": true,
    "model_name": "random_forest"
  }
  ```
- **Response `200 OK`**:
  ```json
  {
    "message": "Analysis complete: 200 records processed",
    "total_analyzed": 200,
    "normal_count": 120,
    "attack_count": 80,
    "alerts_generated": 80
  }
  ```

---

## 4. Machine Learning Endpoints (`/api/models`)

### `GET /api/models` *(Protected)*
Returns list of all trained model architectures and benchmark metrics.

### `POST /api/models/train` *(Protected)*
Trigger training of specified algorithms against an uploaded dataset.
- **Request Body**:
  ```json
  {
    "dataset_id": 1,
    "algorithms": ["random_forest", "decision_tree", "logistic_regression"]
  }
  ```

### `GET /api/models/compare` *(Protected)*
Returns side-by-side benchmark metrics (Accuracy, Precision, Recall, F1) for all trained models.

### `POST /api/models/predict` *(Protected)*
Run real-time inference on a custom feature dictionary.
- **Request Body**:
  ```json
  {
    "model_name": "random_forest",
    "features": {
      "duration": 0,
      "protocol_type": "tcp",
      "service": "http",
      "flag": "SF",
      "src_bytes": 350,
      "dst_bytes": 4200,
      "count": 2,
      "srv_count": 2,
      "serror_rate": 0.0
    }
  }
  ```
- **Response `200 OK`**:
  ```json
  {
    "prediction": "normal",
    "attack_category": "N/A",
    "confidence": 0.982,
    "model_used": "random_forest"
  }
  ```

### `PATCH /api/models/{model_id}/activate` *(Protected)*
Designate a model as the primary detector for automated analysis.

---

## 5. Security Alerts Endpoints (`/api/alerts`)

### `GET /api/alerts` *(Protected)*
Paginated query of security alerts with filtering.
- **Query Params**: `page`, `page_size`, `search`, `severity`, `status`, `attack_category`

### `GET /api/alerts/{alert_id}` *(Protected)*
Retrieve details of a single security incident.

### `PATCH /api/alerts/{alert_id}` *(Protected)*
Update alert triage status (`new`, `acknowledged`, `resolved`, `false_positive`).

### `POST /api/alerts/{alert_id}/notes` *(Protected)*
Append a timestamped analyst observation to the alert investigation log.

---

## 6. Dataset Management Endpoints (`/api/datasets`)

### `GET /api/datasets` *(Protected)*
List all benchmark datasets.

### `POST /api/datasets/upload` *(Protected, multipart/form-data)*
Upload a new benchmark CSV.

### `POST /api/datasets/generate-sample?num_records=1000` *(Protected)*
Generates synthetic NSL-KDD dataset with balanced benign and attack flows for immediate training.

---

## 7. Reports Endpoints (`/api/reports`)

### `GET /api/reports/summary?days=30` *(Protected)*
Returns aggregated telemetry suitable for report generation.

### `GET /api/reports/traffic/export` *(Protected)*
Streams all stored traffic records as an attachment CSV file.

### `GET /api/reports/alerts/export` *(Protected)*
Streams all security alerts as an attachment CSV file.

---

## 8. Live Monitoring Endpoints (`/api/monitoring`)

### `GET /api/monitoring/status` *(Protected)*
Query running state and captured packet counts.

### `POST /api/monitoring/start` *(Protected)*
Start live packet capture worker (requires Scapy and Npcap).

### `POST /api/monitoring/stop` *(Protected)*
Stop live packet capture worker.
