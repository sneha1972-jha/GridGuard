
import pandas as pd
import matplotlib.pyplot as plt
import seaborn as sns

# Load dataset
data = pd.read_csv("sensor_data.csv")

# Set visualization style
sns.set_theme(style="whitegrid")

# Temperature distribution
plt.figure(figsize=(8, 5))
sns.histplot(
    data=data,
    x="temperature",
    hue="condition",
    bins=30,
    kde=True
)
plt.title("Temperature Distribution")
plt.xlabel("Temperature (°C)")
plt.ylabel("Frequency")
plt.tight_layout()
plt.show()

# Vibration vs Temperature
plt.figure(figsize=(8, 5))
sns.scatterplot(
    data=data,
    x="temperature",
    y="vibration",
    hue="condition"
)
plt.title("Temperature vs Vibration")
plt.tight_layout()
plt.show()

# Correlation heatmap for numeric sensors
plt.figure(figsize=(7, 5))
sns.heatmap(
    data[["temperature", "vibration", "pressure"]].corr(),
    annot=True,
    cmap="coolwarm"
)
plt.title("Sensor Correlation Heatmap")
plt.tight_layout()
plt.show()
