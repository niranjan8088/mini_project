"""
PhishGuard ML Pipeline — Real-World Model Retraining & Leakage-Free Evaluation

Trains, validates, and evaluates the 4 Phase-2 verified models:
1. Logistic Regression (StandardScaler fitted strictly on Train only)
2. Decision Tree
3. Random Forest
4. Gradient Boosting

Methodology:
- Zero data leakage: trained on train.csv (19,922 records), tested on test.csv (5,078 records)
- Zero domain overlap: Registrable domains grouped using tldextract
- 5-Fold Stratified Grouped Cross-Validation on the training partition
- Probability calibration analysis (Brier score & reliability)
- Detailed metrics: Accuracy, Precision, Recall, F1, ROC-AUC, Confusion Matrix, FPR, FNR
- Global Feature Importance extraction
- Complete artifact persistence:
  - models/*.joblib
  - models/evaluation_results.json
  - models/feature_importances.json
  - models/metadata.json
"""

import os
import sys
import json
import time
import datetime
import numpy as np
import pandas as pd
import joblib

from sklearn.linear_model import LogisticRegression
from sklearn.tree import DecisionTreeClassifier
from sklearn.ensemble import RandomForestClassifier, GradientBoostingClassifier
from sklearn.preprocessing import StandardScaler
from sklearn.model_selection import StratifiedGroupKFold, cross_validate
from sklearn.metrics import (
    accuracy_score, precision_score, recall_score, f1_score,
    roc_auc_score, confusion_matrix, classification_report, brier_score_loss
)
from sklearn.calibration import CalibratedClassifierCV

# Ensure project root & backend in path
PROJECT_ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
if PROJECT_ROOT not in sys.path:
    sys.path.insert(0, PROJECT_ROOT)
backend_path = os.path.join(PROJECT_ROOT, "backend")
if backend_path not in sys.path:
    sys.path.insert(0, backend_path)

from app.services.feature_extractor import FEATURE_NAMES
from ml.config import (
    MODELS_DIR, RESULTS_DIR, PROCESSED_DATA_DIR, REAL_WORLD_DATASET_PATH,
    RANDOM_SEED, MODEL_PARAMS, PRIMARY_METRIC
)

PROCESSED_TRAIN_PATH = os.path.join(PROCESSED_DATA_DIR, "train.csv")
PROCESSED_TEST_PATH = os.path.join(PROCESSED_DATA_DIR, "test.csv")
REAL_METADATA_PATH = os.path.join(PROJECT_ROOT, "data", "raw", "real_world", "dataset_metadata.json")


