"""
PhishGuard AI Website Explainer & Human-Friendly XAI Test Suite
Validates identity detection, SSRF protection, exact tree attributions,
3-tier explanation depth, and contextual chat API endpoints.
"""

import pytest
import numpy as np
from fastapi.testclient import TestClient

from app.main import app
from app.services.identity_service import analyze_website_identity
from app.services.page_inspector import inspect_page_safely, inspect_url_only, is_ip_allowed
from app.services.feature_extractor import extract_features, FEATURE_NAMES
from app.services.ml_predictor import predictor
from app.services.xai_explainer import (
    generate_full_explainer_dossier,
    compute_exact_rf_contributions,
)
from app.services.explainer_chat_service import explainer_chat


@pytest.fixture(scope="module", autouse=True)
def ensure_models_loaded():
    assert predictor.load_models() is True


# ─── 1. Website Identity Tests ────────────────────────────────────

def test_website_identity_verified_domain():
    id_info = analyze_website_identity("https://chatgpt.com")
    assert id_info["website_name"] == "ChatGPT"
    assert id_info["organization"] == "OpenAI"
    assert id_info["verification_status"] == "VERIFIED"
    assert id_info["is_verified_brand"] is True
    assert id_info["is_https"] is True
    assert id_info["impersonation"]["detected"] is False


def test_website_identity_impersonation_detection():
    # Domain incorporating brand name
    id_info = analyze_website_identity("http://paypal-security-update.tk/verify")
    assert id_info["impersonation"]["detected"] is True
    assert id_info["impersonation"]["target"] == "PayPal"
    assert id_info["verification_status"] == "UNKNOWN"

    # Subdomain spoofing
    id_sub = analyze_website_identity("http://login.microsoft.com.attacker.xyz/auth")
    assert id_sub["impersonation"]["detected"] is True
    assert id_sub["impersonation"]["target"] == "Microsoft"


def test_website_identity_academic_and_gov():
    id_gov = analyze_website_identity("https://whitehouse.gov")
    assert id_gov["verification_status"] == "INFERRED"
    assert "Government" in id_gov["category"]

    id_edu = analyze_website_identity("https://cs.stanford.edu/admissions")
    assert id_edu["verification_status"] == "INFERRED"
    assert "Academic" in id_edu["category"]


# ─── 2. SSRF Firewall & Page Inspector Tests ──────────────────────

def test_ssrf_ip_filtering_rules():
    # Forbidden ranges
    assert is_ip_allowed("127.0.0.1") is False
    assert is_ip_allowed("192.168.1.1") is False
    assert is_ip_allowed("10.0.0.5") is False
    assert is_ip_allowed("172.16.0.1") is False
    assert is_ip_allowed("169.254.169.254") is False  # Cloud metadata
    assert is_ip_allowed("::1") is False

    # Allowed public ranges
    assert is_ip_allowed("8.8.8.8") is True
    assert is_ip_allowed("1.1.1.1") is True


def test_page_inspector_blocks_ssrf_targets():
    # Localhost
    res_local = inspect_page_safely("http://127.0.0.1:8000/docs")
    assert res_local["status"] == "BLOCKED_SSRF"
    assert res_local["content_inspected"] is False

    # Private network
    res_priv = inspect_page_safely("http://192.168.1.1/login.php")
    assert res_priv["status"] == "BLOCKED_SSRF"

    # Cloud metadata endpoint
    res_meta = inspect_page_safely("http://169.254.169.254/latest/meta-data/")
    assert res_meta["status"] == "BLOCKED_SSRF"


def test_page_inspector_url_only():
    res = inspect_url_only("https://example.com/login?token=abc#step2")
    assert res["inspection_mode"] == "URL_ONLY"
    assert res["content_inspected"] is False
    assert res["url_details"]["hostname"] == "example.com"
    assert res["url_details"]["query_string"] == "token=abc"
    assert res["url_details"]["fragment"] == "step2"


# ─── 3. Exact Local XAI Tree Attributions ─────────────────────────

def test_exact_rf_tree_contributions_axiom():
    rf = predictor.models.get("random_forest")
    assert rf is not None

    url = "https://chatgpt.com"
    feats = extract_features(url)
    vec = [feats[name] for name in FEATURE_NAMES]

    base_val, contribs = compute_exact_rf_contributions(rf, vec)
    rf_prob = float(rf.predict_proba([vec])[0][1])

    # Mathematical efficiency axiom: base_val + sum(contribs) == rf_prob
    reconstructed_prob = base_val + sum(contribs)
    assert abs(reconstructed_prob - rf_prob) < 1e-6, "Tree path contribution fails efficiency axiom!"

    # Base value must reflect dataset prior expectation (~0.49 - 0.51)
    assert 0.45 <= base_val <= 0.55


