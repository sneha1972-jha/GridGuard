
import numpy as np
import pandas as pd

# Make results reproducible
np.random.seed(42)

# Generate normal industrial sensor readings
normal_data = pd.DataFrame({
    "temperature": np.random.normal(55, 5, 900),
    "vibration": np.random.normal(2.0, 0.4, 900),
    "pressure": np.random.normal(100, 5, 900),
    "condition": "NORMAL"
})

# Generate abnormal industrial sensor readings
anomaly_data = pd.DataFrame({
    "temperature": np.random.normal(85, 8, 100),
    "vibration": np.random.normal(4.5, 0.8, 100),
    "pressure": np.random.normal(120, 8, 100),
    "condition": "ANOMALY"
})

# Combine both datasets
data = pd.concat(
    [normal_data, anomaly_data],
    ignore_index=True
)

# Shuffle records
data = data.sample(frac=1, random_state=42).reset_index(drop=True)

# Save dataset
data.to_csv("sensor_data.csv", index=False)

print("Dataset generated successfully!")
print("\nFirst 5 records:")
print(data.head())

print("\nDataset information:")
print(data.info())

print("\nCondition distribution:")
print(data["condition"].value_counts())