import pandas as pd
from sklearn.ensemble import IsolationForest
from sklearn.metrics import classification_report, confusion_matrix
import joblib

# 1. Load dataset
data = pd.read_csv("sensor_data.csv")

# 2. Select sensor features
X = data[["temperature", "vibration", "pressure"]]

# 3. Train Isolation Forest
model = IsolationForest(
    n_estimators=100,
    contamination=0.10,
    random_state=42
)

model.fit(X)

# 4. Predict anomalies
predictions = model.predict(X)

# Isolation Forest: -1 = Anomaly, 1 = Normal
data["predicted_condition"] = [
    "ANOMALY" if prediction == -1 else "NORMAL"
    for prediction in predictions
]

# 5. Evaluate predictions against synthetic labels
print("\nConfusion Matrix:")
print(confusion_matrix(
    data["condition"],
    data["predicted_condition"],
    labels=["NORMAL", "ANOMALY"]
))

print("\nClassification Report:")
print(classification_report(
    data["condition"],
    data["predicted_condition"],
    labels=["NORMAL", "ANOMALY"]
))

# 6. Save trained model
joblib.dump(model, "isolation_forest_model.pkl")

# 7. Save prediction results
data.to_csv("prediction_results.csv", index=False)

print("\nModel trained successfully!")
print("Model saved as isolation_forest_model.pkl")
print("Predictions saved as prediction_results.csv")