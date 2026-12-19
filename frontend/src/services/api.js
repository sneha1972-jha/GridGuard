
export const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || "http://localhost:8080/api";

export async function getAssets() {
  const response = await fetch(`${API_BASE_URL}/assets`);
  if (!response.ok) throw new Error("Failed to fetch assets");
  return response.json();
}

export async function getSensors() {
  const response = await fetch(`${API_BASE_URL}/sensors`);
  if (!response.ok) throw new Error("Failed to fetch sensors");
  return response.json();
}

// Stored readings of one asset, oldest first (backend caps limit at 500).
export async function getSensorHistory(assetId, limit = 50) {
  const params = new URLSearchParams({ assetId: String(assetId), limit: String(limit) });
  const response = await fetch(`${API_BASE_URL}/sensors/history?${params}`);
  if (!response.ok) throw new Error("Failed to fetch sensor history");
  return response.json();
}

// Rule-based health assessment of every asset, computed by the backend.
export async function getAssetHealth() {
  const response = await fetch(`${API_BASE_URL}/assets/health`);
  if (!response.ok) throw new Error("Failed to fetch asset health");
  return response.json();
}

export async function createAsset(asset) {
  const response = await fetch(`${API_BASE_URL}/assets`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(asset),
  });
  if (!response.ok) throw new Error("Failed to create asset");
  return response.json();
}

export async function updateAsset(id, asset) {
  const response = await fetch(`${API_BASE_URL}/assets/${id}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(asset),
  });
  if (!response.ok) throw new Error("Failed to update asset");
  return response.json();
}

export async function deleteAsset(id) {
  const response = await fetch(`${API_BASE_URL}/assets/${id}`, {
    method: "DELETE",
  });
  if (!response.ok) throw new Error("Failed to delete asset");
}

export async function getAlerts() {
  const response = await fetch(`${API_BASE_URL}/alerts`);
  if (!response.ok) throw new Error("Failed to fetch alerts");
  return response.json();
}

export async function updateAlertStatus(id, status) {
  const response = await fetch(
    `${API_BASE_URL}/alerts/${id}/status?status=${encodeURIComponent(status)}`,
    { method: "PUT" }
  );
  if (!response.ok) throw new Error("Failed to update alert");
  return response.json();
}

// Maintenance API
export async function getMaintenance() {
  const response = await fetch(`${API_BASE_URL}/maintenance`);
  if (!response.ok) throw new Error("Failed to fetch maintenance records");
  return response.json();
}

export async function createMaintenance(maintenance) {
  const response = await fetch(`${API_BASE_URL}/maintenance`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(maintenance),
  });
  if (!response.ok) throw new Error("Failed to create maintenance record");
  return response.json();
}

export async function updateMaintenanceStatus(id, status) {
  const response = await fetch(
    `${API_BASE_URL}/maintenance/${id}/status?status=${encodeURIComponent(status)}`,
    { method: "PUT" }
  );
  if (!response.ok) throw new Error("Failed to update maintenance status");
  return response.json();
}

export async function deleteMaintenance(id) {
  const response = await fetch(`${API_BASE_URL}/maintenance/${id}`, {
    method: "DELETE",
  });
  if (!response.ok) throw new Error("Failed to delete maintenance record");
}


// AI Prediction API
export async function predictSensorData(sensorData) {
  const response = await fetch(`${API_BASE_URL}/ai/predict`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(sensorData),
  });

  if (!response.ok) {
    throw new Error("Failed to get AI prediction");
  }

  return response.json();
}

