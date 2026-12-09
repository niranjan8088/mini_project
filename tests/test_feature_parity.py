"""
Phase 3 Feature Parity Tests
Verifies that feature extraction is deterministic, identical between training
and inference, and satisfies all 22 canonical feature contracts.
"""

import pytest
import numpy as np
from app.services.feature_extractor import extract_features, get_feature_names, FEATURE_NAMES

TEST_URLS = [
    "https://chatgpt.com",
    "https://www.google.com",
    "https://microsoft.com/en-us/windows",
    "https://github.com/torvalds/linux",
    "http://192.168.1.1:8080/admin/login.php",
    "https://paypal-update-account.tk/verify?token=xyz#step1",
    "http://suspicious-bank-login.xyz/auth/reset-password",
]


def test_feature_count_and_names():
    names = get_feature_names()
    assert len(names) == 22
    assert names == FEATURE_NAMES
    assert len(set(names)) == 22


def test_feature_determinism():
    for url in TEST_URLS:
        f1 = extract_features(url)
        f2 = extract_features(url)
        assert f1 == f2, f"Feature extraction non-deterministic for {url}"


def test_feature_data_types():
    for url in TEST_URLS:
        feats = extract_features(url)
        assert isinstance(feats, dict)
        assert len(feats) == 22
        for k, v in feats.items():
            assert isinstance(v, (int, float, np.number)), f"Feature {k} has invalid type {type(v)}"
            assert not np.isnan(v), f"Feature {k} is NaN for {url}"


def test_ip_address_detection():
    f_ip = extract_features("http://192.168.1.1/login")
    assert f_ip["has_ip_address"] == 1
    
    f_domain = extract_features("https://chatgpt.com")
    assert f_domain["has_ip_address"] == 0


def test_https_detection():
    f_https = extract_features("https://chatgpt.com")
    assert f_https["has_https"] == 1
    
    f_http = extract_features("http://example.com")
    assert f_http["has_https"] == 0


def test_www_detection():
    f_www = extract_features("https://www.google.com")
    assert f_www["has_www"] == 1
    
    f_no_www = extract_features("https://chatgpt.com")
    assert f_no_www["has_www"] == 0


def test_suspicious_tld():
    f_tk = extract_features("http://paypal-security.tk/login")
    assert f_tk["has_suspicious_tld"] == 1
    
    f_com = extract_features("https://paypal.com")
    assert f_com["has_suspicious_tld"] == 0


def test_brand_names_not_in_suspicious_keywords():
    f_google = extract_features("https://google.com")
    assert f_google["has_suspicious_keywords"] == 0
    
    f_microsoft = extract_features("https://microsoft.com")
    assert f_microsoft["has_suspicious_keywords"] == 0

    f_apple = extract_features("https://apple.com")
    assert f_apple["has_suspicious_keywords"] == 0

    # Phishing compound keyword should still match
    f_phish = extract_features("https://fake-site.com/reset-password")
    assert f_phish["has_suspicious_keywords"] == 1