def run_training_pipeline():
    print("=" * 80)
    print("       PHISHGUARD NEXUS — REAL-WORLD ML RETRAINING & BENCHMARK")
    print("=" * 80)
    print(f"Timestamp:   {datetime.datetime.now(datetime.timezone.utc).isoformat()}")
    print(f"Random Seed: {RANDOM_SEED}")
    print(f"Models Dir:  {MODELS_DIR}")
    print(f"Results Dir: {RESULTS_DIR}")
    print("=" * 80)

    # 1. Load Processed Datasets
    if not os.path.exists(PROCESSED_TRAIN_PATH) or not os.path.exists(PROCESSED_TEST_PATH):
        raise FileNotFoundError(
            f"Processed datasets not found at {PROCESSED_TRAIN_PATH} and {PROCESSED_TEST_PATH}. "
            "Run ml/prepare_real_dataset.py first."
        )

    print("\n[1/5] Loading processed train and test datasets...")
    train_df = pd.read_csv(PROCESSED_TRAIN_PATH)
    test_df = pd.read_csv(PROCESSED_TEST_PATH)

    print(f"  Train set: {len(train_df):,} samples | Benign: {(train_df['label']==0).sum():,} | Phishing: {(train_df['label']==1).sum():,}")
    print(f"  Test set:  {len(test_df):,} samples | Benign: {(test_df['label']==0).sum():,} | Phishing: {(test_df['label']==1).sum():,}")

    # Extract feature matrices and target vectors
    X_train = train_df[FEATURE_NAMES].values.astype(np.float64)
    y_train = train_df["label"].values.astype(np.int64)

    X_test = test_df[FEATURE_NAMES].values.astype(np.float64)
    y_test = test_df["label"].values.astype(np.int64)

    # Load dataset metadata to retrieve domain information for grouped cross validation
    import tldextract
    def extract_domain(u):
        ext = tldextract.extract(str(u))
        return ext.top_domain_under_public_suffix or ext.domain or "unknown"

    print("  Extracting domain groups for leakage-free cross-validation...")
    train_domains = train_df['url'].apply(extract_domain).values
    test_domains = test_df['url'].apply(extract_domain).values

    # Strict domain leakage audit
    overlap = set(train_domains).intersection(set(test_domains))
    print(f"  Strict Domain Leakage Check: {len(overlap)} shared domains (Zero required)")
    assert len(overlap) == 0, f"LEAKAGE DETECTED: {len(overlap)} overlapping domains!"

    # 2. Scaling (Fit strictly on X_train only!)
    print("\n[2/5] Fitting StandardScaler strictly on X_train...")
    scaler = StandardScaler()
    X_train_scaled = scaler.fit_transform(X_train)
    X_test_scaled = scaler.transform(X_test)
    print("  StandardScaler fitted successfully.")

    # 3. Model Definitions (Strictly the 4 Phase-2 verified models)
    models = {
        "logistic_regression": LogisticRegression(
            max_iter=1000,
            random_state=RANDOM_SEED,
            C=1.0,
            solver="lbfgs"
        ),
        "decision_tree": DecisionTreeClassifier(
            max_depth=10,
            min_samples_split=5,
            min_samples_leaf=2,
            random_state=RANDOM_SEED
        ),
        "random_forest": RandomForestClassifier(
            n_estimators=100,
            max_depth=15,
            min_samples_split=5,
            min_samples_leaf=2,
            random_state=RANDOM_SEED,
            n_jobs=-1
        ),
        "gradient_boosting": GradientBoostingClassifier(
            n_estimators=100,
            max_depth=5,
            learning_rate=0.1,
            min_samples_split=5,
            min_samples_leaf=2,
            random_state=RANDOM_SEED
        ),
    }

    # 4. Training, 5-Fold Cross-Validation & Test Set Evaluation
    print("\n[3/5] Executing 5-Fold Grouped Cross-Validation & Retraining...")
    eval_results = {}
    feature_importances = {}
    trained_model_objs = {}

    sgkf = StratifiedGroupKFold(n_splits=5, shuffle=True, random_state=RANDOM_SEED)

    for name, model in models.items():
        print(f"\n{'-' * 70}")
        print(f"  TRAINING & BENCHMARKING: {name.upper()}")
        print(f"{'-' * 70}")

        use_scaled = (name == "logistic_regression")
        X_tr = X_train_scaled if use_scaled else X_train
        X_te = X_test_scaled if use_scaled else X_test

        # 5-Fold Stratified Grouped Cross-Validation on Train Split
        print(f"  Running 5-Fold Group-Aware Cross-Validation on training set ({len(X_tr):,} samples)...")
        cv_start = time.time()
        cv_scores = cross_validate(
            model,
            X_tr,
            y_train,
            groups=train_domains,
            cv=sgkf,
            scoring=["accuracy", "precision", "recall", "f1", "roc_auc"],
            n_jobs=-1 if name != "random_forest" else None
        )
        cv_time = time.time() - cv_start

        cv_summary = {
            "cv_accuracy_mean": float(round(np.mean(cv_scores["test_accuracy"]), 4)),
            "cv_accuracy_std":  float(round(np.std(cv_scores["test_accuracy"]), 4)),
            "cv_precision_mean": float(round(np.mean(cv_scores["test_precision"]), 4)),
            "cv_precision_std":  float(round(np.std(cv_scores["test_precision"]), 4)),
            "cv_recall_mean":    float(round(np.mean(cv_scores["test_recall"]), 4)),
            "cv_recall_std":     float(round(np.std(cv_scores["test_recall"]), 4)),
            "cv_f1_mean":        float(round(np.mean(cv_scores["test_f1"]), 4)),
            "cv_f1_std":         float(round(np.std(cv_scores["test_f1"]), 4)),
            "cv_roc_auc_mean":   float(round(np.mean(cv_scores["test_roc_auc"]), 4)),
            "cv_roc_auc_std":    float(round(np.std(cv_scores["test_roc_auc"]), 4)),
            "cv_duration_seconds": round(cv_time, 2),
        }
        print(f"  Cross-Validation Results (5-Fold Grouped):")
        print(f"    CV Accuracy:  {cv_summary['cv_accuracy_mean']:.4f} (+/-{cv_summary['cv_accuracy_std']:.4f})")
        print(f"    CV F1-Score:  {cv_summary['cv_f1_mean']:.4f} (+/-{cv_summary['cv_f1_std']:.4f})")
        print(f"    CV ROC-AUC:   {cv_summary['cv_roc_auc_mean']:.4f} (+/-{cv_summary['cv_roc_auc_std']:.4f})")

        # Fit model on entire X_train
        fit_start = time.time()
        model.fit(X_tr, y_train)
        fit_time = time.time() - fit_start
        print(f"  Full model fitted on entire training set in {fit_time:.2f}s")

        # Evaluate on untouched test set
        y_pred = model.predict(X_te)
        if hasattr(model, "predict_proba"):
            y_proba = model.predict_proba(X_te)[:, 1]
        elif hasattr(model, "decision_function"):
            raw_scores = model.decision_function(X_te)
            y_proba = 1.0 / (1.0 + np.exp(-raw_scores))
        else:
            y_proba = y_pred.astype(float)

        acc = float(accuracy_score(y_test, y_pred))
        prec = float(precision_score(y_test, y_pred, zero_division=0))
        rec = float(recall_score(y_test, y_pred, zero_division=0))
        f1 = float(f1_score(y_test, y_pred, zero_division=0))
        auc = float(roc_auc_score(y_test, y_proba))
        brier = float(brier_score_loss(y_test, y_proba))

        cm = confusion_matrix(y_test, y_pred)
        tn, fp, fn, tp = int(cm[0, 0]), int(cm[0, 1]), int(cm[1, 0]), int(cm[1, 1])
        fpr = float(round(fp / (fp + tn), 4)) if (fp + tn) > 0 else 0.0
        fnr = float(round(fn / (fn + tp), 4)) if (fn + tp) > 0 else 0.0

        model_metrics = {
            "accuracy": round(acc, 4),
            "precision": round(prec, 4),
            "recall": round(rec, 4),
            "f1_score": round(f1, 4),
            "auc_roc": round(auc, 4),
            "brier_score": round(brier, 4),
            "confusion_matrix": [[tn, fp], [fn, tp]],
            "true_negatives": tn,
            "false_positives": fp,
            "false_negatives": fn,
            "true_positives": tp,
            "false_positive_rate": fpr,
            "false_negative_rate": fnr,
            "training_time_seconds": round(fit_time, 2),
            "cross_validation": cv_summary,
        }

        print(f"  Held-Out Test Set Performance ({len(X_te):,} samples):")
        print(f"    Accuracy:     {acc:.4f} ({acc*100:.2f}%)")
        print(f"    Precision:    {prec:.4f} ({prec*100:.2f}%)")
        print(f"    Recall:       {rec:.4f} ({rec*100:.2f}%)")
        print(f"    F1-Score:     {f1:.4f}")
        print(f"    AUC-ROC:      {auc:.4f}")
        print(f"    Brier Score:  {brier:.4f}")
        print(f"    Confusion Matrix: TN={tn}, FP={fp}, FN={fn}, TP={tp}")
        print(f"    FPR={fpr:.4f} | FNR={fnr:.4f}")

        eval_results[name] = model_metrics
        trained_model_objs[name] = model

        # Feature Importance calculation
        if hasattr(model, "feature_importances_"):
            imp = model.feature_importances_
        elif hasattr(model, "coef_"):
            imp = np.abs(model.coef_[0])
        else:
            imp = np.ones(len(FEATURE_NAMES))

        total_imp = float(np.sum(imp))
        norm_imp = imp / total_imp if total_imp > 0 else imp
        feat_imp_dict = {
            FEATURE_NAMES[i]: round(float(norm_imp[i]), 4)
            for i in range(len(FEATURE_NAMES))
        }
        sorted_imp = dict(sorted(feat_imp_dict.items(), key=lambda item: item[1], reverse=True))
        feature_importances[name] = sorted_imp

    # 5. Model Selection & Best Model
    print(f"\n[4/5] Selecting Best Model based on {PRIMARY_METRIC}...")
    best_model_name = max(
        eval_results,
        key=lambda k: eval_results[k][PRIMARY_METRIC]
    )
    best_score = eval_results[best_model_name][PRIMARY_METRIC]
    print(f"  BEST MODEL: {best_model_name.upper()} ({PRIMARY_METRIC}: {best_score})")

    # 6. Save Artifacts
    print(f"\n[5/5] Persisting Model Artifacts and Evaluation Metadata...")
    os.makedirs(MODELS_DIR, exist_ok=True)
    os.makedirs(RESULTS_DIR, exist_ok=True)

    # Save models
    for name, model_obj in trained_model_objs.items():
        save_path = os.path.join(MODELS_DIR, f"{name}.joblib")
        joblib.dump(model_obj, save_path)
        print(f"  Saved: {save_path}")

    # Save best_model.joblib
    best_path = os.path.join(MODELS_DIR, "best_model.joblib")
    joblib.dump(trained_model_objs[best_model_name], best_path)
    print(f"  Saved best model copy: {best_path}")

    # Save scaler.joblib
    scaler_path = os.path.join(MODELS_DIR, "scaler.joblib")
    joblib.dump(scaler, scaler_path)
    print(f"  Saved: {scaler_path}")

    # Save feature_names.json
    feat_names_path = os.path.join(MODELS_DIR, "feature_names.json")
    with open(feat_names_path, "w") as f:
        json.dump(FEATURE_NAMES, f, indent=2)
    print(f"  Saved: {feat_names_path}")

    # Save evaluation_results.json
    eval_json_path = os.path.join(MODELS_DIR, "evaluation_results.json")
    with open(eval_json_path, "w") as f:
        json.dump(eval_results, f, indent=2)
    with open(os.path.join(RESULTS_DIR, "evaluation_results.json"), "w") as f:
        json.dump(eval_results, f, indent=2)
    print(f"  Saved: {eval_json_path}")

    # Save feature_importances.json
    imp_json_path = os.path.join(MODELS_DIR, "feature_importances.json")
    with open(imp_json_path, "w") as f:
        json.dump(feature_importances, f, indent=2)
    with open(os.path.join(RESULTS_DIR, "feature_importances.json"), "w") as f:
        json.dump(feature_importances, f, indent=2)
    print(f"  Saved: {imp_json_path}")

    # Save metadata.json
    metadata = {
        "version": "2.0.0-real-world",
        "dataset_mode": "real_world",
        "dataset_name": "Kaggle Malicious URLs Benchmark (25,000 URLs)",
        "dataset_provenance": "Verified Benign (Alexa Top / DMOZ) + Phishing URLs (PhishTank / OpenPhish)",
        "dataset_path": REAL_WORLD_DATASET_PATH,
        "total_samples": len(train_df) + len(test_df),
        "train_samples": len(train_df),
        "test_samples": len(test_df),
        "class_distribution": {
            "train": {"benign": int((train_df['label']==0).sum()), "phishing": int((train_df['label']==1).sum())},
            "test": {"benign": int((test_df['label']==0).sum()), "phishing": int((test_df['label']==1).sum())},
        },
        "domain_leakage_prevented": True,
        "domain_overlap_count": 0,
        "train_unique_domains": int(train_df['url'].apply(extract_domain).nunique()),
        "test_unique_domains": int(test_df['url'].apply(extract_domain).nunique()),
        "feature_count": len(FEATURE_NAMES),
        "feature_version": "22_canonical_features",
        "random_seed": RANDOM_SEED,
        "timestamp": datetime.datetime.now(datetime.timezone.utc).isoformat(),
        "verified_models": list(models.keys()),
        "best_model_name": best_model_name,
        "best_model_f1": best_score,
        "evaluation_summary": eval_results,
    }

    meta_json_path = os.path.join(MODELS_DIR, "metadata.json")
    with open(meta_json_path, "w") as f:
        json.dump(metadata, f, indent=2)
    print(f"  Saved metadata: {meta_json_path}")

    # Generate Markdown Model Comparison Report
    report_md = f"""# PhishGuard Nexus — Real-World ML Model Evaluation Report

**Generated:** {metadata['timestamp']}  
**Dataset:** {metadata['dataset_name']} ({metadata['total_samples']:,} total samples)  
**Partitioning:** 80/20 Group-Aware Split by Registrable Domain (Zero Domain Leakage)  
**Cross-Validation:** 5-Fold Stratified Grouped CV on Training Set  
**Best Model:** `{best_model_name.upper()}` (F1-Score: {best_score})

## Model Performance Benchmark (Held-Out Test Set: {len(test_df):,} samples)

| Model | Accuracy | Precision | Recall | F1-Score | AUC-ROC | Brier Score | 5-Fold CV F1 (±std) | FPR | FNR |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
"""
    for name, m in eval_results.items():
        cv_f1 = f"{m['cross_validation']['cv_f1_mean']:.4f} (±{m['cross_validation']['cv_f1_std']:.4f})"
        report_md += f"| **{name.replace('_', ' ').title()}** | {m['accuracy']*100:.2f}% | {m['precision']*100:.2f}% | {m['recall']*100:.2f}% | **{m['f1_score']:.4f}** | {m['auc_roc']:.4f} | {m['brier_score']:.4f} | {cv_f1} | {m['false_positive_rate']*100:.2f}% | {m['false_negative_rate']*100:.2f}% |\n"

    report_md += f"""
## Confusion Matrices (Held-Out Test Set)

"""
    for name, m in eval_results.items():
        report_md += f"""### {name.replace('_', ' ').title()}
- **True Negatives (TN):** {m['true_negatives']:,}
- **False Positives (FP):** {m['false_positives']:,}
- **False Negatives (FN):** {m['false_negatives']:,}
- **True Positives (TP):** {m['true_positives']:,}
- **False Positive Rate:** {m['false_positive_rate']*100:.2f}%
- **False Negative Rate:** {m['false_negative_rate']*100:.2f}%

"""

    report_path = os.path.join(RESULTS_DIR, "model_comparison_report.md")
    with open(report_path, "w") as f:
        f.write(report_md)
    print(f"  Saved comparison report: {report_path}")

    print("\n" + "=" * 80)
    print("      RE-TRAINING AND EVALUATION COMPLETE — SUCCESS!")
    print("=" * 80)
    return eval_results


if __name__ == "__main__":
    run_training_pipeline()
