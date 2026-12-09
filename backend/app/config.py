"""
PhishGuard Application Configuration
"""

import os

# Base directory
BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PROJECT_DIR = os.path.dirname(BASE_DIR)


def _load_env_file(env_path: str) -> None:
    """Load key=value pairs from a .env file into os.environ without external deps."""
    if not os.path.isfile(env_path):
        return
    try:
        with open(env_path, "r", encoding="utf-8") as f:
            for raw_line in f:
                line = raw_line.strip()
                if not line or line.startswith("#") or "=" not in line:
                    continue
                key, val = line.split("=", 1)
                key = key.strip()
                val = val.strip().strip('"').strip("'")
                if key and key not in os.environ:
                    os.environ[key] = val
    except Exception:
        pass


# Load .env from project root (phishguard/.env) or backend/.env
_load_env_file(os.path.join(PROJECT_DIR, ".env"))
_load_env_file(os.path.join(BASE_DIR, ".env"))

# Environment mode
ENVIRONMENT = os.getenv("ENVIRONMENT", "development")

# Database configuration
DATABASE_DIR = os.path.join(PROJECT_DIR, 'database')
os.makedirs(DATABASE_DIR, exist_ok=True)
DEFAULT_DB_PATH = os.path.join(DATABASE_DIR, 'phishguard.db')
_raw_db_url = os.getenv("DATABASE_URL", "").strip()
if _raw_db_url.startswith("sqlite:///./"):
    _rel_db = _raw_db_url[len("sqlite:///./"):]
    DATABASE_URL = f"sqlite:///{os.path.join(PROJECT_DIR, _rel_db)}"
else:
    DATABASE_URL = _raw_db_url or f"sqlite:///{DEFAULT_DB_PATH}"

# ML Models directory (check root models/ first, then ml/models/)
DEFAULT_MODELS_DIR = os.path.join(PROJECT_DIR, 'models')
if not os.path.exists(DEFAULT_MODELS_DIR):
    DEFAULT_MODELS_DIR = os.path.join(PROJECT_DIR, 'ml', 'models')
_raw_models_dir = os.getenv("ML_MODELS_DIR", "").strip()
if _raw_models_dir and not os.path.isabs(_raw_models_dir):
    ML_MODELS_DIR = os.path.normpath(os.path.join(PROJECT_DIR, _raw_models_dir))
else:
    ML_MODELS_DIR = _raw_models_dir or DEFAULT_MODELS_DIR

# CORS Origins (React dev server)
DEFAULT_CORS = [
    "http://localhost:5173",
    "http://localhost:5174",
    "http://localhost:3000",
    "http://127.0.0.1:5173",
    "http://127.0.0.1:5174",
    "http://127.0.0.1:3000",
    "*",
]
env_cors = os.getenv("CORS_ORIGINS")
CORS_ORIGINS = [origin.strip() for origin in env_cors.split(",")] if env_cors else DEFAULT_CORS

# ─── Phase 2 Verified Models ─────────────────────────────────────────────
# Only the four models that passed Phase 2 verification.
# Each entry: display_key -> (filename, use_scaled_features)
# "xgboost.joblib" is intentionally excluded — it is a GradientBoostingClassifier
# that was mislabeled during an earlier training run; gradient_boosting.joblib
# is the clean, Phase-2-verified artifact.
VERIFIED_MODEL_FILES = {
    "logistic_regression": ("logistic_regression.joblib", True),
    "decision_tree":       ("decision_tree.joblib",        False),
    "random_forest":       ("random_forest.joblib",        False),
    "gradient_boosting":   ("gradient_boosting.joblib",    False),
}

# Ensemble weights for the four verified models
MODEL_WEIGHTS = {
    "random_forest":      0.35,
    "gradient_boosting":  0.30,
    "logistic_regression": 0.20,
    "decision_tree":      0.15,
}

# Risk score 5-tier boundary levels (Phase 5)
# 0-20 LOW, 21-40 GUARDED, 41-60 MEDIUM, 61-80 HIGH, 81-100 CRITICAL
RISK_BOUNDARIES = {
    "LOW":      (0, 20),
    "GUARDED":  (21, 40),
    "MEDIUM":   (41, 60),
    "HIGH":     (61, 80),
    "CRITICAL": (81, 100),
}

def get_risk_level(score: int) -> str:
    """Return 5-tier risk level string for a given score (clamped 0-100)."""
    clamped = max(0, min(100, int(score)))
    if clamped <= 20:
        return "LOW"
    elif clamped <= 40:
        return "GUARDED"
    elif clamped <= 60:
        return "MEDIUM"
    elif clamped <= 80:
        return "HIGH"
    else:
        return "CRITICAL"

RISK_THRESHOLDS = {
    "safe":       30,
    "suspicious": 70,
}

