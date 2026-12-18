import {
  AlertTriangle,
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

// Original Phase-0 dashboard sections, kept functionally identical until each
// page is redesigned in Phases 2 and 3.

const inputClass =
  "w-full bg-white border border-slate-200 rounded-lg p-3 text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-cyan-500 focus:border-cyan-500";

export function LegacyAiSection({ data }) {
  const { aiInput, setAiInput, aiLoading, aiError, aiResult, handleAiPrediction } = data;

  return (
    <div className="bg-white border border-slate-200 rounded-xl p-6">
      <h3 className="text-xl font-semibold mb-2">AI Predictive Analysis</h3>
      <p className="text-sm text-slate-500 mb-6">
        Analyse sensor readings using GridGuard&apos;s Isolation Forest model.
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

      {aiError && <p className="mt-5 text-red-600">{aiError}</p>}

      {aiResult && (
        <div className="mt-6 bg-slate-50 border border-slate-200 rounded-xl p-5">
          <h4 className="font-semibold mb-4">AI Prediction Result</h4>
          <p className="text-slate-500 text-sm">Predicted Condition</p>
          <p className={`text-2xl font-bold mt-1 ${
            aiResult.prediction === "ANOMALY" ? "text-red-600" : "text-green-600"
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
  );
}

export function LegacyAssetsSection({ data }) {
  const {
    assets,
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
  } = data;

  return (
    <div className="flex flex-col gap-8">
      <div className="bg-white border border-slate-200 rounded-xl p-6">
        <h3 className="text-xl font-semibold mb-6">
          <Plus className="inline text-cyan-600 mr-2" />
          Register New Asset
        </h3>

        <form onSubmit={handleAddAsset} className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div>
            <label className="block text-slate-500 mb-2">Asset Name</label>
            <input
              required
              maxLength={100}
              className={inputClass}
              value={newAsset.name}
              onChange={(e) => setNewAsset({ ...newAsset, name: e.target.value })}
              placeholder="e.g. Transformer-04"
            />
          </div>

          <div>
            <label className="block text-slate-500 mb-2">Asset Type</label>
            <select
              className={inputClass}
              value={newAsset.type}
              onChange={(e) => setNewAsset({ ...newAsset, type: e.target.value })}
            >
              <option value="TRANSFORMER">Transformer</option>
              <option value="MOTOR">Motor</option>
              <option value="PUMP">Pump</option>
              <option value="GENERATOR">Generator</option>
            </select>
          </div>

          <div>
            <label className="block text-slate-500 mb-2">Location</label>
            <input
              required
              className={inputClass}
              value={newAsset.location}
              onChange={(e) => setNewAsset({ ...newAsset, location: e.target.value })}
              placeholder="e.g. Plant-C"
            />
          </div>

          <div>
            <label className="block text-slate-500 mb-2">Status</label>
            <select
              className={inputClass}
              value={newAsset.status}
              onChange={(e) => setNewAsset({ ...newAsset, status: e.target.value })}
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

        {formMessage && <p className="mt-4 text-cyan-700">{formMessage}</p>}
      </div>

      {editingId !== null && (
        <div className="bg-white border border-cyan-300 rounded-xl p-6">
          <div className="flex justify-between items-center mb-6">
            <h3 className="text-xl font-semibold">Edit Asset</h3>
            <button onClick={cancelEditing} className="text-slate-500 hover:text-slate-900" aria-label="Close edit form">
              <X />
            </button>
          </div>

          <form onSubmit={handleUpdateAsset} className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <input
              required
              maxLength={100}
              className={inputClass}
              value={editAsset.name}
              onChange={(e) => setEditAsset({ ...editAsset, name: e.target.value })}
              placeholder="Asset Name"
              aria-label="Asset Name"
            />

            <select
              className={inputClass}
              value={editAsset.type}
              onChange={(e) => setEditAsset({ ...editAsset, type: e.target.value })}
              aria-label="Asset Type"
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
              onChange={(e) => setEditAsset({ ...editAsset, location: e.target.value })}
              placeholder="Location"
              aria-label="Location"
            />

            <select
              className={inputClass}
              value={editAsset.status}
              onChange={(e) => setEditAsset({ ...editAsset, status: e.target.value })}
              aria-label="Status"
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
                onClick={cancelEditing}
                className="bg-slate-200 text-slate-900 px-6 py-3 rounded-lg"
              >
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}

      <div className="bg-white border border-slate-200 rounded-xl p-6">
        <h3 className="text-xl font-semibold mb-5">Registered Assets</h3>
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
                        className="text-cyan-600 hover:text-cyan-700"
                        title="Edit asset"
                        aria-label={`Edit ${asset.name}`}
                      >
                        <Pencil size={18} />
                      </button>
                      <button
                        onClick={() => handleDeleteAsset(asset.id)}
                        className="text-red-600 hover:text-red-700"
                        title="Delete asset"
                        aria-label={`Delete ${asset.name}`}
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
    </div>
  );
}

function LegacyTrendChart({ title, data, dataKey, name, stroke }) {
  return (
    <div className="bg-white border border-slate-200 rounded-xl p-6">
      <h3 className="text-xl font-semibold mb-2">{title}</h3>
      <p className="text-sm text-slate-500 mb-6">First sensor · Last 20 samples</p>
      <div className="h-72">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={data}>
            <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
            <XAxis dataKey="time" stroke="#64748B" />
            <YAxis stroke="#64748B" />
            <Tooltip />
            <Line type="monotone" dataKey={dataKey} name={name} stroke={stroke} strokeWidth={2} dot={false} />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}

export function LegacySensorsSection({ data }) {
  const { sensors, sensorHistory } = data;

  return (
    <div className="flex flex-col gap-8">
      <div className="bg-white border border-slate-200 rounded-xl p-6">
        <h3 className="text-xl font-semibold mb-5">Live Sensor Monitoring</h3>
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
                    ? "text-red-600"
                    : aiStatus === "NORMAL"
                    ? "text-green-600"
                    : "text-slate-500";

                return (
                  <tr key={sensor.id} className="border-b border-slate-100">
                    <td className="p-3">{sensor.asset?.name ?? "Unknown Asset"}</td>
                    <td className="p-3">{sensor.temperature ?? "N/A"} °C</td>
                    <td className="p-3">{sensor.vibration ?? "N/A"}</td>
                    <td className="p-3">{sensor.pressure ?? "N/A"}</td>
                    <td className="p-3">
                      <span className={`font-semibold ${statusColor}`}>{aiStatus}</span>
                    </td>
                    <td className="p-3">
                      {sensor.anomalyScore != null ? sensor.anomalyScore.toFixed(4) : "N/A"}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      <LegacyTrendChart title="Temperature Trend" data={sensorHistory} dataKey="temperature" name="Temperature (°C)" stroke="#22d3ee" />
      <LegacyTrendChart title="Vibration Trend" data={sensorHistory} dataKey="vibration" name="Vibration" stroke="#f97316" />
    </div>
  );
}

export function LegacyAlertsSection({ data }) {
  const { alerts, activeAlerts, resolvingId, handleResolveAlert, loadDashboard } = data;

  return (
    <div className="bg-white border border-slate-200 rounded-xl p-6">
      <div className="flex justify-between items-center mb-6">
        <div>
          <h3 className="text-xl font-semibold">
            <AlertTriangle className="inline text-red-600 mr-2" />
            Alert Management
          </h3>
          <p className="text-sm text-slate-500 mt-2">
            Monitor and resolve automatically generated alerts
          </p>
        </div>
        <button onClick={loadDashboard} className="flex items-center gap-2 text-cyan-700 hover:text-cyan-800">
          <RefreshCw size={18} />
          Refresh
        </button>
      </div>

      <div className="mb-5 flex gap-6 text-sm">
        <p className="text-red-600">Active: {activeAlerts.length}</p>
        <p className="text-green-600">Resolved: {alerts.length - activeAlerts.length}</p>
      </div>

      {alerts.length === 0 ? (
        <p className="text-slate-500 py-6 text-center">No alerts available.</p>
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
                <tr key={alert.id} className="border-b border-slate-100">
                  <td className="p-3">{alert.message}</td>
                  <td className="p-3">{alert.asset?.name ?? "Unknown Asset"}</td>
                  <td className="p-3">
                    <span className="text-orange-600 font-semibold">{alert.severity}</span>
                  </td>
                  <td className="p-3 text-sm text-slate-500">
                    {alert.createdAt ? new Date(alert.createdAt).toLocaleString() : "N/A"}
                  </td>
                  <td className="p-3">
                    <span className={alert.status === "ACTIVE" ? "text-red-600 font-semibold" : "text-green-600 font-semibold"}>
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
                        {resolvingId === alert.id ? "Resolving..." : "Resolve"}
                      </button>
                    ) : (
                      <span className="text-green-600 text-sm">Resolved</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

export function LegacyMaintenanceSection({ data }) {
  const {
    assets,
    maintenance,
    newMaintenance,
    setNewMaintenance,
    maintenanceSaving,
    maintenanceMessage,
    maintenanceActionId,
    handleAddMaintenance,
    handleMaintenanceStatusChange,
    handleDeleteMaintenance,
  } = data;

  return (
    <div className="bg-white border border-slate-200 rounded-xl p-6">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3 mb-6">
        <div>
          <h3 className="text-xl font-semibold">Maintenance Management</h3>
          <p className="text-sm text-slate-500 mt-2">
            Schedule inspections and track maintenance activities
          </p>
        </div>
        <div className="flex gap-5 text-sm">
          <p className="text-cyan-700">Total: {maintenance.length}</p>
          <p className="text-orange-600">
            Pending: {maintenance.filter((item) => item.status === "PENDING").length}
          </p>
          <p className="text-green-600">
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
              <option key={asset.id} value={asset.id}>{asset.name}</option>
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

      {maintenanceMessage && <p className="mb-4 text-sm text-cyan-700">{maintenanceMessage}</p>}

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
                      aria-label={`Status for ${item.description}`}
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
                      className="text-red-600 hover:text-red-700 disabled:opacity-50"
                      title="Delete maintenance record"
                      aria-label={`Delete ${item.description}`}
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
  );
}
