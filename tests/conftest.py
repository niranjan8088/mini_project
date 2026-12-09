"""
PhishGuard Nexus — Pytest Root Configuration & Test Fixtures
"""

import os
import sys
import pytest

# Ensure phishguard root is always in sys.path
TESTS_DIR = os.path.dirname(os.path.abspath(__file__))
PROJECT_ROOT = os.path.dirname(TESTS_DIR)

if PROJECT_ROOT not in sys.path:
    sys.path.insert(0, PROJECT_ROOT)

backend_dir = os.path.join(PROJECT_ROOT, "backend")
if backend_dir not in sys.path:
    sys.path.insert(0, backend_dir)


@pytest.fixture(scope="session")
def project_root():
    """Return the absolute path to the project root directory."""
    return PROJECT_ROOT


@pytest.fixture(scope="session")
def models_dir():
    """Return the models directory path."""
    return os.path.join(PROJECT_ROOT, "models")

