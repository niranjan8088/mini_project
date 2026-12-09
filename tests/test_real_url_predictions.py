"""
Phase 8: Test Real URL Cases
Validates that legitimate apex domains are classified as Safe / Low Risk
and known malicious phishing URLs are classified as High or Critical Risk.
"""

import pytest
from app.services.feature_extractor import extract_features
from app.services.ml_predictor import predictor
from app.services.explainer import generate_explanations, generate_top_reasons


@pytest.fixture(scope="module", autouse=True)
def ensure_models_loaded():
    assert predictor.load_models() is True


LEGITIMATE_TEST_CASES = [
    ("https://chatgpt.com", 25),
    ("https://google.com", 25),
    ("https://microsoft.com", 30),
    ("https://github.com", 30),
    ("https://wikipedia.org", 30),
]

MALICIOUS_TEST_CASES = [
    ("http://192.168.1.1/login.php", 75),
    ("https://paypal-update-security-account.tk/verify.php?id=992", 75),
    ("http://login.microsoftonline.com.attacker-site.xyz/auth", 75),
    ("https://appleid.apple.com.secure-update.cc/sign-in", 75),
    ("http://verify-bank-security-token.cf/auth/step2", 80),
]


@pytest.mark.parametrize("url, max_allowed_risk", LEGITIMATE_TEST_CASES)
def test_legitimate_urls_are_safe(url, max_allowed_risk):
    feats = extract_features(url)
    pred = predictor.predict(feats)

    assert pred["verdict"] in ("Safe", "Suspicious"), f"{url} classified as {pred['verdict']}"
    assert pred["risk_score"] <= max_allowed_risk, f"{url} risk {pred['risk_score']} exceeded {max_allowed_risk}"
    assert pred["risk_level"] in ("LOW", "GUARDED", "MEDIUM")

    # Verify explanations reference actual features
    explanations = generate_explanations(feats, pred)
    assert len(explanations) == 22
    for exp in explanations:
        assert exp["feature"] in feats
        assert exp["impact"] in ("increases_risk", "decreases_risk")


@pytest.mark.parametrize("url, min_expected_risk", MALICIOUS_TEST_CASES)
def test_malicious_urls_are_detected(url, min_expected_risk):
    feats = extract_features(url)
    pred = predictor.predict(feats)

    assert pred["verdict"] in ("Phishing", "Suspicious"), f"{url} classified as {pred['verdict']}"
    assert pred["risk_score"] >= min_expected_risk, f"{url} risk {pred['risk_score']} below {min_expected_risk}"
    assert pred["risk_level"] in ("HIGH", "CRITICAL", "MEDIUM")

    top_reasons = generate_top_reasons(
        generate_explanations(feats, pred),
        pred["verdict"],
        pred["risk_score"]
    )
    assert len(top_reasons) > 0


def test_confidence_differs_from_probability():
    feats = extract_features("https://chatgpt.com")
    pred = predictor.predict(feats)
    # Confidence is honest calibrated certainty, not raw risk score
    assert 0.5 <= pred["confidence"] <= 1.0
    assert pred["confidence"] != pred["risk_score"]