# ─── 4. 3-Tier Explanations & WHAT/WHY/HOW Tests ─────────────────

def test_3_tier_explanations_and_what_why_how():
    url = "https://chatgpt.com"
    feats = extract_features(url)
    pred = predictor.predict(feats)
    dossier = generate_full_explainer_dossier(url, feats, pred)

    # Check 3-Tier Explanations
    findings = dossier["feature_findings"]
    assert len(findings) == 22
    for f in findings:
        assert "simple_explanation" in f and len(f["simple_explanation"]) > 5
        assert "normal_explanation" in f and len(f["normal_explanation"]) > 5
        assert "technical_explanation" in f and len(f["technical_explanation"]) > 5
        assert f["direction"] in ("INCREASES_RISK", "DECREASES_RISK", "NEUTRAL")

    # Check WHAT, WHY, HOW, WHAT NEXT
    wwh = dossier["what_why_how"]
    assert "what" in wwh and len(wwh["what"]["summary"]) > 0
    assert "why" in wwh and len(wwh["why"]["summary"]) > 0
    assert "how" in wwh and len(wwh["how"]["analogy"]) > 0
    assert "what_next" in wwh and len(wwh["what_next"]["actions"]) > 0

    # Evidence Explorer items separation
    evidence = dossier["evidence_explorer"]
    assert len(evidence) >= 8
    evidence_types = {e["evidence_type"] for e in evidence}
    assert "OBSERVED_FACT" in evidence_types
    assert "MODEL_INFERENCE" in evidence_types


# ─── 5. Contextual Explainer Chat Tests ────────────────────────────

def test_contextual_chat_grounded_answers():
    url = "https://chatgpt.com"
    feats = extract_features(url)
    pred = predictor.predict(feats)
    dossier = generate_full_explainer_dossier(url, feats, pred)

    # Question 1: What is this website?
    ans1 = explainer_chat.answer_question(dossier, "What is this website?")
    assert "ChatGPT" in ans1["answer"]
    assert ans1["source"] in ("LOCAL_ENGINE", "GEMINI_AI")

    # Question 2: Password safety
    ans2 = explainer_chat.answer_question(dossier, "What should I do if I entered my password?")
    assert "password" in ans2["answer"].lower()
    assert "official" in ans2["answer"].lower() or "reset" in ans2["answer"].lower()

    # Question 3: Simple english explanation
    ans3 = explainer_chat.answer_question(dossier, "Explain this result in simple English.")
    assert len(ans3["answer"]) > 20


# ─── 6. FastApi Endpoints Integration Tests ───────────────────────

def test_api_explainer_endpoints():
    client = TestClient(app)

    # 1. Analyze endpoint
    resp = client.post("/api/explainer/analyze", json={"url": "https://chatgpt.com"})
    assert resp.status_code == 200
    data = resp.json()
    assert data["url"] == "https://chatgpt.com"
    assert "identity" in data
    assert "what_why_how" in data
    assert "evidence_explorer" in data

    # 2. Inspect endpoint with SSRF target
    resp_ssrf = client.post("/api/explainer/inspect", json={"url": "http://127.0.0.1:8000/api/status"})
    assert resp_ssrf.status_code == 200
    ssrf_data = resp_ssrf.json()
    assert ssrf_data["status"] == "BLOCKED_SSRF"

    # 3. Direct inspection on URL-only target
    resp_url = client.post("/api/scan", json={"url": "https://google.com"})
    assert resp_url.status_code == 200
    scan_id = resp_url.json()["id"]

    # Retrieve explainer by ID
    resp_id = client.get(f"/api/explainer/{scan_id}")
    assert resp_id.status_code == 200
    id_data = resp_id.json()
    assert id_data["identity"]["website_name"] == "Google"

    # Chat endpoint on scan ID
    resp_chat = client.post(
        f"/api/explainer/{scan_id}/chat",
        json={"message": "What is this website and why did you classify it this way?"}
    )
    assert resp_chat.status_code == 200
    chat_data = resp_chat.json()
    assert len(chat_data["answer"]) > 20

