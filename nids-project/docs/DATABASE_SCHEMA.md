# Database Schema Specification

The Network Intrusion Detection System uses a relational **SQLite** database (`nids.db`) managed via **SQLAlchemy 2.0 ORM**.

---

## 1. Entity-Relationship Diagram (ERD)

```
+--------------------+           +----------------------+
|       users        |           |      audit_logs      |
+--------------------+           +----------------------+
| id (PK)            |           | id (PK)              |
| username           |           | timestamp            |
| email              |           | user_id              |
| hashed_password    |           | username             |
| full_name          |           | action               |
| role               |           | resource_type        |
| is_active          |           | resource_id          |
| created_at         |           | details              |
| updated_at         |           | ip_address           |
+--------------------+           +----------------------+

+--------------------+           +----------------------+
|      datasets      |           |      ml_models       |
+--------------------+           +----------------------+
| id (PK)            |           | id (PK)              |
| name               |           | name                 |
| filename           |           | display_name         |
| file_path          |           | algorithm            |
| file_size          |           | dataset_id           |
| num_rows           |           | accuracy             |
| num_columns        |           | precision_score      |
| columns_info       |           | recall               |
| column_types       |           | f1_score             |
| class_distribution |           | confusion_matrix     |
| status             |           | is_active            |
| data_source        |           | trained_at           |
+--------------------+           +----------------------+
          |
          | 1:N
+---------v----------+ 1:1       +----------------------+
|  traffic_records   +---------->|  detection_results   |
+--------------------+           +----------------------+
| id (PK)            |           | id (PK)              |
| timestamp          |           | traffic_record_id(FK)|
| source_ip          |           | prediction           |
| destination_ip     |           | attack_category      |
| source_port        |           | confidence           |
| destination_port   |           | model_used           |
| protocol           |           | original_label       |
| duration           |           | predicted_at         |
| src_bytes          |           +----------------------+
| dst_bytes          |
| service            |           +----------------------+
| flag               |           |   security_alerts    |
| raw_features (JSON)|           +----------------------+
| data_source        |           | id (PK)              |
| dataset_id (FK)    |           | timestamp            |
+--------------------+           | source_ip            |
                                 | destination_ip       |
                                 | protocol             |
                                 | attack_category      |
                                 | severity             |
                                 | confidence           |
                                 | status               |
                                 | notes                |
                                 | acknowledged_by      |
                                 | resolved_by          |
                                 +----------------------+
```

---

## 2. Table Definitions

### 2.1 `users` Table
Stores authenticated operators and security analysts.

| Column | Type | Constraints | Description |
|---|---|---|---|
| `id` | INTEGER | PRIMARY KEY, AUTOINCREMENT | Unique user identifier |
| `username` | VARCHAR(50) | UNIQUE, NOT NULL, INDEX | Login username |
| `email` | VARCHAR(100) | UNIQUE, NOT NULL, INDEX | Analyst email address |
| `hashed_password` | VARCHAR(255) | NOT NULL | Salted bcrypt password hash |
| `full_name` | VARCHAR(100) | DEFAULT "" | Display name |
| `role` | VARCHAR(20) | DEFAULT "analyst" | Access level (`admin` or `analyst`) |
| `is_active` | BOOLEAN | DEFAULT TRUE | Account state |
| `created_at` | DATETIME | DEFAULT UTC NOW | Record creation timestamp |
| `updated_at` | DATETIME | DEFAULT UTC NOW | Last update timestamp |

### 2.2 `traffic_records` Table
Stores ingested network flow connections and feature telemetry.

| Column | Type | Constraints | Description |
|---|---|---|---|
| `id` | INTEGER | PRIMARY KEY, AUTOINCREMENT | Unique flow identifier |
| `timestamp` | DATETIME | DEFAULT UTC NOW, INDEX | Connection timestamp |
| `source_ip` | VARCHAR(45) | INDEX | Origin IP address |
| `destination_ip` | VARCHAR(45) | INDEX | Target IP address |
| `source_port` | INTEGER | DEFAULT 0 | Origin port |
| `destination_port`| INTEGER | DEFAULT 0 | Target port |
| `protocol` | VARCHAR(20) | INDEX | Protocol (`tcp`, `udp`, `icmp`) |
| `duration` | FLOAT | DEFAULT 0.0 | Connection length in seconds |
| `src_bytes` | INTEGER | DEFAULT 0 | Data bytes from source to destination |
| `dst_bytes` | INTEGER | DEFAULT 0 | Data bytes from destination to source |
| `service` | VARCHAR(50) | DEFAULT "" | Network service (`http`, `ftp`, etc.) |
| `flag` | VARCHAR(20) | DEFAULT "" | Connection status flag (`SF`, `S0`, `REJ`) |
| `raw_features` | TEXT (JSON) | DEFAULT "{}" | Full serialized feature vector |
| `data_source` | VARCHAR(50) | DEFAULT "csv_import"| Source (`csv_import`, `sample`, `live_capture`) |
| `dataset_id` | INTEGER | FOREIGN KEY (`datasets.id`)| Associated benchmark dataset (optional) |

### 2.3 `detection_results` Table
Stores model inference outcomes for individual traffic records.

