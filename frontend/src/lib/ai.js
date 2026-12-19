// Example inputs taken from the class means in ml-service/generate_dataset.py,
// the synthetic data the Isolation Forest was trained on. They are starting
// points for a manual prediction, not model output.
export const TRAINING_PRESETS = [
  {
    id: "normal",
    label: "Typical normal",
    values: { temperature: "55", vibration: "2", pressure: "100" },
  },
  {
    id: "anomaly",
    label: "Typical anomaly",
    values: { temperature: "85", vibration: "4.5", pressure: "120" },
  },
];

// The ML service returns IsolationForest.decision_function(): negative values
// are classified as ANOMALY, zero or positive as NORMAL. It is not a
// probability or a confidence value.
export const SCORE_EXPLANATION =
  "Isolation Forest decision score. Below 0 is classified as an anomaly; further below 0 is more unusual. It is not a probability or confidence.";

export function hasAllReadings(sensor) {
  return sensor.temperature != null && sensor.vibration != null && sensor.pressure != null;
}

// Most anomalous first; readings without a stored score go last.
export function compareByScore(a, b) {
  if (a.anomalyScore == null && b.anomalyScore == null) return 0;
  if (a.anomalyScore == null) return 1;
  if (b.anomalyScore == null) return -1;
  return a.anomalyScore - b.anomalyScore;
}
