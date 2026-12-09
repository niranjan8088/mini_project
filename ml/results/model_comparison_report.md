# PhishGuard Nexus — Real-World ML Model Evaluation Report

**Generated:** 2026-10-30T02:08:20.416019+00:00  
**Dataset:** Kaggle Malicious URLs Benchmark (25,000 URLs) (25,000 total samples)  
**Partitioning:** 80/20 Group-Aware Split by Registrable Domain (Zero Domain Leakage)  
**Cross-Validation:** 5-Fold Stratified Grouped CV on Training Set  
**Best Model:** `RANDOM_FOREST` (F1-Score: 0.8369)

## Model Performance Benchmark (Held-Out Test Set: 4,914 samples)

| Model | Accuracy | Precision | Recall | F1-Score | AUC-ROC | Brier Score | 5-Fold CV F1 (±std) | FPR | FNR |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **Logistic Regression** | 75.86% | 76.61% | 75.69% | **0.7615** | 0.8475 | 0.1592 | 0.7626 (±0.0092) | 23.95% | 24.31% |
| **Decision Tree** | 79.67% | 80.68% | 78.97% | **0.7981** | 0.8576 | 0.1523 | 0.7813 (±0.0109) | 19.60% | 21.03% |
| **Random Forest** | 82.78% | 80.82% | 86.77% | **0.8369** | 0.9098 | 0.1242 | 0.8302 (±0.0160) | 21.34% | 13.23% |
| **Gradient Boosting** | 82.84% | 81.38% | 85.97% | **0.8361** | 0.9109 | 0.1207 | 0.8387 (±0.0117) | 20.39% | 14.03% |

## Confusion Matrices (Held-Out Test Set)

### Logistic Regression
- **True Negatives (TN):** 1,835
- **False Positives (FP):** 578
- **False Negatives (FN):** 608
- **True Positives (TP):** 1,893
- **False Positive Rate:** 23.95%
- **False Negative Rate:** 24.31%

### Decision Tree
- **True Negatives (TN):** 1,940
- **False Positives (FP):** 473
- **False Negatives (FN):** 526
- **True Positives (TP):** 1,975
- **False Positive Rate:** 19.60%
- **False Negative Rate:** 21.03%

### Random Forest
- **True Negatives (TN):** 1,898
- **False Positives (FP):** 515
- **False Negatives (FN):** 331
- **True Positives (TP):** 2,170
- **False Positive Rate:** 21.34%
- **False Negative Rate:** 13.23%

### Gradient Boosting
- **True Negatives (TN):** 1,921
- **False Positives (FP):** 492
- **False Negatives (FN):** 351
- **True Positives (TP):** 2,150
- **False Positive Rate:** 20.39%
- **False Negative Rate:** 14.03%

