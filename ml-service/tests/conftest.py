"""Shared pytest fixtures for the GridGuard ML service.

app.py loads "isolation_forest_model.pkl" with a relative path, so the
working directory must be the ml-service folder before it is imported. The
model file is only read, never written.
"""
import os
import sys

import joblib
import pandas as pd
import pytest
from fastapi.testclient import TestClient

ML_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FEATURES = ["temperature", "vibration", "pressure"]

os.chdir(ML_DIR)
if ML_DIR not in sys.path:
    sys.path.insert(0, ML_DIR)

import app as ml_app  # noqa: E402  (must follow the chdir above)


@pytest.fixture(scope="session")
def client():
    """In-process client: no network, no running uvicorn needed."""
    return TestClient(ml_app.app)


@pytest.fixture(scope="session")
def lenient_client():
    """Returns HTTP 500 responses instead of re-raising server exceptions."""
    return TestClient(ml_app.app, raise_server_exceptions=False)


@pytest.fixture(scope="session")
def model():
    """A separate copy of the deployed model, used as the expected-value oracle."""
    return joblib.load(os.path.join(ML_DIR, "isolation_forest_model.pkl"))


def model_expectation(model, temperature, vibration, pressure):
    """What /predict should return, computed straight from the model."""
    frame = pd.DataFrame([{"temperature": temperature, "vibration": vibration,
                           "pressure": pressure}], columns=FEATURES)
    label = "ANOMALY" if model.predict(frame)[0] == -1 else "NORMAL"
    score = round(float(model.decision_function(frame)[0]), 4)
    return label, score
