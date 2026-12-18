
import pandas as pd
import joblib

from sklearn.model_selection import train_test_split
from sklearn.ensemble import IsolationForest
from sklearn.metrics import (
    confusion_matrix,
    classification_report,
    accuracy_score
)

# 1. Load dataset
data = pd.read_csv("sensor_data.csv")

# 2. Select input features and actual labels
X = data[["temperature", "vibration", "pressure"]]
y = data["condition"]

# 3. Split data into training and testing sets
X_train, X_test, y_train, y_test = train_test_split(
    X,
    y,
    test_size=0.20,
    random_state=42,
    stratify=y
)

# 4. Create and train a fresh Isolation Forest model
model = IsolationForest(
    n_estimators=100,
    contamination=0.10,
    random_state=42
)

model.fit(X_train)

# 5. Predict unseen test data
predictions = model.predict(X_test)

predicted_labels = [
    "ANOMALY" if prediction == -1 else "NORMAL"
    for prediction in predictions
]

# 6. Evaluate model
print("\nTest Dataset Size:", len(X_test))

print("\nConfusion Matrix:")
print(confusion_matrix(
    y_test,
    predicted_labels,
    labels=["NORMAL", "ANOMALY"]
))

print("\nClassification Report:")
print(classification_report(
    y_test,
    predicted_labels,
    labels=["NORMAL", "ANOMALY"]
))

print("\nAccuracy:", accuracy_score(y_test, predicted_labels))

# 7. Save the evaluation model
joblib.dump(model, "isolation_forest_model.pkl")

# 8. Save test predictions
results = X_test.copy()
results["actual_condition"] = y_test
results["predicted_condition"] = predicted_labels

results.to_csv("test_predictions.csv", index=False)

print("\nEvaluation completed successfully!")
print("Model saved successfully!")
print("Test predictions saved as test_predictions.csv")
