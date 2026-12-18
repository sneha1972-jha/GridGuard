
import pandas as pd

# Load the generated dataset
data = pd.read_csv("sensor_data.csv")

print("1. Dataset Shape:")
print(data.shape)

print("\n2. Statistical Summary:")
print(data.describe())

print("\n3. Condition Counts:")
print(data["condition"].value_counts())

print("\n4. Average readings by condition:")
print(
    data.groupby("condition")[
        ["temperature", "vibration", "pressure"]
    ].mean()
)

print("\n5. Missing Values:")
print(data.isnull().sum())
