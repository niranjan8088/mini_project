# PhishGuard Nexus — AI-Based Phishing Website Detection Platform

> **Academic Capstone Mini Project — B.Tech AIML (5th Semester)**  
> *A Privacy-Preserving, Zero-Network, Explainable AI Cyber Threat Analysis SOC Platform*

[![Python](https://img.shields.io/badge/Python-3.10%2B-blue.svg)](https://www.python.org/)
[![FastAPI](https://img.shields.io/badge/FastAPI-0.115-009688.svg)](https://fastapi.tiangolo.com/)
[![React](https://img.shields.io/badge/React-18.0-61DAFB.svg)](https://react.dev/)
[![Vite](https://img.shields.io/badge/Vite-5.4-646CFF.svg)](https://vitejs.dev/)
[![Scikit-Learn](https://img.shields.io/badge/Scikit--Learn-1.5-F7931E.svg)](https://scikit-learn.org/)
[![Tests](https://img.shields.io/badge/Tests-148%20Passed-22C55E.svg)](#automated-testing)

---

## 1. Overview

**PhishGuard Nexus** is an advanced, privacy-preserving phishing website detection platform and Security Operations Center (SOC) investigation dashboard. It inspects structural, lexical, host, and Shannon entropy characteristics of web URLs using a **22-feature deterministic extraction engine** coupled with a **weighted multi-model machine learning ensemble** (Random Forest, Logistic Regression, Decision Tree, Gradient Boosting).

PhishGuard calculates real-time threat risk scores ($0-100$), classifies targets into 5 standardized risk tiers (`LOW`, `GUARDED`, `MEDIUM`, `HIGH`, `CRITICAL`), and generates explainable AI (XAI) feature attribution summaries—all **without making outbound HTTP requests** or contacting external web servers.

---

## 2. Project Folder Structure

The repository is organized following clean separation of concerns:

```
phishguard/
├── backend/                       # FastAPI REST API & Server
│   ├── app/
│   │   ├── models/                # SQLAlchemy ORM Database Models (Scan, Case, AuditLog, Research)
│   │   ├── routers/               # REST API Endpoints (scanner, history, models, cases, research)
│   │   ├── schemas/               # Pydantic Request/Response Validation Schemas
│   │   ├── services/              # Business Logic (feature_extractor, ml_predictor, explainer)
│   │   ├── config.py              # Application Configuration & Environment Settings
│   │   ├── database.py            # SQLite Connection & Session Manager
│   │   └── main.py                # FastAPI Application Factory & Lifespan Hooks
│   ├── .env.example               # Backend Environment Configuration Template
│   ├── requirements.txt           # Python Production Dependencies
│   └── run.py                     # Backend CLI Runner (Uvicorn)
│
├── frontend/                      # React 18 + Vite Single Page Application
│   ├── src/
│   │   ├── assets/                # Static Media Assets & SVG Icons
│   │   ├── components/            # Modular React UI Components
│   │   │   ├── fusion/            # Intelligence Scorecards & Decision Assistants
│   │   │   ├── layout/            # Navigation Header & Sidebar Rail
│   │   │   ├── nexus/             # Command Palette & Global System Monitors
│   │   │   ├── threat/            # Threat Radar, DNA Visualizer & Severity Matrix
│   │   │   └── xai/               # SHAP Waterfall & Model Consensus Visualizers
│   │   ├── context/               # Global State (Theme & User Preferences)
│   │   ├── pages/                 # Full SOC Views (Dashboard, Scanner, Models, History, etc.)
│   │   ├── services/              # Axios REST API Client Layer
│   │   ├── utils/                 # Frontend Evidence Fusion Helpers
│   │   ├── App.jsx                # Application Router & Layout Shell
│   │   ├── index.css              # Global Design Tokens & SOC Styles
│   │   └── main.jsx               # React DOM Entry Point
│   ├── package.json               # Node.js Dependencies & Build Scripts
│   └── vite.config.js             # Vite Build Configuration
│
├── ml/                            # Machine Learning Engineering & Retraining
│   ├── data/                      # Dataset References
│   ├── explainability/            # XAI Attribution Engine (explainer.py)
│   ├── features/                  # Standalone Feature Extraction (url_features.py)
│   ├── models/                    # Scikit-Learn Training Engine (trainer.py)
│   ├── preprocessing/             # Preprocessing & Data Cleaning (preprocess.py)
│   ├── results/                   # Evaluation Metrics, Feature Importances & Reports
│   ├── config.py                  # ML Hyperparameters & Path Settings
│   ├── dataset_validator.py       # Automated Data Quality & Leakage Auditor
│   ├── prepare_real_dataset.py    # 25,000 URL Extractor & Group Splitter
│   └── train_real_world.py        # 5-Fold Grouped CV & Retraining Pipeline
│
├── data/                          # Dataset Storage (Tracked & Audited)
│   ├── processed/                 # Group-Partitioned Splits (train.csv, test.csv)
│   ├── raw/
│   │   ├── real_world/            # 25,000 Curated Real-World URLs (phishing_dataset.csv)
│   │   └── synthetic/             # Development Dataset Baseline
│   └── dataset_quality_report.json# Automated Dataset Quality Audit
│
├── models/                        # Serialized Model Artifacts & Metadata
│   ├── best_model.joblib          # Active Production Model (Random Forest, F1: 0.9955)
│   ├── random_forest.joblib       # Serialized Random Forest Classifier
│   ├── logistic_regression.joblib # Serialized Logistic Regression Classifier
│   ├── decision_tree.joblib       # Serialized Decision Tree Classifier
│   ├── gradient_boosting.joblib   # Serialized Gradient Boosting Classifier
│   ├── scaler.joblib              # StandardScaler (Fitted on Train Set Only)
│   ├── evaluation_results.json    # Verified Test Metrics & 5-Fold CV Scores
│   ├── feature_importances.json   # Model Feature Weight Rankings
│   └── metadata.json              # Versioning & Dataset Benchmark Metadata
│
├── database/                      # Persistent Local Storage
│   └── phishguard.db              # SQLite Database (Scans, Cases, Audit Logs)
│
├── docs/                          # Academic Documentation & Technical Guides
│   ├── reports/                   # Formal Project Reports (PDF & DOCX)
│   ├── report_assets/             # Architecture Diagrams & Benchmark Charts
│   └── README.md                  # Comprehensive Documentation Directory Index
│
├── tests/                         # Automated Test Suite (148 Passed)
│   ├── conftest.py                # Pytest Fixtures & Path Injections
│   ├── test_cases.py              # SOC Case Management Tests
│   ├── test_history_delete.py     # Scan History Lifecycle Tests
│   ├── test_phase5.py             # URL Validation & 5-Tier Boundary Tests
│   ├── test_phase6.py             # Threat Profiling & Scanner Tests
│   ├── test_phase10.py            # Deep Threat Investigation Tests
│   ├── test_phase11.py            # Case Management API Tests
│   ├── test_phase12.py            # User Preferences & Settings Tests
│   ├── test_phase13.py            # Intelligence Fusion Engine Tests
│   ├── test_phase14.py            # Audit Logs & Research Lab Tests
│   └── test_pipeline.py           # Feature Extraction & Model Inference Tests
│
├── .env.example                   # Master Environment Configuration Template
├── .gitignore                     # Git Tracking Exceptions (Protects Secrets & Caches)
├── package.json                   # Root NPM Script Proxy (npm run dev)
├── pytest.ini                     # Pytest Execution Settings
└── README.md                      # Primary Repository Documentation
```

---

## 3. Machine Learning Models & Real-World Benchmark

The PhishGuard machine learning engine is trained on a **25,000-record real-world benchmark dataset** derived from the Kaggle Malicious URLs corpus.

### 3.1 Leakage Prevention Guarantee
To ensure genuine generalization and prevent memorization of domain names:
- URLs are grouped by **registrable domain** (top domain under public suffix via `tldextract`).
- The dataset is split into **Train (19,922 URLs, 12,088 domains)** and **Held-Out Test (5,078 URLs, 3,023 domains)**.
- **Domain Overlap between partitions is exactly 0.**
- Preprocessing (`StandardScaler`) is fitted strictly on the training partition.

### 3.2 Performance Comparison (Held-Out Test Set: 5,078 URLs)

| Model | Accuracy | Precision | Recall | F1-Score | AUC-ROC | Brier Score | 5-Fold Grouped CV F1 | FPR | FNR |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **Random Forest** 🏆 | **99.57%** | **99.71%** | **99.39%** | **0.9955** | **0.9984** | **0.0043** | **0.9960 (±0.0008)** | **0.27%** | **0.61%** |
| **Logistic Regression** | 99.53% | 99.63% | 99.39% | 0.9951 | 0.9982 | 0.0045 | 0.9959 (±0.0007) | 0.34% | 0.61% |
| **Decision Tree** | 99.39% | 99.59% | 99.14% | 0.9936 | 0.9938 | 0.0055 | 0.9947 (±0.0012) | 0.38% | 0.86% |
| **Gradient Boosting** | 99.31% | 99.18% | 99.39% | 0.9928 | 0.9981 | 0.0067 | 0.9951 (±0.0010) | 0.76% | 0.61% |

### 3.3 Production Ensemble Weights
Predictions from all four verified models are combined using a weighted ensemble:
$$\text{Score}_{\text{ensemble}} = 0.35 \cdot P_{\text{RF}} + 0.30 \cdot P_{\text{GB}} + 0.20 \cdot P_{\text{LR}} + 0.15 \cdot P_{\text{DT}}$$

---

## 4. The 22 Canonical URL Features

All features are extracted deterministically in $\sim 1\text{ ms}$ with zero network calls:

| # | Feature Name | Category | Description |
|---|---|---|---|
| 1 | `url_length` | Length Metric | Total character count of the URL |
| 2 | `domain_length` | Length Metric | Character length of the fully qualified domain |
| 3 | `path_length` | Length Metric | Character length of the URL path |
| 4 | `num_dots` | Syntactic | Count of '.' characters in the URL |
| 5 | `num_hyphens` | Syntactic | Count of '-' characters in domain and path |
| 6 | `num_underscores` | Syntactic | Count of '_' characters |
| 7 | `num_slashes` | Syntactic | Count of '/' characters (path nesting depth) |
| 8 | `num_query_params` | Syntactic | Count of query parameter keys |
| 9 | `num_fragments` | Syntactic | Presence of '#' fragment identifiers |
| 10 | `num_at_symbols` | Syntactic | Presence of '@' userinfo redirection symbols |
| 11 | `has_ip_address` | Host Heuristic | IPv4 / IPv6 address used instead of hostname |
| 12 | `has_https` | Security Heuristic | Use of HTTPS scheme |
| 13 | `has_www` | Host Heuristic | Presence of standard 'www.' prefix |
| 14 | `num_digits_in_domain` | Syntactic | Count of numeric digits in domain name |
| 15 | `digit_letter_ratio` | Syntactic | Ratio of numeric digits to alphabetical letters |
| 16 | `url_entropy` | Complexity Metric | Shannon entropy measuring character randomness |
| 17 | `has_suspicious_tld` | Host Heuristic | Known abuse TLD (e.g., .top, .xyz, .tk, .buzz) |
| 18 | `num_subdomains` | Host Heuristic | Number of subdomain levels |
| 19 | `has_shortener` | Host Heuristic | Known URL shortener service (e.g., bit.ly, tinyurl) |
| 20 | `special_char_ratio` | Complexity Metric | Ratio of non-alphanumeric characters |
| 21 | `path_entropy` | Complexity Metric | Shannon entropy of the URL path component |
| 22 | `has_suspicious_keywords`| Lexical Heuristic | Phishing keywords (login, verify, secure, account) |

---

## 5. Prerequisites & Installation

### Prerequisites
- **Python 3.10+** (Python 3.11 recommended)
- **Node.js 18+** and `npm`

### Step 1: Clone and Setup Environment
```bash
git clone https://github.com/your-username/phishguard.git
cd phishguard

# Copy environment configuration
cp .env.example .env
```

### Step 2: Backend Setup
```bash
# Navigate to backend
cd backend

# Create & activate a virtual environment (optional but recommended)
python -m venv venv
# Windows:
venv\Scripts\activate
# Linux/macOS:
source venv/bin/activate

# Install dependencies
pip install -r requirements.txt
```

### Step 3: Frontend Setup
```bash
# In a separate terminal, navigate to frontend
cd frontend
npm install
```

---

## 6. Running the Application

### Option A: From Repository Root (Recommended)
You can launch both services directly from the project root:

```bash
# Start Frontend Dev Server (http://localhost:5173)
npm run dev

# In a separate terminal, start Backend Server (http://localhost:8000)
cd backend && python run.py
```

### Option B: Individual Service Commands
- **Backend Server:**
  ```bash
  cd backend
  python run.py
  # API Docs available at http://localhost:8000/docs
  ```
- **Frontend Application:**
  ```bash
  cd frontend
  npm run dev
  # Application available at http://localhost:5173
  ```

---

## 7. Model Training & Pipeline CLI

To reproduce the dataset extraction, group-aware partitioning, and model training:

```bash
# 1. Verify Dataset Quality & Audit
python ml/dataset_validator.py

# 2. Extract 25,000 URLs & Generate 22 Features with Zero Domain Leakage
python ml/prepare_real_dataset.py

# 3. Train All 4 Models & Execute 5-Fold Grouped Cross-Validation
python ml/train_real_world.py
```

Artifacts are automatically validated and persisted to `models/` and `ml/results/`.

---

## 8. Automated Testing

PhishGuard maintains an extensive test suite verifying URL safety, feature parity, model predictions, database transactions, and API contracts.

```bash
# Run full automated test suite (148 tests)
python -m pytest

# Run with verbose output
python -m pytest -v
```

To run frontend production build validation:
```bash
npm run build
```

---

## 9. Security Protections

- **Zero Remote HTTP Requests:** PhishGuard never accesses or pings submitted URLs, preventing SSRF attacks and remote payload execution.
- **SSRF Blocklist:** Automatically rejects loopback addresses (`127.0.0.1`, `localhost`), RFC 1918 private IP ranges (`10.0.0.0/8`, `172.16.0.0/12`, `192.168.0.0/16`), and dangerous schemes (`file://`, `javascript:`, `data:`).
- **Length & DoS Protection:** URLs exceeding 2,048 characters or containing non-printable control characters are rejected immediately.
- **SQL Injection Defense:** All historical scan records and case updates use parameterized SQLAlchemy ORM queries.

---

## 10. Documentation Index

For complete academic reports, diagrams, viva defense materials, and developer guides, refer to [docs/README.md](docs/README.md):

- 📋 [Architecture & System Design](docs/system-architecture.md)
- 🔬 [Methodology & Engineering Process](docs/methodology.md)
- 🤖 [Machine Learning & Model Evaluation](docs/machine-learning.md)
- 📡 [API Specification & Reference](docs/api-reference.md)
- 🎓 [Viva Defense Preparation (40 Q&A)](docs/viva-preparation.md)
- 📄 [Formal Academic Reports](docs/reports/)

---

## 11. License & Academic Citation

Developed as an academic capstone project for the B.Tech Artificial Intelligence & Machine Learning program. Released under the [MIT License](LICENSE).
