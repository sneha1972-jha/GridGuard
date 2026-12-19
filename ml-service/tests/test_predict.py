"""Characterisation tests for the FastAPI /predict endpoint in app.py.

Expected labels and scores are never hand-written guesses. They come from
either the deployed model itself (conftest.model_expectation) or values
observed from this exact model file during Phase 3 testing, which also match
the predictions stored in the backend (sensor #14 NORMAL 0.1959, sensor #15
ANOMALY -0.0016).
"""
import math
import os

import pandas as pd
import pytest

from conftest import FEATURES, ML_DIR, model_expectation

RESPONSE_KEYS = {"temperature", "vibration", "pressure", "prediction", "anomaly_score"}
NORMAL_INPUT = {"temperature": 55.0, "vibration": 2.0, "pressure": 100.0}
ANOMALY_INPUT = {"temperature": 85.0, "vibration": 4.5, "pressure": 120.0}


def test_home_reports_running(client):
    response = client.get("/")
    assert response.status_code == 200
    assert response.json() == {"message": "GridGuard AI Service is running!"}


# 1. Normal input ---------------------------------------------------------

def test_normal_input_is_classified_normal(client, model):
    response = client.post("/predict", json=NORMAL_INPUT)

    assert response.status_code == 200
    body = response.json()
    assert body["prediction"] == "NORMAL"
    assert body["anomaly_score"] == pytest.approx(0.1959, abs=1e-4)
    assert (body["prediction"], body["anomaly_score"]) == model_expectation(model, **NORMAL_INPUT)


# 2. Anomalous input ------------------------------------------------------

def test_anomalous_input_is_classified_anomaly(client, model):
    response = client.post("/predict", json=ANOMALY_INPUT)

    assert response.status_code == 200
    body = response.json()
    assert body["prediction"] == "ANOMALY"
    assert body["anomaly_score"] == pytest.approx(-0.0016, abs=1e-4)
    assert body["anomaly_score"] < 0
    assert (body["prediction"], body["anomaly_score"]) == model_expectation(model, **ANOMALY_INPUT)


def test_typical_anomaly_scores_close_to_the_threshold(client):
    """Documents a model weakness found in the audit: the synthetic anomaly
    class mean is only just below the 0 decision threshold."""
    score = client.post("/predict", json=ANOMALY_INPUT).json()["anomaly_score"]
    assert -0.01 < score < 0


def test_extreme_reading_score_is_bounded(client, model):
    """Isolation Forest scores saturate: 1,000,000 degrees is flagged, but its
    score is not proportionally extreme."""
    reading = {"temperature": 1_000_000.0, "vibration": 2.0, "pressure": 100.0}
    body = client.post("/predict", json=reading).json()
    assert body["prediction"] == "ANOMALY"
    assert (body["prediction"], body["anomaly_score"]) == model_expectation(model, **reading)
    assert body["anomaly_score"] > -0.5


# 3. Missing or invalid input ---------------------------------------------

@pytest.mark.parametrize("missing", FEATURES)
def test_missing_field_returns_422(client, missing):
    body = {key: value for key, value in NORMAL_INPUT.items() if key != missing}
    response = client.post("/predict", json=body)

    assert response.status_code == 422
    errors = response.json()["detail"]
    assert any(error["loc"] == ["body", missing] and error["type"] == "missing"
               for error in errors)


@pytest.mark.parametrize("bad_value", ["abc", None, [1, 2], {"value": 1}])
def test_non_numeric_value_returns_422(client, bad_value):
    response = client.post("/predict", json={**NORMAL_INPUT, "temperature": bad_value})

    assert response.status_code == 422
    assert response.json()["detail"][0]["loc"] == ["body", "temperature"]


def test_empty_object_returns_422_for_every_field(client):
    response = client.post("/predict", json={})

    assert response.status_code == 422
    missing = {tuple(error["loc"]) for error in response.json()["detail"]}
    assert missing == {("body", feature) for feature in FEATURES}


