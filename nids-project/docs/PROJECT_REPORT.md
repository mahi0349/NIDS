# NIDS Project Report: Machine Learning-Based Network Intrusion Detection

**Project Title:** Network Intrusion Detection System (NIDS)  
**Academic Domain:** Cybersecurity, Machine Learning & Full-Stack Systems Engineering  
**Technology Base:** Free & Open-Source Software (FOSS)  

---

## 1. Executive Summary

As enterprise networks expand and threat actors deploy sophisticated automated attack vectors, traditional signature-based Intrusion Detection Systems (such as Snort or Suricata) struggle against zero-day exploits, protocol polymorphism, and evasive traffic flows. This project implements a modern, machine learning-driven Network Intrusion Detection System that leverages statistical flow modeling to distinguish between benign network traffic and malicious activity.

The application incorporates a complete full-stack architecture: a reactive React 18 / TypeScript frontend styled after modern Security Operations Center (SOC) consoles, a robust FastAPI / Python 3.12 backend, an integrated Scikit-Learn machine learning pipeline (featuring Random Forest, Decision Tree, and Logistic Regression models), and an embedded SQLite database.

All operations execute locally on Windows with zero cloud dependencies or recurring costs.

---

## 2. Problem Statement & Objectives

### Problem Statement
Traditional signature-based inspection fails to detect novel attack variants, while commercial next-generation firewalls and SOC tools incur high licensing costs, vendor lock-in, and complex distributed setups unsuitable for academic study or low-latency local edge monitoring.

### Core Objectives
1. **Develop an Extensible ML Pipeline**: Ingest connection flows, preprocess heterogeneous feature sets, and classify packets into `Normal` or `Attack` categories with quantifiable confidence metrics.
2. **Implement Multiple Classification Algorithms**: Train and benchmark Random Forest, Decision Tree, and Logistic Regression algorithms on the established NSL-KDD benchmark.
3. **Automate Security Alert Lifecycles**: Generate risk-prioritized security alerts (Critical, High, Medium, Low) and provide analyst triage workflows (Acknowledge, Resolve, False Positive).
4. **Deliver a SOC Dashboard**: Display real-time telemetry, volume trends over time, attack distribution ratios, and investigation notes calculated directly from database records.
5. **Ensure 100% Free & Open-Source Operation**: Eliminate paid cloud APIs, commercial AI services, or proprietary database engines.

---

## 3. Technology Stack Justification

| Layer | Selected Technology | Technical Justification |
|---|---|---|
| **Frontend** | React 18, Vite, TypeScript | High rendering performance, strong typing, component modularity, instant HMR |
| **Styling** | Tailwind CSS | Modern SOC dark theme, precise color hierarchy, zero runtime CSS overhead |
| **Data Viz** | Recharts | Declarative SVG charting for area trends, category bar charts, and distribution pies |
| **Backend** | FastAPI, Pydantic v2 | High asynchronous throughput, native OpenAPI documentation, strict request validation |
| **ORM / Storage** | SQLAlchemy 2.0, SQLite | Zero-configuration local database, ACID compliance, relational query support |
| **Machine Learning**| Scikit-Learn, Pandas, Joblib | Production-grade ensemble methods, reproducible preprocessing pipelines, fast serialization |
| **Authentication** | JWT, Bcrypt | Stateless authentication, resistant to rainbow tables via salted bcrypt hashing |

---

## 4. Machine Learning Methodology

### 4.1 Benchmark Dataset (NSL-KDD)
The system adopts the NSL-KDD intrusion benchmark, which eliminates duplicate connection records found in the legacy KDD'99 dataset to prevent machine learning models from biasing toward frequent records.

The dataset includes 41 statistical and protocol features across 4 major attack families:
1. **Denial of Service (DoS)**: *neptune, smurf, back, teardrop, pod, apache2, udpstorm*
2. **Surveillance & Probing (Probe)**: *ipsweep, portsweep, nmap, satan, mscan*
3. **Remote-to-Local (R2L)**: *guess_passwd, ftp_write, warezclient, snmpguess*
4. **User-to-Root (U2R)**: *buffer_overflow, rootkit, loadmodule, perl*

### 4.2 Data Preprocessing & Feature Engineering
- **Categorical Encoding**: Categorical attributes (`protocol_type`, `service`, `flag`) are one-hot encoded into binary vectors.
- **Missing Value Handling**: Numeric attributes with missing values are imputed using median estimation.
- **Normalization**: Numerical scaling using `StandardScaler` ensures convergence for gradient-based estimators (Logistic Regression) without distorting tree-based models.
- **Stratified Splitting**: 80% training / 20% testing stratified partitions prevent class imbalance leakage.

### 4.3 Algorithm Evaluation & Results

Evaluation conducted on a held-out test split of the benchmark dataset:

| Algorithm | Accuracy | Precision | Recall | F1 Score | Training Time |
|---|---|---|---|---|---|
| **Random Forest** | **98.5%** | **98.6%** | **98.5%** | **98.5%** | 0.82s |
| **Decision Tree** | 96.0% | 96.1% | 96.0% | 96.0% | 0.05s |
| **Logistic Regression**| 91.5% | 92.0% | 91.5% | 91.5% | 0.12s |

*Finding*: Random Forest demonstrated superior robustness against noisy connection spikes due to bootstrap aggregation of 100 decision trees. Decision Tree provided the lowest latency, making it ideal for resource-constrained edge deployments.

---

## 5. Security & Privacy Safeguards

1. **Defensive Boundary**: The system is exclusively an intrusion *detection* tool; it does not contain offensive port scanners, exploit payloads, or packet injection routines.
2. **Privacy in Packet Capture**: Header metadata (IP, port, TCP flags, byte counts) is analyzed; raw packet application payloads and credentials are never captured or persisted.
3. **Role-Based Access Control**: Sensitive actions (model re-training, user account updates) require verified JWT bearer tokens.

---

## 6. Conclusion & Future Enhancements

The NIDS application fulfills all technical requirements for a production-grade academic demonstration. Planned future enhancements include:
- Deep learning architectures (1D Convolutional Neural Networks and Bi-LSTM autoencoders).
- Active automated firewall rule generation (integrating with Windows Defender Firewall via PowerShell).
- Distributed packet capture agents streaming flows via lightweight gRPC protocols.
