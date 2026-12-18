
from fastapi import FastAPI
from pydantic import BaseModel
import pandas as pd
import joblib

# Create FastAPI application
app = FastAPI(
    title="GridGuard AI Service",
    description="AI-powered industrial sensor anomaly detection",
    version="1.0.0"
)

# Load trained ML model
model = joblib.load("isolation_forest_model.pkl")


# Input data format
class SensorData(BaseModel):
    temperature: float
    vibration: float
    pressure: float


# Home endpoint
@app.get("/")
def home():
    return {
        "message": "GridGuard AI Service is running!"
    }


# Prediction endpoint
@app.post("/predict")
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