def test_non_object_body_returns_422(client):
    assert client.post("/predict", json=[55, 2, 100]).status_code == 422


def test_malformed_json_returns_422(client):
    response = client.post("/predict", content="{not json",
                           headers={"Content-Type": "application/json"})
    assert response.status_code == 422


def test_numeric_string_is_coerced_by_pydantic(client):
    """Current behaviour (pydantic lax mode): "55" is accepted as 55.0."""
    response = client.post("/predict", json={**NORMAL_INPUT, "temperature": "55"})

    assert response.status_code == 200
    assert response.json()["temperature"] == 55.0


def test_boolean_is_coerced_to_number(client):
    """Current behaviour: true is accepted as 1.0 instead of being rejected."""
    response = client.post("/predict", json={**NORMAL_INPUT, "temperature": True})

    assert response.status_code == 200
    assert response.json()["temperature"] == 1.0


def test_extra_fields_are_ignored(client):
    response = client.post("/predict", json={**NORMAL_INPUT, "humidity": 40})

    assert response.status_code == 200
    assert set(response.json()) == RESPONSE_KEYS


@pytest.mark.parametrize("token", ["NaN", "Infinity", "-Infinity"])
def test_non_finite_numbers_crash_with_500(lenient_client, token):
    """Known defect: Python's JSON parser accepts NaN/Infinity, pydantic allows
    them, and scikit-learn then raises ValueError, which surfaces as HTTP 500."""
    payload = f'{{"temperature": {token}, "vibration": 2.0, "pressure": 100.0}}'
    response = lenient_client.post("/predict", content=payload,
                                   headers={"Content-Type": "application/json"})
    assert response.status_code == 500


# 4. Response structure and prediction values ------------------------------

def test_response_has_exact_contract(client):
    body = client.post("/predict", json=NORMAL_INPUT).json()

    assert set(body) == RESPONSE_KEYS
    assert isinstance(body["prediction"], str)
    assert isinstance(body["anomaly_score"], float)
    for feature in FEATURES:
        assert isinstance(body[feature], float)


def test_inputs_are_echoed_back(client):
    reading = {"temperature": 61.25, "vibration": 2.75, "pressure": 104.5}
    body = client.post("/predict", json=reading).json()

    assert {key: body[key] for key in FEATURES} == reading


def test_integers_are_returned_as_floats(client):
    body = client.post("/predict", json={"temperature": 55, "vibration": 2, "pressure": 100}).json()

    assert body["temperature"] == 55.0 and isinstance(body["temperature"], float)


def test_score_is_rounded_to_four_decimals(client):
    body = client.post("/predict", json={"temperature": 61.25, "vibration": 2.75,
                                         "pressure": 104.5}).json()
    score = body["anomaly_score"]
    assert math.isclose(score, round(score, 4))


def _held_out_rows(limit=40):
    frame = pd.read_csv(os.path.join(ML_DIR, "test_predictions.csv"))
    return frame[FEATURES].head(limit).to_dict("records")


@pytest.mark.parametrize("reading", _held_out_rows(), ids=lambda r: f"t{r['temperature']:.1f}")
def test_endpoint_matches_model_on_held_out_rows(client, model, reading):
    """/predict returns exactly what the deployed model computes for real rows
    from test_predictions.csv, and the label agrees with the score's sign."""
    body = client.post("/predict", json=reading).json()

    assert (body["prediction"], body["anomaly_score"]) == model_expectation(model, **reading)
    if body["anomaly_score"] != 0:
        assert (body["prediction"] == "ANOMALY") == (body["anomaly_score"] < 0)


def test_only_two_labels_are_produced(client):
    labels = {client.post("/predict", json=reading).json()["prediction"]
              for reading in _held_out_rows(200)}
    assert labels <= {"NORMAL", "ANOMALY"}
    assert labels == {"NORMAL", "ANOMALY"}
