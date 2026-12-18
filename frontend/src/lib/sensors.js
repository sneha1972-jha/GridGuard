export const TEMPERATURE_LIMIT = 70;
export const VIBRATION_LIMIT = 3;

export function isOverTemperature(sensor) {
  return sensor.temperature > TEMPERATURE_LIMIT;
}

export function isOverVibration(sensor) {
  return sensor.vibration > VIBRATION_LIMIT;
}

export function isOverThreshold(sensor) {
  return isOverTemperature(sensor) || isOverVibration(sensor);
}

export function aiStatusOf(sensor) {
  return sensor.aiPrediction ?? "NOT_ANALYSED";
}

export function formatScore(score) {
  return score != null ? score.toFixed(4) : "N/A";
}

export function latestSensorByAsset(sensors) {
  const latest = new Map();
  for (const sensor of sensors) {
    const assetId = sensor.asset?.id;
    if (assetId == null) continue;
    const current = latest.get(assetId);
    if (!current || sensor.id > current.id) latest.set(assetId, sensor);
  }
  return latest;
}

export function formatDateTime(value) {
  return value ? new Date(value).toLocaleString() : "N/A";
}
