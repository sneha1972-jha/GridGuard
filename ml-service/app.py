
from pathlib import Path
from typing import Literal

import joblib
import pandas as pd
from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from pydantic import BaseModel, ConfigDict

# Create FastAPI application
app = FastAPI(
    title="GridGuard AI Service",
    description="AI-powered industrial sensor anomaly detection",
    version="1.0.0"
)

# Load trained ML model from this file's folder, whatever the working directory.
MODEL_PATH = Path(__file__).resolve().parent / "isolation_forest_model.pkl"
model = joblib.load(MODEL_PATH)


# Input data format. Strict mode: JSON numbers only (integers are accepted),
# so booleans and numeric strings are rejected; NaN and Infinity are rejected too.
class SensorData(BaseModel):
    model_config = ConfigDict(strict=True, allow_inf_nan=False)

    temperature: float
    vibration: float
    pressure: float


# Output data format (unchanged contract).
class PredictionResponse(BaseModel):
    temperature: float
    vibration: float
    pressure: float
    prediction: Literal["NORMAL", "ANOMALY"]
    anomaly_score: float


# Validation errors keep FastAPI's "detail" list (loc, msg, type) and add the
# same "status" and "message" keys the Spring backend uses. The rejected input
# is not echoed back: it may be NaN/Infinity, which JSON cannot represent.
@app.exception_handler(RequestValidationError)
async def validation_error_handler(request: Request, exc: RequestValidationError):
    return JSONResponse(
        status_code=422,
        content={
            "status": 422,
            "message": "Invalid sensor data",
            "detail": [
                {"loc": list(error["loc"]), "msg": error["msg"], "type": error["type"]}
                for error in exc.errors()
            ],
        },
    )


# Home endpoint
@app.get("/")
def home():
    return {
        "message": "GridGuard AI Service is running!"
    }


# Prediction endpoint
@app.post("/predict", response_model=PredictionResponse)
def predict(data: SensorData):

    # Prepare sensor readings
    input_data = pd.DataFrame([{
        "temperature": data.temperature,
        "vibration": data.vibration,
        "pressure": data.pressure
    }])

    # Predict anomaly
    prediction = model.predict(input_data)[0]

    # Calculate anomaly score
    anomaly_score = model.decision_function(input_data)[0]

    # Convert prediction
    status = "ANOMALY" if prediction == -1 else "NORMAL"

    return {
        "temperature": data.temperature,
        "vibration": data.vibration,
        "pressure": data.pressure,
        "prediction": status,
        "anomaly_score": round(float(anomaly_score), 4)
    }
