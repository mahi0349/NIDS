# System Architecture & Technical Design

This document details the software architecture, data flow, component interactions, and modular separation of the Network Intrusion Detection System (NIDS).

---

## 1. High-Level Architecture Diagram

```
+---------------------------------------------------------------------------------+
|                                 CLIENT TIER                                     |
|  React 18 + TypeScript + Vite + Tailwind CSS + Recharts + Lucide Icons          |
|                                                                                 |
|  [Dashboard] [Traffic Table] [Inference Console] [ML Models] [Alerts] [Reports] |
+----------------------------------------+----------------------------------------+
                                         |
                                         | HTTPS / JSON / Bearer JWT
                                         |
+----------------------------------------v----------------------------------------+
|                                APPLICATION TIER                                 |
|                         FastAPI (Asynchronous Python 3.12)                      |
|                                                                                 |
|   +-------------------+  +--------------------+  +--------------------------+   |
|   |   Auth Service    |  |  Traffic Ingestion |  |    Detection Engine      |   |
|   |  - JWT Generator  |  |  - CSV Parser      |  |  - Preprocessing Matrix  |   |
|   |  - Bcrypt Hasher  |  |  - Feature Mapper  |  |  - Scikit-Learn Pipeline |   |
|   +-------------------+  +--------------------+  +--------------------------+   |
|                                                                                 |
|   +-------------------+  +--------------------+  +--------------------------+   |
|   |  Alert Management |  | Dataset Preprocess |  |     Reporting Engine     |   |
|   |  - Severity Rule  |  |  - Imputer         |  |  - Aggregation Queries   |   |
|   |  - Triage FSM     |  |  - One-Hot Encoder |  |  - CSV Streaming Export  |   |
|   +-------------------+  +--------------------+  +--------------------------+   |
+-------------------+-------------------------------------+-----------------------+
                    |                                     |
                    | SQLAlchemy ORM                      | Joblib File I/O
                    |                                     |
+-------------------v---------------+  +------------------v-----------------------+
|          PERSISTENCE TIER         |  |             MODEL STORAGE                |
|          SQLite (nids.db)         |  |              (models/)                   |
|                                   |  |                                          |
|  - users                          |  |  - random_forest_model.joblib            |
|  - traffic_records                |  |  - decision_tree_model.joblib            |
|  - detection_results              |  |  - logistic_regression_model.joblib      |
|  - security_alerts                |  |  - feature_metadata.json                 |
|  - datasets & ml_models           |  |                                          |
+-----------------------------------+  +------------------------------------------+
```

---

## 2. Component Subsystems

### 2.1 Frontend Architecture (Presentation Tier)
- **Single Page Application (SPA)**: Powered by Vite 6 and React 18 with client-side routing via React Router v6.
- **State Management**:
  - `AuthContext`: Manages user credentials, active JWT token in `localStorage`, and token refresh/expiration events.
  - Page-level reactive state: Tracks table pagination, dynamic filtering parameters, and real-time inference inputs.
- **HTTP Client**: Axios configured with request interceptors to automatically attach the `Authorization: Bearer <token>` header, and response interceptors to catch 401 Unauthorized responses and route to `/login?expired=1`.
- **Styling Architecture**: Tailwind CSS with customized dark cyber theme palette:
  - Background: `#0a0d14`
  - Cards: `#111726` with subtle `#1e293b` borders
  - Accents: Cyan (`#06b6d4`), Blue (`#3b82f6`), Emerald (`#10b981`), Rose (`#f43f5e`), Amber (`#f59e0b`)

### 2.2 Backend Architecture (Application Tier)
- **FastAPI Framework**: Modular router architecture (`app/api/`):
  - `auth.py`: User registration, login, profile management, password change.
  - `dashboard.py`: Statistical telemetry queries directly executed against SQLite.
  - `traffic.py`: Uploading CSV flow records, table pagination, flow detail drawer.
  - `models.py`: Algorithm training, comparison benchmarks, real-time prediction.
  - `alerts.py`: Security alert lifecycle (New -> Acknowledged -> Resolved / False Positive), notes.
  - `datasets.py`: Benchmark dataset management, file validation, synthetic sample generator.
  - `reports.py`: CSV streaming responses and period summaries.
  - `monitoring.py`: Status and control for the optional Scapy packet capture worker.
- **Dependency Injection**: `get_db` provides per-request database sessions; `get_current_user` enforces JWT bearer token authentication.

### 2.3 Machine Learning Pipeline (Inference & Training Tier)
- **Preprocessing Pipeline (`app/ml/preprocessing.py`)**:
  - Extracts 41 NSL-KDD features.
  - Maps multi-class attacks into 4 primary tactical categories: DoS, Probe, R2L, and U2R.
  - Builds one-hot dummy columns for categorical values (`protocol_type`, `service`, `flag`) and stores the exact column order in JSON metadata for deterministic feature alignment during single-record inference.
- **Model Pipeline (`app/ml/engine.py`)**:
  - Encapsulates estimators inside `sklearn.pipeline.Pipeline`.
  - For Logistic Regression, automatically prepends `StandardScaler`.
  - Serializes fitted pipelines and metadata into `models/*.joblib`.
  - Dynamic loading allows switching active models without process restarts.

### 2.4 Persistence Tier (Database)
- **SQLite Database (`nids.db`)**: Local single-file relational database requiring no external server process.
- **SQLAlchemy 2.0 ORM**: Manages table definitions, foreign key constraints, indexes on high-frequency query columns (`timestamp`, `source_ip`, `destination_ip`, `severity`, `status`), and cascading relationships.

---

## 3. Data Flow Sequences

### 3.1 Batch CSV Telemetry Ingestion & Detection Flow
```
User (Browser)          FastAPI Backend           ML Engine            SQLite DB
      |                        |                      |                    |
      |-- 1. POST CSV File --->|                      |                    |
      |                        |-- 2. Validate/Parse->|                    |
      |                        |-- 3. Save Records ----------------------->|
      |<-- 4. Upload OK -------|                      |                    |
      |                        |                      |                    |
      |-- 5. Run Detection --->|                      |                    |
      |                        |-- 6. Preprocess ---->|                    |
      |                        |-- 7. Predict Batch ->|                    |
      |                        |<-- 8. Predictions ---|                    |
      |                        |-- 9. Insert Detections & Alerts --------->|
      |<-- 10. Summary --------|                      |                    |
```

### 3.2 Live Single-Record Inference Flow
```
User (Console)          FastAPI Backend       Scikit-Learn Model       SQLite DB
      |                        |                      |                    |
      |-- 1. Feature JSON ---->|                      |                    |
      |                        |-- 2. Load Pipeline ->|                    |
      |                        |-- 3. Align Columns ->|                    |
      |                        |-- 4. Predict & Proba>|                    |
      |                        |<-- 5. Class & Conf --|                    |
      |                        |-- 6. (If Attack) Create Alert ----------->|
      |<-- 7. Result JSON -----|                      |                    |
```
