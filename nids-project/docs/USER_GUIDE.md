# NIDS User Guide & SOC Operator Manual

Welcome to the **Network Intrusion Detection System (NIDS)**. This guide walks you through logging in, exploring the SOC dashboard, ingesting network traffic, training machine learning classifiers, investigating alerts, and exporting executive reports.

---

## 1. Accessing the System

1. Ensure the backend and frontend are running:
   - Backend: `http://localhost:8000`
   - Frontend: `http://localhost:5173`
2. Open your web browser and navigate to `http://localhost:5173`.
3. You will be greeted by the **Security Operations Center Sign In** screen.
4. Enter default credentials:
   - **Username**: `admin`
   - **Password**: `admin123`
5. Click **Sign In to SOC Console**.

---

## 2. Navigating the SOC Console

The left sidebar provides access to all modules:
- **Dashboard**: Main security overview and real-time telemetry.
- **Network Traffic**: Search, filter, and inspect packet flows.
- **Intrusion Detection**: Interactive feature vector inference console.
- **ML Models**: Performance comparisons, confusion matrices, and training.
- **Datasets**: Dataset benchmark catalog and synthetic generator.
- **Security Alerts**: Alert triage, status updates, and investigation notes.
- **Reports & Analytics**: Period summaries, CSV data exports, and printable reports.
- **Live Monitoring**: Optional real-time packet sniffer controls.
- **Settings**: Analyst account credentials and active model preferences.

---

## 3. Step-by-Step Operator Workflows

### 3.1 Viewing the SOC Dashboard
1. The **Dashboard** aggregates records directly from the SQLite database.
2. Review the 6 core metric cards:
   - Total Packets Logged
   - Benign Traffic Count
   - Intrusions Flagged
   - Overall Attack Rate (%)
   - Critical Severity Alerts
   - Total Alerts Pending Action
3. Hover over the **Traffic Volume & Detection History** area chart to inspect daily normal vs attack counts.
4. Click **Refresh** at any time to re-query the database.

### 3.2 Ingesting and Analyzing Network Traffic
1. Click **Network Traffic** in the sidebar.
2. To import a new flow capture, click **Upload Traffic CSV**.
3. Select your `.csv` file (e.g., standard NSL-KDD format) and click **Upload & Parse**.
4. Choose a trained classifier from the **Model** dropdown next to the action bar, then click **Run Detection Engine** to classify all unprocessed records.
5. The system runs the selected machine learning model, predicts `Normal` vs `Attack` (with DoS, Probe, R2L, or U2R category inference), and automatically generates security alerts for detected threats.
6. Click the **Eye icon** next to any record to view its full 41-feature NSL-KDD vector in a slide-out drawer, or click the **Play icon** (in the table row or drawer) to classify an individual packet on demand.

### 3.3 Training Machine Learning Models
1. Click **ML Models** in the sidebar.
2. Select your training dataset from the dropdown (e.g., `sample_nsl_kdd`).
3. Click **Train All 3 Algorithms**.
4. The system executes stratified 80/20 train/test splits and trains:
   - **Random Forest**: Best general ensemble classifier.
   - **Decision Tree**: Fast single-tree rule model.
   - **Logistic Regression**: Linear boundary classifier with standard scaling.
5. Review the updated **Accuracy**, **Precision**, **Recall**, and **F1 Score** metrics.
6. Inspect the **Confusion Matrix** (True Negatives, False Positives, False Negatives, True Positives) for each model.
7. Click **Set as Active Model** on any model to make it the primary detector for the entire system.

### 3.4 Interactive Live Inference
1. Navigate to **Intrusion Detection**.
2. Click any of the **Attack & Normal Traffic Scenarios (Presets)** across the top:
   - *Standard Web Browsing (Normal)*
   - *Neptune SYN Flood (DoS Attack)*
   - *Port Scanning Reconnaissance (Probe Attack)*
   - *FTP Password Brute-Force (R2L Attack)*
   - *Buffer Overflow Shell Exploit (U2R Attack)*
3. Notice how the flow parameters (protocol, flag, bytes, error rate, host count) automatically populate.
4. Click **Execute Prediction**.
5. The model evaluates the vector in milliseconds and displays:
   - Verdict: `NORMAL TRAFFIC` or `INTRUSION DETECTED`
   - Confidence Percentage (e.g., `99.2%`)
   - Tactical Threat Category (e.g., `DoS`, `Probe`)

### 3.5 Investigating and Resolving Security Alerts
1. Click **Security Alerts** in the sidebar.
2. Filter by **Severity** (`Critical`, `High`, `Medium`, `Low`) or **Status** (`New`, `Acknowledged`, `Resolved`).
3. Click the **Eye icon** on any alert to open the **Analyst Investigation Drawer**.
4. Update the lifecycle state:
   - Click **Acknowledge** when actively triaging.
   - Click **Mark Resolved** once the threat has been mitigated.
   - Click **False Positive** if the traffic was benign.
5. Enter observations into the **Analyst Investigation Notes** box (e.g., "Isolated host 192.168.1.45 at switch port 4") and click **Append Investigation Note**.

### 3.6 Generating Executive Reports & Exports
1. Navigate to **Reports & Analytics**.
2. Choose a reporting window (e.g., *Last 30 Days*).
3. Review the executive summary, attack categories table, and model benchmark comparisons.
4. Click **Export Traffic CSV** or **Export Alerts CSV** to download raw database records into spreadsheets.
5. Click **Print Report** to open your browser's print dialog (formatted cleanly with a dedicated print CSS stylesheet).

### 3.7 Live Network Packet Capture (Monitoring)
1. Click **Live Monitoring** in the sidebar.
2. Click **Start Live Sniffing** to start the background packet capture worker.
   - If **Scapy** and **Npcap** are installed with Administrator privileges, live Layer 2/3 capture is used.
   - If raw capture drivers are absent, the engine automatically runs in **Live Stream Simulation Mode**, generating realistic NSL-KDD packet flows, classifying them in real time, and dispatching security alerts.
3. Click **Stop Sniffing** to halt the background worker cleanly.

---

## 4. System Settings & Administration

1. Go to **Settings** in the sidebar.
2. In **Analyst Account Profile**, update your display name and email address.
3. In **Change Security Password**, change your administrator password.
4. In **Primary Detection Model**, select which model acts as the default engine across the system.
