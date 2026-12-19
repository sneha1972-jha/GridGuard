import { useCallback, useEffect, useState } from "react";

import {
  getAssets,
  getSensors,
  getAssetHealth,
  predictSensorData,
  createAsset,
  updateAsset,
  deleteAsset,
  getAlerts,
  updateAlertStatus,
  getMaintenance,
  createMaintenance,
  updateMaintenanceStatus,
  deleteMaintenance,
} from "../services/api";

export const POLL_INTERVAL_MS = 5000;

const EMPTY_ASSET = {
  name: "",
  type: "TRANSFORMER",
  location: "",
  status: "ACTIVE",
};

const EMPTY_MAINTENANCE = { description: "", scheduledDate: "", assetId: "" };

export function useDashboardData() {
  const [assets, setAssets] = useState([]);
  const [sensors, setSensors] = useState([]);
  const [alerts, setAlerts] = useState([]);
  const [maintenance, setMaintenance] = useState([]);
  const [assetHealth, setAssetHealth] = useState([]);
  const [healthError, setHealthError] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [lastUpdated, setLastUpdated] = useState(null);
  const [formMessage, setFormMessage] = useState("");
  const [saving, setSaving] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [resolvingId, setResolvingId] = useState(null);
  const [maintenanceSaving, setMaintenanceSaving] = useState(false);
  const [maintenanceMessage, setMaintenanceMessage] = useState("");
  const [maintenanceActionId, setMaintenanceActionId] = useState(null);

  const [aiInput, setAiInput] = useState({
    temperature: "55",
    vibration: "2",
    pressure: "100",
  });
  const [aiResult, setAiResult] = useState(null);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState("");
  const [newMaintenance, setNewMaintenance] = useState(EMPTY_MAINTENANCE);
  const [newAsset, setNewAsset] = useState(EMPTY_ASSET);
  const [editAsset, setEditAsset] = useState(EMPTY_ASSET);

  const loadDashboard = useCallback(async () => {
    try {
      const [assetData, sensorData, alertData, maintenanceData] =
        await Promise.all([
          getAssets(),
          getSensors(),
          getAlerts(),
          getMaintenance(),
        ]);

      setAssets(assetData);
      setSensors(sensorData);
      setAlerts(alertData);
      setMaintenance(maintenanceData);
      setError("");

      // Health is fetched after the core data so a health failure never hides
      // assets, readings or alerts; the last loaded assessment is kept.
      try {
        setAssetHealth(await getAssetHealth());
        setHealthError("");
      } catch (healthErr) {
        setHealthError(healthErr.message);
      }
      setLastUpdated(new Date());
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const initialLoad = setTimeout(loadDashboard, 0);
    const interval = setInterval(loadDashboard, POLL_INTERVAL_MS);
    return () => {
      clearTimeout(initialLoad);
      clearInterval(interval);
    };
  }, [loadDashboard]);

  async function handleAddAsset(event) {
    event.preventDefault();
    setSaving(true);
    setFormMessage("");

    try {
      await createAsset(newAsset);
      setFormMessage("Asset registered successfully!");
      setNewAsset(EMPTY_ASSET);
      await loadDashboard();
    } catch (err) {
      setFormMessage(err.message);
    } finally {
      setSaving(false);
    }
  }

  function startEditing(asset) {
    setEditingId(asset.id);
    setEditAsset({
      name: asset.name,
      type: asset.type,
      location: asset.location,
      status: asset.status,
    });
    setFormMessage("");
  }

  function cancelEditing() {
    setEditingId(null);
  }

  async function handleUpdateAsset(event) {
    event.preventDefault();
    setSaving(true);
    setFormMessage("");

    try {
      await updateAsset(editingId, editAsset);
      setFormMessage("Asset updated successfully!");
      setEditingId(null);
      await loadDashboard();
    } catch (err) {
      setFormMessage(err.message);
    } finally {
      setSaving(false);
    }
  }

  async function handleDeleteAsset(id) {
    const confirmed = window.confirm(
      "Are you sure you want to delete this asset?"
    );
    if (!confirmed) return;

    try {
      await deleteAsset(id);
      setFormMessage("Asset deleted successfully!");
      await loadDashboard();
    } catch (err) {
      setFormMessage(err.message);
    }
  }

  async function handleAddMaintenance(event) {
    event.preventDefault();
    setMaintenanceSaving(true);
    setMaintenanceMessage("");

    try {
      await createMaintenance({
        description: newMaintenance.description,
        scheduledDate: newMaintenance.scheduledDate,
        asset: { id: Number(newMaintenance.assetId) },
      });
      setMaintenanceMessage("Maintenance schedule created successfully!");
      setNewMaintenance(EMPTY_MAINTENANCE);
      await loadDashboard();
    } catch (err) {
      setMaintenanceMessage(err.message);
    } finally {
      setMaintenanceSaving(false);
    }
  }

  async function handleMaintenanceStatusChange(id, status) {
    setMaintenanceActionId(id);
    setMaintenanceMessage("");

    try {
      await updateMaintenanceStatus(id, status);
      setMaintenanceMessage("Maintenance status updated successfully!");
      await loadDashboard();
    } catch (err) {
      setMaintenanceMessage(err.message);
    } finally {
      setMaintenanceActionId(null);
    }
  }

  async function handleDeleteMaintenance(id) {
    const confirmed = window.confirm(
      "Are you sure you want to delete this maintenance record?"
    );
    if (!confirmed) return;

    setMaintenanceActionId(id);
    setMaintenanceMessage("");

    try {
      await deleteMaintenance(id);
      setMaintenanceMessage("Maintenance record deleted successfully!");
      await loadDashboard();
    } catch (err) {
      setMaintenanceMessage(err.message);
    } finally {
      setMaintenanceActionId(null);
    }
  }

  async function handleResolveAlert(id) {
    setResolvingId(id);

    try {
      await updateAlertStatus(id, "RESOLVED");
      await loadDashboard();
    } catch (err) {
      setError(err.message);
    } finally {
      setResolvingId(null);
    }
  }

  async function handleAiPrediction(event) {
    event.preventDefault();
    setAiLoading(true);
    setAiError("");
    setAiResult(null);

    try {
      const result = await predictSensorData({
        temperature: Number(aiInput.temperature),
        vibration: Number(aiInput.vibration),
        pressure: Number(aiInput.pressure),
      });
      setAiResult(result);
    } catch (err) {
      setAiError(err.message || "Failed to get AI prediction");
    } finally {
      setAiLoading(false);
    }
  }

  const activeAlerts = alerts.filter((alert) => alert.status === "ACTIVE");

  const warningCount = sensors.filter(
    (sensor) => sensor.temperature > 70 || sensor.vibration > 3
  ).length;

  return {
    assets,
    sensors,
    alerts,
    maintenance,
    assetHealth,
    healthError,
    loading,
    error,
    lastUpdated,
    activeAlerts,
    warningCount,
    loadDashboard,

    newAsset,
    setNewAsset,
    editAsset,
    setEditAsset,
    editingId,
    saving,
    formMessage,
    handleAddAsset,
    startEditing,
    cancelEditing,
    handleUpdateAsset,
    handleDeleteAsset,

    resolvingId,
    handleResolveAlert,

    newMaintenance,
    setNewMaintenance,
    maintenanceSaving,
    maintenanceMessage,
    maintenanceActionId,
    handleAddMaintenance,
    handleMaintenanceStatusChange,
    handleDeleteMaintenance,

    aiInput,
    setAiInput,
    aiResult,
    aiLoading,
    aiError,
    handleAiPrediction,
  };
}
