
import { useEffect, useState } from "react";
import {
  LayoutDashboard,
  Activity,
  Boxes,
  AlertTriangle,
  Settings,
  Thermometer,
  Gauge,
  Plus,
  Pencil,
  Trash2,
  X,
  CheckCircle,
  RefreshCw,
} from "lucide-react";

import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";

import {
  getAssets,
  getSensors,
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
} from "./services/api";

function App() {
  const [assets, setAssets] = useState([]);
  const [sensors, setSensors] = useState([]);
  const [alerts, setAlerts] = useState([]);
  const [maintenance, setMaintenance] = useState([]);
  const [sensorHistory, setSensorHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [formMessage, setFormMessage] = useState("");
  const [saving, setSaving] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [resolvingId, setResolvingId] = useState(null);
  const [maintenanceSaving, setMaintenanceSaving] = useState(false);
  const [maintenanceMessage, setMaintenanceMessage] = useState("");
  const [maintenanceActionId, setMaintenanceActionId] = useState(null);

  // AI prediction state
  const [aiInput, setAiInput] = useState({
    temperature: "55",
    vibration: "2",
    pressure: "100",
  });
  const [aiResult, setAiResult] = useState(null);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState("");
  const [newMaintenance, setNewMaintenance] = useState({
    description: "",
    scheduledDate: "",
    assetId: "",
  });

  const [newAsset, setNewAsset] = useState({
    name: "",
    type: "TRANSFORMER",
    location: "",
    status: "ACTIVE",
  });

  const [editAsset, setEditAsset] = useState({
    name: "",
    type: "TRANSFORMER",
    location: "",
    status: "ACTIVE",
  });


async function loadDashboard() {
  try {
    const [
      assetData,
      sensorData,
      alertData,
      maintenanceData,
    ] = await Promise.all([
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

    if (sensorData.length > 0) {
      const firstSensor = sensorData[0];

      setSensorHistory((previous) => [
        ...previous,
        {
          time: new Date().toLocaleTimeString(),
          temperature: firstSensor.temperature ?? 0,
          vibration: firstSensor.vibration ?? 0,
        },
      ].slice(-20));
    }
  } catch (err) {
    setError(err.message);
  } finally {
    setLoading(false);
  }
}


  useEffect(() => {
    loadDashboard();

    const interval = setInterval(loadDashboard, 5000);

    return () => clearInterval(interval);
  }, []);

  async function handleAddAsset(event) {
    event.preventDefault();
    setSaving(true);
    setFormMessage("");

    try {
      await createAsset(newAsset);

      setFormMessage("Asset registered successfully!");

      setNewAsset({
        name: "",
        type: "TRANSFORMER",
        location: "",
        status: "ACTIVE",
      });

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
      setNewMaintenance({ description: "", scheduledDate: "", assetId: "" });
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
    const confirmed = window.confirm("Are you sure you want to delete this maintenance record?");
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

  const activeAlerts = alerts.filter(
    (alert) => alert.status === "ACTIVE"
  );

  const warningCount = sensors.filter(
    (sensor) =>
      sensor.temperature > 70 || sensor.vibration > 3
  ).length;

  const inputClass =
    "w-full bg-white border border-slate-200 rounded-lg p-3 text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-cyan-500 focus:border-cyan-500";

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex">

      {/* Sidebar */}
      <aside className="w-64 shrink-0 bg-slate-950 text-white border-r border-slate-800 p-6 min-h-screen sticky top-0 h-screen">
        <h1 className="text-2xl font-bold text-cyan-400 mb-12">
          GridGuard <span className="text-white">2.0</span>
        </h1>

        <nav className="space-y-3">
          <div className="flex items-center gap-3 bg-slate-800 text-cyan-400 px-4 py-3 rounded-lg font-medium">
            <LayoutDashboard size={20} />
            Dashboard
          </div>

          <div className="flex items-center gap-3 text-slate-300 hover:bg-slate-800 hover:text-white px-4 py-3 rounded-lg cursor-pointer">
            <Boxes size={20} />
            Assets
          </div>

          <div className="flex items-center gap-3 text-slate-300 hover:bg-slate-800 hover:text-white px-4 py-3 rounded-lg cursor-pointer">
            <Activity size={20} />
            Sensors
          </div>

          <div className="flex items-center gap-3 text-slate-300 hover:bg-slate-800 hover:text-white px-4 py-3 rounded-lg cursor-pointer">
            <AlertTriangle size={20} />
            Alerts
            {activeAlerts.length > 0 && (
              <span className="bg-red-500 text-white text-xs px-2 py-1 rounded-full">
                {activeAlerts.length}
              </span>
            )}
          </div>

          <div className="flex items-center gap-3 text-slate-300 hover:bg-slate-800 hover:text-white px-4 py-3 rounded-lg cursor-pointer">
            <Settings size={20} />
            Settings
          </div>
        </nav>
      </aside>

      {/* Main Content */}
      <main className="flex-1 min-w-0 bg-slate-50 p-6 md:p-8">

        <h2 className="text-3xl font-bold text-slate-900">
          Industrial Dashboard
        </h2>

        <p className="text-slate-500 mt-2">
          Asset monitoring and predictive maintenance platform
        </p>

        {loading && (
          <p className="mt-8 text-cyan-400">
            Loading dashboard...
          </p>
        )}

        {error && (
          <p className="mt-8 text-red-400">
            Error: {error}
          </p>
        )}

        {!loading && !error && (
          <>

            {/* Summary Cards */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mt-8">

              <div className="bg-white border border-slate-200 p-6 rounded-xl">
                <Boxes className="text-cyan-400 mb-4" size={28} />
                <p className="text-slate-500">Total Assets</p>
                <h3 className="text-3xl font-bold mt-2">
                  {assets.length}
                </h3>
              </div>

              <div className="bg-white border border-slate-200 p-6 rounded-xl">
                <Thermometer className="text-orange-400 mb-4" size={28} />
                <p className="text-slate-500">Sensor Readings</p>
                <h3 className="text-3xl font-bold mt-2">
                  {sensors.length}
                </h3>
              </div>

              <div className="bg-white border border-slate-200 p-6 rounded-xl">
                <Gauge className="text-red-400 mb-4" size={28} />
                <p className="text-slate-500">Sensor Warnings</p>
                <h3 className="text-3xl font-bold mt-2">
                  {warningCount}
                </h3>
              </div>

              <div className="bg-white border border-slate-200 p-6 rounded-xl">
                <AlertTriangle className="text-red-400 mb-4" size={28} />
                <p className="text-slate-500">Active Alerts</p>
                <h3 className="text-3xl font-bold mt-2">
                  {activeAlerts.length}
                </h3>
              </div>

            </div>

            {/* AI Predictive Analysis */}
            <div className="mt-8 bg-slate-900 border border-cyan-200 rounded-xl p-6">
              <h3 className="text-xl font-semibold mb-2">AI Predictive Analysis</h3>
              <p className="text-sm text-slate-500 mb-6">
                Analyse sensor readings using GridGuard's Isolation Forest model.
              </p>

              <form onSubmit={handleAiPrediction} className="grid grid-cols-1 md:grid-cols-3 gap-5">
                <div>
                  <label className="block text-slate-500 mb-2">Temperature (°C)</label>
                  <input type="number" step="any" required className={inputClass}
                    value={aiInput.temperature}
                    onChange={(e) => setAiInput({ ...aiInput, temperature: e.target.value })}
                  />
                </div>
                <div>
                  <label className="block text-slate-500 mb-2">Vibration</label>
                  <input type="number" step="any" required className={inputClass}
                    value={aiInput.vibration}
                    onChange={(e) => setAiInput({ ...aiInput, vibration: e.target.value })}
                  />
                </div>
                <div>
                  <label className="block text-slate-500 mb-2">Pressure</label>
                  <input type="number" step="any" required className={inputClass}
                    value={aiInput.pressure}
                    onChange={(e) => setAiInput({ ...aiInput, pressure: e.target.value })}
                  />
                </div>
                <div className="md:col-span-3">
                  <button type="submit" disabled={aiLoading}
                    className="bg-cyan-500 hover:bg-cyan-600 text-slate-950 font-semibold px-6 py-3 rounded-lg disabled:opacity-50">
                    {aiLoading ? "Analysing..." : "Run AI Prediction"}
                  </button>
                </div>
              </form>

              {aiError && <p className="mt-5 text-red-400">{aiError}</p>}

              {aiResult && (
                <div className="mt-6 bg-slate-50 border border-slate-200 rounded-xl p-5">
                  <h4 className="font-semibold mb-4">AI Prediction Result</h4>
                  <p className="text-slate-500 text-sm">Predicted Condition</p>
                  <p className={`text-2xl font-bold mt-1 ${
                    aiResult.prediction === "ANOMALY" ? "text-red-400" : "text-green-400"
                  }`}>
                    {aiResult.prediction}
                  </p>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-5">
                    <div><p className="text-slate-500 text-sm">Temperature</p><p className="font-semibold">{aiResult.temperature} °C</p></div>
                    <div><p className="text-slate-500 text-sm">Vibration</p><p className="font-semibold">{aiResult.vibration}</p></div>
                    <div><p className="text-slate-500 text-sm">Pressure</p><p className="font-semibold">{aiResult.pressure}</p></div>
                    <div><p className="text-slate-500 text-sm">Anomaly Score</p><p className="font-semibold">{aiResult.anomaly_score}</p></div>
                  </div>
                </div>
              )}
            </div>

            {/* Add Asset */}
            <div className="mt-8 bg-white border border-slate-200 rounded-xl p-6">

              <h3 className="text-xl font-semibold mb-6">
                <Plus className="inline text-cyan-400 mr-2" />
                Register New Asset
              </h3>

              <form
                onSubmit={handleAddAsset}
                className="grid grid-cols-1 md:grid-cols-2 gap-5"
              >
                <div>
                  <label className="block text-slate-500 mb-2">
                    Asset Name
                  </label>
                  <input
                    required
                    maxLength={100}
                    className={inputClass}
                    value={newAsset.name}
                    onChange={(e) =>
                      setNewAsset({
                        ...newAsset,
                        name: e.target.value,
                      })
                    }
                    placeholder="e.g. Transformer-04"
                  />
                </div>

                <div>
                  <label className="block text-slate-500 mb-2">
                    Asset Type
                  </label>
                  <select
                    className={inputClass}
                    value={newAsset.type}
                    onChange={(e) =>
                      setNewAsset({
                        ...newAsset,
                        type: e.target.value,
                      })
                    }
                  >
                    <option value="TRANSFORMER">Transformer</option>
                    <option value="MOTOR">Motor</option>
                    <option value="PUMP">Pump</option>
                    <option value="GENERATOR">Generator</option>
                  </select>
                </div>

                <div>
                  <label className="block text-slate-500 mb-2">
                    Location
                  </label>
                  <input
                    required
                    className={inputClass}
                    value={newAsset.location}
                    onChange={(e) =>
                      setNewAsset({
                        ...newAsset,
                        location: e.target.value,
                      })
                    }
                    placeholder="e.g. Plant-C"
                  />
                </div>

                <div>
                  <label className="block text-slate-500 mb-2">
                    Status
                  </label>
                  <select
                    className={inputClass}
                    value={newAsset.status}
                    onChange={(e) =>
                      setNewAsset({
                        ...newAsset,
                        status: e.target.value,
                      })
                    }
                  >
                    <option value="ACTIVE">Active</option>
                    <option value="MAINTENANCE">Maintenance</option>
                    <option value="INACTIVE">Inactive</option>
                  </select>
                </div>

                <div className="md:col-span-2">
                  <button
                    type="submit"
                    disabled={saving}
                    className="bg-cyan-500 hover:bg-cyan-600 text-slate-950 font-semibold px-6 py-3 rounded-lg disabled:opacity-50"
                  >
                    {saving ? "Saving..." : "Register Asset"}
                  </button>
                </div>
              </form>

              {formMessage && (
                <p className="mt-4 text-cyan-400">
                  {formMessage}
                </p>
              )}
            </div>

            {/* Edit Asset Form */}
            {editingId !== null && (
              <div className="mt-8 bg-slate-900 border border-cyan-300 rounded-xl p-6">

                <div className="flex justify-between items-center mb-6">
                  <h3 className="text-xl font-semibold">
                    Edit Asset
                  </h3>

                  <button
                    onClick={() => setEditingId(null)}
                    className="text-slate-500 hover:text-white"
                  >
                    <X />
                  </button>
                </div>

                <form
                  onSubmit={handleUpdateAsset}
                  className="grid grid-cols-1 md:grid-cols-2 gap-5"
                >
                  <input
                    required
                    maxLength={100}
                    className={inputClass}
                    value={editAsset.name}
                    onChange={(e) =>
                      setEditAsset({
                        ...editAsset,
                        name: e.target.value,
                      })
                    }
                    placeholder="Asset Name"
                  />

                  <select
                    className={inputClass}
                    value={editAsset.type}
                    onChange={(e) =>
                      setEditAsset({
                        ...editAsset,
                        type: e.target.value,
                      })
                    }
                  >
                    <option value="TRANSFORMER">Transformer</option>
                    <option value="MOTOR">Motor</option>
                    <option value="PUMP">Pump</option>
                    <option value="GENERATOR">Generator</option>
                  </select>

                  <input
                    required
                    className={inputClass}
                    value={editAsset.location}
                    onChange={(e) =>
                      setEditAsset({
                        ...editAsset,
                        location: e.target.value,
                      })
                    }
                    placeholder="Location"
                  />

                  <select
                    className={inputClass}
                    value={editAsset.status}
                    onChange={(e) =>
                      setEditAsset({
                        ...editAsset,
                        status: e.target.value,
                      })
                    }
                  >
                    <option value="ACTIVE">Active</option>
                    <option value="MAINTENANCE">Maintenance</option>
                    <option value="INACTIVE">Inactive</option>
                  </select>

                  <div className="md:col-span-2 flex gap-3">
                    <button
                      type="submit"
                      disabled={saving}
                      className="bg-cyan-500 text-slate-950 font-semibold px-6 py-3 rounded-lg"
                    >
                      {saving ? "Updating..." : "Save Changes"}
                    </button>

                    <button
                      type="button"
                      onClick={() => setEditingId(null)}
                      className="bg-slate-700 px-6 py-3 rounded-lg"
                    >
                      Cancel
                    </button>
                  </div>
                </form>
              </div>
            )}

            {/* Registered Assets */}
            <div className="mt-8 bg-white border border-slate-200 rounded-xl p-6">

              <h3 className="text-xl font-semibold mb-5">
                Registered Assets
              </h3>

              <div className="overflow-x-auto">
                <table className="w-full text-left">
                  <thead className="text-slate-500 border-b border-slate-200">
                    <tr>
                      <th className="p-3">Name</th>
                      <th className="p-3">Type</th>
                      <th className="p-3">Location</th>
                      <th className="p-3">Status</th>
                      <th className="p-3">Actions</th>
                    </tr>
                  </thead>

                  <tbody>
                    {assets.map((asset) => (
                      <tr key={asset.id} className="border-b border-slate-100">
                        <td className="p-3">{asset.name}</td>
                        <td className="p-3">{asset.type}</td>
                        <td className="p-3">{asset.location}</td>
                        <td className="p-3">{asset.status}</td>

                        <td className="p-3">
                          <div className="flex gap-4">
                            <button
                              onClick={() => startEditing(asset)}
                              className="text-cyan-400 hover:text-cyan-300"
                              title="Edit asset"
                            >
                              <Pencil size={18} />
                            </button>

                            <button
                              onClick={() => handleDeleteAsset(asset.id)}
                              className="text-red-400 hover:text-red-300"
                              title="Delete asset"
                            >
                              <Trash2 size={18} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

           

{/* Sensor Monitoring */}
<div className="mt-8 bg-white border border-slate-200 rounded-xl p-6">
  <h3 className="text-xl font-semibold mb-5">
    Live Sensor Monitoring
  </h3>

  <div className="overflow-x-auto">
    <table className="w-full text-left">
      <thead className="text-slate-500 border-b border-slate-200">
        <tr>
          <th className="p-3">Asset</th>
          <th className="p-3">Temperature</th>
          <th className="p-3">Vibration</th>
          <th className="p-3">Pressure</th>
          <th className="p-3">AI Status</th>
          <th className="p-3">Anomaly Score</th>
        </tr>
      </thead>

      <tbody>
        {sensors.map((sensor) => {
          const aiStatus = sensor.aiPrediction ?? "NOT ANALYSED";

          const statusColor =
            aiStatus === "ANOMALY"
              ? "text-red-400"
              : aiStatus === "NORMAL"
              ? "text-green-400"
              : "text-slate-500";

          return (
            <tr key={sensor.id} className="border-b border-slate-100">
              <td className="p-3">
                {sensor.asset?.name ?? "Unknown Asset"}
              </td>

              <td className="p-3">
                {sensor.temperature ?? "N/A"} °C
              </td>

              <td className="p-3">
                {sensor.vibration ?? "N/A"}
              </td>

              <td className="p-3">
                {sensor.pressure ?? "N/A"}
              </td>

              <td className="p-3">
                <span className={`font-semibold ${statusColor}`}>
                  {aiStatus}
                </span>
              </td>

              <td className="p-3">
                {sensor.anomalyScore != null
                  ? sensor.anomalyScore.toFixed(4)
                  : "N/A"}
              </td>
            </tr>
          );
        })}
      </tbody>
    </table>
  </div>
</div>
            {/* Alert Management */}
            <div className="mt-8 bg-white border border-slate-200 rounded-xl p-6">

              <div className="flex justify-between items-center mb-6">
                <div>
                  <h3 className="text-xl font-semibold">
                    <AlertTriangle className="inline text-red-400 mr-2" />
                    Alert Management
                  </h3>
                  <p className="text-sm text-slate-500 mt-2">
                    Monitor and resolve automatically generated alerts
                  </p>
                </div>

                <button
                  onClick={loadDashboard}
                  className="flex items-center gap-2 text-cyan-400 hover:text-cyan-300"
                >
                  <RefreshCw size={18} />
                  Refresh
                </button>
              </div>

              <div className="mb-5 flex gap-6 text-sm">
                <p className="text-red-400">
                  Active: {activeAlerts.length}
                </p>
                <p className="text-green-400">
                  Resolved: {alerts.length - activeAlerts.length}
                </p>
              </div>

              {alerts.length === 0 ? (
                <p className="text-slate-500 py-6 text-center">
                  No alerts available.
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left">
                    <thead className="text-slate-500 border-b border-slate-200">
                      <tr>
                        <th className="p-3">Message</th>
                        <th className="p-3">Asset</th>
                        <th className="p-3">Severity</th>
                        <th className="p-3">Created At</th>
                        <th className="p-3">Status</th>
                        <th className="p-3">Action</th>
                      </tr>
                    </thead>

                    <tbody>
                      {alerts.map((alert) => (
                        <tr
                          key={alert.id}
                          className="border-b border-slate-100"
                        >
                          <td className="p-3">
                            {alert.message}
                          </td>

                          <td className="p-3">
                            {alert.asset?.name ?? "Unknown Asset"}
                          </td>

                          <td className="p-3">
                            <span className="text-orange-400 font-semibold">
                              {alert.severity}
                            </span>
                          </td>

                          <td className="p-3 text-sm text-slate-500">
                            {alert.createdAt
                              ? new Date(alert.createdAt).toLocaleString()
                              : "N/A"}
                          </td>

                          <td className="p-3">
                            <span className={
                              alert.status === "ACTIVE"
                                ? "text-red-400 font-semibold"
                                : "text-green-400 font-semibold"
                            }>
                              {alert.status}
                            </span>
                          </td>

                          <td className="p-3">
                            {alert.status === "ACTIVE" ? (
                              <button
                                onClick={() => handleResolveAlert(alert.id)}
                                disabled={resolvingId === alert.id}
                                className="flex items-center gap-2 bg-green-600 hover:bg-green-700 text-white px-3 py-2 rounded-lg text-sm disabled:opacity-50"
                              >
                                <CheckCircle size={16} />
                                {resolvingId === alert.id
                                  ? "Resolving..."
                                  : "Resolve"}
                              </button>
                            ) : (
                              <span className="text-green-400 text-sm">
                                Resolved
                              </span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            {/* Maintenance Management */}
            <div className="mt-8 bg-white border border-slate-200 rounded-xl p-6">
              <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3 mb-6">
                <div>
                  <h3 className="text-xl font-semibold">Maintenance Management</h3>
                  <p className="text-sm text-slate-500 mt-2">
                    Schedule inspections and track maintenance activities
                  </p>
                </div>
                <div className="flex gap-5 text-sm">
                  <p className="text-cyan-400">Total: {maintenance.length}</p>
                  <p className="text-orange-400">
                    Pending: {maintenance.filter((item) => item.status === "PENDING").length}
                  </p>
                  <p className="text-green-400">
                    Completed: {maintenance.filter((item) => item.status === "COMPLETED").length}
                  </p>
                </div>
              </div>

              <form onSubmit={handleAddMaintenance} className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
                <div className="md:col-span-3">
                  <label className="block text-slate-500 mb-2">Description</label>
                  <input
                    required
                    className={inputClass}
                    value={newMaintenance.description}
                    onChange={(e) => setNewMaintenance({ ...newMaintenance, description: e.target.value })}
                    placeholder="e.g. Routine inspection of Transformer-03"
                  />
                </div>

                <div>
                  <label className="block text-slate-500 mb-2">Scheduled Date</label>
                  <input
                    required
                    type="date"
                    min={new Date().toISOString().slice(0, 10)}
                    className={inputClass}
                    value={newMaintenance.scheduledDate}
                    onChange={(e) => setNewMaintenance({ ...newMaintenance, scheduledDate: e.target.value })}
                  />
                </div>

                <div>
                  <label className="block text-slate-500 mb-2">Asset</label>
                  <select
                    required
                    className={inputClass}
                    value={newMaintenance.assetId}
                    onChange={(e) => setNewMaintenance({ ...newMaintenance, assetId: e.target.value })}
                  >
                    <option value="">Select an asset</option>
                    {assets.map((asset) => (
                      <option key={asset.id} value={asset.id}>
                        {asset.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="flex items-end">
                  <button
                    type="submit"
                    disabled={maintenanceSaving || assets.length === 0}
                    className="w-full bg-cyan-500 hover:bg-cyan-600 text-slate-950 font-semibold px-5 py-3 rounded-lg disabled:opacity-50"
                  >
                    {maintenanceSaving ? "Scheduling..." : "Schedule Maintenance"}
                  </button>
                </div>
              </form>

              {maintenanceMessage && (
                <p className="mb-4 text-sm text-cyan-400">{maintenanceMessage}</p>
              )}

              {maintenance.length === 0 ? (
                <p className="text-slate-500 py-6 text-center">No maintenance records found.</p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left">
                    <thead className="text-slate-500 border-b border-slate-200">
                      <tr>
                        <th className="p-3">Description</th>
                        <th className="p-3">Asset</th>
                        <th className="p-3">Scheduled Date</th>
                        <th className="p-3">Status</th>
                        <th className="p-3">Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {maintenance.map((item) => (
                        <tr key={item.id} className="border-b border-slate-100">
                          <td className="p-3">{item.description}</td>
                          <td className="p-3">{item.asset?.name ?? "Unknown Asset"}</td>
                          <td className="p-3">{item.scheduledDate}</td>
                          <td className="p-3">
                            <select
                              className="bg-white border border-slate-200 rounded-lg p-2 text-slate-900"
                              value={item.status}
                              disabled={maintenanceActionId === item.id}
                              onChange={(e) => handleMaintenanceStatusChange(item.id, e.target.value)}
                            >
                              <option value="PENDING">Pending</option>
                              <option value="IN_PROGRESS">In Progress</option>
                              <option value="COMPLETED">Completed</option>
                            </select>
                          </td>
                          <td className="p-3">
                            <button
                              onClick={() => handleDeleteMaintenance(item.id)}
                              disabled={maintenanceActionId === item.id}
                              className="text-red-400 hover:text-red-300 disabled:opacity-50"
                              title="Delete maintenance record"
                            >
                              <Trash2 size={18} />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            {/* Temperature Chart */}
            <div className="mt-8 bg-white border border-slate-200 rounded-xl p-6">
              <h3 className="text-xl font-semibold mb-2">
                Temperature Trend
              </h3>
              <p className="text-sm text-slate-500 mb-6">
                First sensor · Last 20 samples
              </p>

              <div className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={sensorHistory}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                    <XAxis dataKey="time" stroke="#64748B" />
                    <YAxis stroke="#64748B" />
                    <Tooltip />
                    <Line
                      type="monotone"
                      dataKey="temperature"
                      name="Temperature (°C)"
                      stroke="#22d3ee"
                      strokeWidth={2}
                      dot={false}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Vibration Chart */}
            <div className="mt-8 bg-white border border-slate-200 rounded-xl p-6">
              <h3 className="text-xl font-semibold mb-2">
                Vibration Trend
              </h3>
              <p className="text-sm text-slate-500 mb-6">
                First sensor · Last 20 samples
              </p>

              <div className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={sensorHistory}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                    <XAxis dataKey="time" stroke="#64748B" />
                    <YAxis stroke="#64748B" />
                    <Tooltip />
                    <Line
                      type="monotone"
                      dataKey="vibration"
                      name="Vibration"
                      stroke="#f97316"
                      strokeWidth={2}
                      dot={false}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>

          </>
        )}
      </main>
    </div>
  );
}

export default App;

