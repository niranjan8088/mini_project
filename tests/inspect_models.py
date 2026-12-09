import joblib
import os

PROJECT_ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
models_dir = os.path.join(PROJECT_ROOT, "models")
names = ['random_forest', 'logistic_regression', 'decision_tree', 'gradient_boosting', 'best_model']

for name in names:
    path = os.path.join(models_dir, f"{name}.joblib")
    if os.path.exists(path):
        m = joblib.load(path)
        print(f"{name}: {type(m).__name__}")
    else:
        print(f"{name}: NOT FOUND")