| Column | Type | Constraints | Description |
|---|---|---|---|
| `id` | INTEGER | PRIMARY KEY, AUTOINCREMENT | Unique result identifier |
| `traffic_record_id` | INTEGER | FOREIGN KEY, INDEX | Referenced traffic record |
| `prediction` | VARCHAR(20) | INDEX | Classification (`normal` or `attack`) |
| `attack_category` | VARCHAR(50) | INDEX | Classified tactical category (`DoS`, `Probe`, etc.) |
| `confidence` | FLOAT | DEFAULT 0.0 | Model prediction probability (0.0 to 1.0) |
| `model_used` | VARCHAR(100) | DEFAULT "" | Classifier name (`random_forest`, etc.) |
| `original_label` | VARCHAR(50) | NULLABLE | Ground-truth benchmark label if known |
| `predicted_at` | DATETIME | DEFAULT UTC NOW | Inference timestamp |

### 2.4 `security_alerts` Table
Automated threat incident logs requiring SOC analyst investigation.

| Column | Type | Constraints | Description |
|---|---|---|---|
| `id` | INTEGER | PRIMARY KEY, AUTOINCREMENT | Unique alert identifier |
| `timestamp` | DATETIME | DEFAULT UTC NOW, INDEX | Alert trigger timestamp |
| `source_ip` | VARCHAR(45) | NOT NULL | Attacking source IP address |
| `destination_ip`| VARCHAR(45) | NOT NULL | Target destination IP address |
| `protocol` | VARCHAR(20) | DEFAULT "TCP" | Transport protocol |
| `attack_category`| VARCHAR(50) | INDEX | Attack category (`DoS`, `Probe`, `R2L`, `U2R`) |
| `severity` | VARCHAR(20) | INDEX | Risk tier (`critical`, `high`, `medium`, `low`) |
| `confidence` | FLOAT | DEFAULT 0.0 | Probability score |
| `description` | TEXT | NOT NULL | Natural language event summary |
| `status` | VARCHAR(20) | INDEX | State (`new`, `acknowledged`, `resolved`, `false_positive`) |
| `model_used` | VARCHAR(100) | NOT NULL | Detecting model name |
| `notes` | TEXT | DEFAULT "" | Multi-line analyst investigation logs |
| `acknowledged_by`| VARCHAR(100)| NULLABLE | Analyst username who acknowledged |
| `resolved_by` | VARCHAR(100)| NULLABLE | Analyst username who resolved |
| `acknowledged_at`| DATETIME | NULLABLE | Acknowledgment timestamp |
| `resolved_at` | DATETIME | NULLABLE | Resolution timestamp |

### 2.5 `datasets` Table
Tracks uploaded benchmark datasets and synthetic training sets.

| Column | Type | Constraints | Description |
|---|---|---|---|
| `id` | INTEGER | PRIMARY KEY, AUTOINCREMENT | Unique dataset identifier |
| `name` | VARCHAR(200) | NOT NULL | Dataset display name |
| `filename` | VARCHAR(255) | NOT NULL | Original CSV filename |
| `file_path` | VARCHAR(500) | NOT NULL | Absolute disk location |
| `file_size` | INTEGER | DEFAULT 0 | Size on disk in bytes |
| `num_rows` | INTEGER | DEFAULT 0 | Total connection rows |
| `num_columns` | INTEGER | DEFAULT 0 | Total feature columns |
| `class_distribution`| TEXT (JSON) | DEFAULT "{}" | Key-value counts of target labels |
| `dataset_type` | VARCHAR(50) | DEFAULT "nsl-kdd" | Benchmark format type |
| `status` | VARCHAR(20) | DEFAULT "uploaded"| Status (`uploaded`, `trained`, `failed`) |
| `data_source` | VARCHAR(50) | DEFAULT "user_upload"| Source (`user_upload`, `sample`) |

### 2.6 `ml_models` Table
Tracks trained Scikit-Learn model artifacts and evaluation metrics.

| Column | Type | Constraints | Description |
|---|---|---|---|
| `id` | INTEGER | PRIMARY KEY, AUTOINCREMENT | Model metadata identifier |
| `name` | VARCHAR(100) | NOT NULL | Internal algorithm key |
| `display_name` | VARCHAR(100) | NOT NULL | Human-readable title |
| `algorithm` | VARCHAR(100) | NOT NULL | Algorithm type |
| `accuracy` | FLOAT | DEFAULT 0.0 | Evaluation test accuracy |
| `precision_score`| FLOAT | DEFAULT 0.0 | Weighted precision |
| `recall` | FLOAT | DEFAULT 0.0 | Weighted recall |
| `f1_score` | FLOAT | DEFAULT 0.0 | Weighted F1 metric |
| `confusion_matrix`| TEXT (JSON)| DEFAULT "[]" | 2x2 test split confusion matrix |
| `is_active` | BOOLEAN | DEFAULT FALSE | Current primary detector flag |
| `file_path` | VARCHAR(500) | NOT NULL | Path to `.joblib` model artifact |
| `trained_at` | DATETIME | DEFAULT UTC NOW | Model completion timestamp |

### 2.7 `audit_logs` Table
Maintains compliance audit trails of all sensitive actions.

| Column | Type | Constraints | Description |
|---|---|---|---|
| `id` | INTEGER | PRIMARY KEY, AUTOINCREMENT | Audit log ID |
| `timestamp` | DATETIME | DEFAULT UTC NOW, INDEX | Action timestamp |
| `user_id` | INTEGER | NULLABLE | Acting user ID |
| `username` | VARCHAR(100) | DEFAULT "system" | Acting username |
| `action` | VARCHAR(100) | INDEX | Action performed (`login`, `model_train`, etc.) |
| `resource_type` | VARCHAR(50) | DEFAULT "" | Entity affected (`traffic`, `alert`, `ml_model`) |
| `details` | TEXT | DEFAULT "" | Descriptive action log |
