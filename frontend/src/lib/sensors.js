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

// Assets that have at least one stored reading, with their latest reading.
// Readings are ordered by id because older rows have no recordedAt.
export function assetsWithReadings(latestByAsset) {
  return [...latestByAsset.values()]
    .map((sensor) => ({ id: sensor.asset.id, name: sensor.asset.name, latest: sensor }))
    .sort((a, b) => a.name.localeCompare(b.name));
}

// The asset whose reading arrived most recently.
export function mostRecentAssetId(sensors) {
  let newest = null;
  for (const sensor of sensors) {
    if (sensor.asset?.id == null) continue;
    if (!newest || sensor.id > newest.id) newest = sensor;
  }
  return newest?.asset.id ?? null;
}

function formatTime(date) {
  return date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" });
}

// One chart point per stored reading. Readings stored before recordedAt
// existed are labelled by id; no time is invented for them.
export function toHistoryPoint(sensor) {
  const recordedAt = sensor.recordedAt ? new Date(sensor.recordedAt) : null;
  return {
    id: sensor.id,
    label: recordedAt ? formatTime(recordedAt) : `#${sensor.id}`,
    when: recordedAt ? recordedAt.toLocaleString() : "time not recorded",
    temperature: sensor.temperature,
    vibration: sensor.vibration,
    pressure: sensor.pressure,
  };
}

export function historyTooltipLabel(_label, payload) {
  const point = payload?.[0]?.payload;
  return point ? `Reading #${point.id} · ${point.when}` : "";
}

export function formatDateTime(value) {
  return value ? new Date(value).toLocaleString() : "N/A";
}
