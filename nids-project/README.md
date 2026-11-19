# Network Intrusion Detection System (NIDS)

An enterprise-grade, web-based Network Intrusion Detection System (NIDS) inspired by modern Security Operations Center (SOC) platforms. It analyzes network packet telemetry, detects suspicious activities using machine learning (Random Forest, Decision Tree, Logistic Regression), classifies traffic as Normal or Attack, dispatches security alerts, persists detection logs into SQLite, and provides an interactive SOC monitoring dashboard.

Built with a **100% free and open-source technology stack** with zero paid cloud dependencies, designed for local execution on Windows.

---

## Table of Contents
1. [Key Features](#key-features)
2. [Technology Stack](#technology-stack)
3. [System Architecture](#system-architecture)
4. [Project Folder Structure](#project-folder-structure)
5. [Prerequisites & Environment Setup](#prerequisites--environment-setup)
6. [Backend Installation & Database Setup](#backend-installation--database-setup)
7. [Frontend Installation & Build](#frontend-installation--build)
8. [Running the Application](#running-the-application)
9. [Default Access & Credentials](#default-access--credentials)
10. [Machine Learning Pipeline](#machine-learning-pipeline)
11. [Running Tests](#running-tests)
12. [Troubleshooting](#troubleshooting)
13. [Project Documentation Links](#project-documentation-links)

---

## Key Features

- **SOC Cybersecurity Dashboard**: Real-time telemetry overview with 6 dynamic summary cards, traffic volume area charts, attack ratio donuts, category distribution bar charts, and alert feeds.
- **Machine Learning Detection Engine**: Genuine scikit-learn models (Random Forest, Decision Tree, Logistic Regression) with automated preprocessing, one-hot categorical encoding, and feature normalization.
- **Traffic Telemetry Management**: Search, filter by protocol/IP/class, inspect full 41-feature NSL-KDD packet vectors, and run on-demand batch inference.
- **Live Inference Console**: Interactive parameter tuning with 5 attack presets (Standard HTTP, Neptune SYN Flood DoS, Portscan Probe, FTP Brute-Force R2L, Buffer Overflow U2R).
- **Security Alert Triage**: Automated alert creation from high-confidence attack predictions with severity ratings (Critical, High, Medium, Low), workflow states (New, Acknowledged, Resolved, False Positive), and timestamped investigation notes.
- **Dataset Management**: Upload custom CSV benchmarks, view class distributions, and generate 1,000 synthetic records with one click.
- **Comprehensive Reports**: Filterable date ranges, printable SOC incident reports, and CSV exports for packet records and security alerts.
- **Optional Live Sniffer Module**: Layer 2/3 packet sniffer support with Scapy and Npcap with full privacy safeguards.
- **JWT Authentication & RBAC**: Secure bcrypt password hashing, token expiration handling, and session management.

---

## Technology Stack

### Backend
- **Language**: Python 3.12+
- **API Framework**: FastAPI 0.115+
- **Data Validation**: Pydantic v2
- **ORM & Database**: SQLAlchemy 2.0 with SQLite (`nids.db`)
- **Authentication**: JWT (`python-jose`) and `bcrypt` password hashing
- **Testing**: Pytest & HTTPX TestClient

### Machine Learning
- **Libraries**: Scikit-Learn 1.6+, Pandas 2.2+, NumPy 2.2+, Joblib 1.4+
- **Algorithms**:
  - Random Forest Classifier (100 estimators, max depth 20)
  - Decision Tree Classifier (Gini impurity, max depth 20)
  - Logistic Regression (L-BFGS solver with Standard Scaler normalization)
- **Evaluation**: Accuracy, Weighted Precision, Weighted Recall, F1 Score, and 2x2 Confusion Matrix

### Frontend
- **Framework**: React 18 with TypeScript and Vite 6
- **Styling**: Tailwind CSS with dark SOC cyber theme (`#0a0d14`, `#111726`)
- **Visualizations**: Recharts 2.15 (Area, Bar, and Pie Charts)
- **Icons**: Lucide React
- **Routing**: React Router v6
- **HTTP Client**: Axios with JWT request/response interceptors
- **Testing**: Vitest & React Testing Library

---

## System Architecture

```
+-------------------------------------------------------------+
|                      React 18 Frontend                      |
| (Vite + TypeScript + Tailwind CSS + Recharts + Lucide Icons)|
+------------------------------+------------------------------+
                               | REST API (HTTP / JSON / JWT)
+------------------------------v------------------------------+
|                      FastAPI Backend Engine                 |
|  - Auth & Security (/api/auth)                              |
|  - Dashboard Telemetry (/api/dashboard)                     |
|  - Traffic Ingestion & Filtering (/api/traffic)             |
|  - Model Training & Inference (/api/models)                 |
|  - Security Alert Lifecycle (/api/alerts)                   |
|  - Dataset Preprocessor (/api/datasets)                     |
|  - Reports & CSV Export (/api/reports)                      |
|  - Live Sniffer Controller (/api/monitoring)                |
+---------------+-----------------------------+---------------+
                |                             |
+---------------v---------------+ +-----------v---------------+
|        SQLite Database        | |      Scikit-Learn ML      |
|           (nids.db)           | |    Joblib Model Storage   |
|  - Users                      | |  - Random Forest Pipeline |
|  - Traffic Records            | |  - Decision Tree Pipeline |
|  - Detection Results          | |  - Logistic Regr Pipeline |
|  - Security Alerts            | |  - Preprocessing Encoders |
|  - Datasets & MLModels        | +---------------------------+
+-------------------------------+
```

---

## Project Folder Structure

```
d:/NIDS/nids-project/
├── backend/
│   ├── app/
│   │   ├── api/             # FastAPI API route controllers
│   │   │   ├── auth.py
│   │   │   ├── dashboard.py
│   │   │   ├── traffic.py
│   │   │   ├── alerts.py
│   │   │   ├── models.py
│   │   │   ├── datasets.py
│   │   │   ├── reports.py
│   │   │   └── monitoring.py
│   │   ├── core/            # Config, security, and auth dependencies
│   │   │   ├── config.py
│   │   │   ├── security.py
│   │   │   └── dependencies.py
│   │   ├── database/        # SQLite database session and engine
│   │   │   └── session.py
│   │   ├── models/          # SQLAlchemy ORM models
│   │   │   ├── user.py
│   │   │   ├── traffic.py
│   │   │   ├── alert.py
│   │   │   ├── dataset.py
│   │   │   ├── ml_model.py
│   │   │   └── audit_log.py
│   │   ├── schemas/         # Pydantic schemas for request/response
│   │   │   └── schemas.py
│   │   ├── ml/              # Scikit-learn pipelines & sample data
│   │   │   ├── preprocessing.py
│   │   │   ├── engine.py
│   │   │   └── sample_data.py
│   │   ├── utils/           # Database seeding script
│   │   │   └── seed_demo_data.py
│   │   └── main.py          # FastAPI application entry point
│   ├── tests/               # Backend Pytest test suite
│   │   └── test_backend.py
│   ├── requirements.txt
│   └── pytest.ini
├── frontend/
│   ├── src/
│   │   ├── components/      # Badges, stat cards, toast, sidebar, header
│   │   ├── context/         # AuthContext
│   │   ├── pages/           # 11 SOC pages
│   │   ├── services/        # Axios API client functions
│   │   ├── types/           # TypeScript interfaces
│   │   ├── test/            # Vitest unit tests
│   │   ├── App.tsx
│   │   └── main.tsx
│   ├── package.json
│   ├── vite.config.ts
│   └── tailwind.config.js
├── data/
│   ├── sample/              # Synthetic demo datasets
│   └── datasets/            # User-uploaded benchmarks
├── models/                  # Serialized Joblib pipelines & metadata
├── docs/                    # Detailed technical specifications
│   ├── PROJECT_REPORT.md
│   ├── SYSTEM_ARCHITECTURE.md
│   ├── DATABASE_SCHEMA.md
│   ├── API_DOCUMENTATION.md
│   └── USER_GUIDE.md
└── README.md
```

---

## Prerequisites & Environment Setup

- **Windows 10 / 11**
- **Python 3.12** (available via Python Launcher `py` or official installer)
- **Node.js 18+** & **npm 9+**

---

## Backend Installation & Database Setup

1. Open PowerShell and navigate to the backend directory:
   ```powershell
   cd d:\NIDS\nids-project\backend
   ```

2. Create a virtual environment using Python 3.12:
   ```powershell
   py -3.12 -m venv venv
   ```

3. Activate the virtual environment:
   ```powershell
   .\venv\Scripts\Activate.ps1
   ```

4. Install Python dependencies:
   ```powershell
   pip install -r requirements.txt
   ```

5. Seed the initial database, admin account, and trained ML models:
   ```powershell
   python app/utils/seed_demo_data.py
   ```

---

## Frontend Installation & Build

1. Open a new PowerShell terminal and navigate to the frontend directory:
   ```powershell
   cd d:\NIDS\nids-project\frontend
   ```

2. Install npm packages:
   ```powershell
   npm install
   ```

3. (Optional) Verify the production build:
   ```powershell
   npm run build
   ```

---

## Running the Application

### 1. Start the FastAPI Backend
In the backend terminal (with venv activated):
```powershell
cd d:\NIDS\nids-project\backend
.\venv\Scripts\uvicorn.exe app.main:app --host 127.0.0.1 --port 8000 --reload
```
- API Base URL: `http://localhost:8000`
- Interactive Swagger Documentation: `http://localhost:8000/docs`

### 2. Start the Vite React Frontend
In the frontend terminal:
```powershell
cd d:\NIDS\nids-project\frontend
npm run dev
```
- Frontend Web Console: `http://localhost:5173`

---

## Default Access & Credentials

- **URL**: `http://localhost:5173/login`
- **Username**: `admin`
- **Password**: `admin123`

*(Password can be updated at any time via the Settings page).*

---

## Machine Learning Pipeline

1. **Preprocessing & Encoding**:
   - The NSL-KDD benchmark contains 41 connection attributes.
   - Categorical features (`protocol_type`, `service`, `flag`) are one-hot encoded with saved training vocabulary alignments.
   - Missing numerical values are imputed with median strategies.
   - Continuous features are normalized with standard scaling for logistic regression.

2. **Model Persistence**:
   - Trained scikit-learn pipelines and vocabulary mappings are saved in `models/` using `joblib` (`random_forest_model.joblib`, `decision_tree_model.joblib`, `logistic_regression_model.joblib`).
   - The active model can be swapped seamlessly in real-time without restarting the server.

3. **Inference & Alerts**:
   - Predictions return class (`normal` vs `attack`), confidence score (0.0 to 1.0), and attack category (DoS, Probe, R2L, U2R).
   - High-confidence attacks automatically dispatch alert entries into the SQLite database.

---

## Running Tests

### Backend Tests (Pytest)
```powershell
cd d:\NIDS\nids-project\backend
.\venv\Scripts\pytest.exe -v
```
*(Tests cover JWT authentication, sample generation, model training, live inference, alert updates, and CSV export).*

### Frontend Tests (Vitest)
```powershell
cd d:\NIDS\nids-project\frontend
npm test
```
*(Tests cover component rendering, authentication state routing, and login controls).*

---

## Troubleshooting

- **Port Conflict on 8000**: If another process is using port 8000, start uvicorn on another port:
  `uvicorn app.main:app --port 8080` (and update `frontend/vite.config.ts` proxy target).
- **Execution Policy Error in PowerShell**: If `Activate.ps1` is blocked, run:
  `Set-ExecutionPolicy -Scope Process -ExecutionPolicy Bypass`
- **Scapy or Npcap missing for live sniffer**: The application works completely without live sniffing. If you wish to use live capture, install [Npcap](https://npcap.com/) and run `pip install scapy` inside an administrative terminal.

---

## Project Documentation Links

- [Project Report (docs/PROJECT_REPORT.md)](file:///d:/NIDS/nids-project/docs/PROJECT_REPORT.md)
- [System Architecture (docs/SYSTEM_ARCHITECTURE.md)](file:///d:/NIDS/nids-project/docs/SYSTEM_ARCHITECTURE.md)
- [Database Schema (docs/DATABASE_SCHEMA.md)](file:///d:/NIDS/nids-project/docs/DATABASE_SCHEMA.md)
- [API Documentation (docs/API_DOCUMENTATION.md)](file:///d:/NIDS/nids-project/docs/API_DOCUMENTATION.md)
- [User Guide (docs/USER_GUIDE.md)](file:///d:/NIDS/nids-project/docs/USER_GUIDE.md)
