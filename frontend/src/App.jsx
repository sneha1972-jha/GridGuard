import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Activity, AlertTriangle, ArrowDownRight, ArrowUpRight, Bell, Boxes,
  CalendarClock, Check, CheckCircle2, ChevronDown, ChevronRight, CircleHelp,
  ClipboardList, Clock3, Cpu, Download, Gauge, LayoutDashboard, Menu,
  Plus, RefreshCw, Search, Settings2, ShieldCheck, Thermometer, Wifi,
  WifiOff, Wrench, X, Zap,
} from "lucide-react";
import {
  Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer,
  Tooltip, XAxis, YAxis,
} from "recharts";
import {
  createAsset, createMaintenance, deleteAsset, deleteMaintenance, getAlerts,
  getAssets, getMaintenance, getSensors, predictSensorData,
  updateAlertStatus, updateAsset, updateMaintenanceStatus,
} from "./services/api";

const NAV = [
  { id: "overview", label: "Overview", icon: LayoutDashboard, group: "WORKSPACE" },
  { id: "assets", label: "Asset register", icon: Boxes, group: "WORKSPACE" },
  { id: "sensors", label: "Condition monitoring", icon: Activity, group: "WORKSPACE" },
  { id: "alerts", label: "Alerts & events", icon: Bell, group: "OPERATIONS" },
  { id: "maintenance", label: "Maintenance", icon: Wrench, group: "OPERATIONS" },
];

const fmt = (value, digits = 1) =>
  value === null || value === undefined || value === "" || Number.isNaN(Number(value))
    ? "—"
    : Number(value).toFixed(digits);

const dateLabel = (value) => {
  if (!value) return "Date unavailable";
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? String(value)
    : date.toLocaleString([], { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" });
};

const statusTone = (value) => {
  const status = String(value || "").toUpperCase();
  if (["ACTIVE", "NORMAL", "HEALTHY", "COMPLETED", "RESOLVED"].includes(status)) return "good";
  if (["WARNING", "MEDIUM", "IN_PROGRESS", "IN PROGRESS"].includes(status)) return "warning";
  if (["CRITICAL", "HIGH", "FAULT", "ANOMALY", "OPEN"].includes(status)) return "critical";
  return "neutral";
};

function StatusPill({ value }) {
  return <span className={`status-pill ${statusTone(value)}`}><span />{String(value || "UNKNOWN").replaceAll("_", " ")}</span>;
}

function MetricCard({ label, value, unit, note, icon: Icon, tone = "blue" }) {
  return (
    <article className="metric-card">
      <div className="metric-top"><span>{label}</span><span className={`metric-icon ${tone}`}><Icon size={18} /></span></div>
      <div className="metric-value">{value}<small>{unit}</small></div>
      <div className="metric-note">{note}</div>
    </article>
  );
}

function SectionHeading({ eyebrow, title, description, action }) {
  return <div className="section-heading"><div><div className="eyebrow">{eyebrow}</div><h2>{title}</h2>{description && <p>{description}</p>}</div>{action}</div>;
}

function EmptyState({ icon: Icon = Boxes, title, description }) {
  return <div className="empty-state"><span><Icon size={22} /></span><strong>{title}</strong><p>{description}</p></div>;
}

function App() {
  const [activePage, setActivePage] = useState("overview");
  const [assets, setAssets] = useState([]);
  const [sensors, setSensors] = useState([]);
  const [alerts, setAlerts] = useState([]);
  const [maintenance, setMaintenance] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [apiOnline, setApiOnline] = useState(false);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [modal, setModal] = useState("");
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState("");
  const [assetForm, setAssetForm] = useState({ name: "", type: "TRANSFORMER", location: "", status: "ACTIVE" });
  const [maintenanceForm, setMaintenanceForm] = useState({ description: "", scheduledDate: "", assetId: "" });
  const [aiForm, setAiForm] = useState({ temperature: "55", vibration: "2", pressure: "100" });
  const [aiResult, setAiResult] = useState(null);
  const [aiBusy, setAiBusy] = useState(false);

  const loadDashboard = useCallback(async (quiet = false) => {
    if (quiet) setRefreshing(true);
    else setLoading(true);
    try {
      const [assetRows, sensorRows, alertRows, maintenanceRows] = await Promise.all([
        getAssets(), getSensors(), getAlerts(), getMaintenance(),
      ]);
      setAssets(Array.isArray(assetRows) ? assetRows : []);
      setSensors(Array.isArray(sensorRows) ? sensorRows : []);
      setAlerts(Array.isArray(alertRows) ? alertRows : []);
      setMaintenance(Array.isArray(maintenanceRows) ? maintenanceRows : []);
      setApiOnline(true);
      setError("");
    } catch (err) {
      setApiOnline(false);
      setError(err?.message || "Unable to connect to the GridGuard backend.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
    const timer = window.setInterval(() => loadDashboard(true), 30000);
    return () => window.clearInterval(timer);
  }, [loadDashboard]);

  const activeAlerts = useMemo(() => alerts.filter((a) => String(a.status).toUpperCase() !== "RESOLVED"), [alerts]);
  const criticalAlerts = useMemo(() => activeAlerts.filter((a) => ["CRITICAL", "HIGH"].includes(String(a.severity || "").toUpperCase())), [activeAlerts]);
  const warningSensors = useMemo(() => sensors.filter((s) => String(s.aiPrediction || "").toUpperCase().includes("ANOMALY") || Number(s.temperature) > 70 || Number(s.vibration) > 3), [sensors]);
  const assetStatusData = useMemo(() => {
    const counts = assets.reduce((acc, asset) => {
      const key = String(asset.status || "UNKNOWN").toUpperCase();
      acc[key] = (acc[key] || 0) + 1;
      return acc;
    }, {});
    return Object.entries(counts).map(([name, value]) => ({ name, value }));
  }, [assets]);
  const sensorChartData = useMemo(() => sensors.slice(0, 8).map((s, index) => ({
    name: s.asset?.name || s.name || `Sensor ${s.id ?? index + 1}`,
    temperature: Number(s.temperature) || 0,
    vibration: Number(s.vibration) || 0,
  })), [sensors]);

  const filteredAssets = assets.filter((a) => [a.name, a.type, a.location, a.status].some((v) => String(v || "").toLowerCase().includes(search.toLowerCase())));
  const filteredSensors = sensors.filter((s) => [s.asset?.name, s.aiPrediction, s.id].some((v) => String(v || "").toLowerCase().includes(search.toLowerCase())));
  const filteredAlerts = alerts.filter((a) => [a.message, a.severity, a.status, a.asset?.name].some((v) => String(v || "").toLowerCase().includes(search.toLowerCase())));
  const filteredMaintenance = maintenance.filter((m) => [m.description, m.status, m.asset?.name].some((v) => String(v || "").toLowerCase().includes(search.toLowerCase())));

  const notify = (message) => {
    setNotice(message);
    window.setTimeout(() => setNotice(""), 3500);
  };

  async function submitAsset(event) {
    event.preventDefault();
    setSaving(true);
    try {
      await createAsset(assetForm);
      setAssetForm({ name: "", type: "TRANSFORMER", location: "", status: "ACTIVE" });
      setModal("");
      await loadDashboard(true);
      notify("Asset registered successfully.");
    } catch (err) { notify(err.message || "Could not register asset."); }
    finally { setSaving(false); }
  }

  async function submitMaintenance(event) {
    event.preventDefault();
    setSaving(true);
    try {
      await createMaintenance({
        description: maintenanceForm.description,
        scheduledDate: maintenanceForm.scheduledDate,
        asset: { id: Number(maintenanceForm.assetId) },
      });
      setMaintenanceForm({ description: "", scheduledDate: "", assetId: "" });
      setModal("");
      await loadDashboard(true);
      notify("Maintenance task created.");
    } catch (err) { notify(err.message || "Could not create maintenance task."); }
    finally { setSaving(false); }
  }

  async function resolveAlert(id) {
    try { await updateAlertStatus(id, "RESOLVED"); await loadDashboard(true); notify("Alert marked as resolved."); }
    catch (err) { notify(err.message || "Could not update alert."); }
  }

  async function changeMaintenance(id, status) {
    try { await updateMaintenanceStatus(id, status); await loadDashboard(true); notify("Maintenance status updated."); }
    catch (err) { notify(err.message || "Could not update maintenance."); }
  }

  async function removeAsset(id) {
    if (!window.confirm("Delete this asset? This action may affect linked records.")) return;
    try { await deleteAsset(id); await loadDashboard(true); notify("Asset deleted."); }
    catch (err) { notify(err.message || "Could not delete asset."); }
  }

  async function removeMaintenance(id) {
    if (!window.confirm("Delete this maintenance record?")) return;
    try { await deleteMaintenance(id); await loadDashboard(true); notify("Maintenance record deleted."); }
    catch (err) { notify(err.message || "Could not delete maintenance record."); }
  }

  async function runPrediction(event) {
    event.preventDefault();
    setAiBusy(true);
    setAiResult(null);
    try {
      const result = await predictSensorData({
        temperature: Number(aiForm.temperature),
        vibration: Number(aiForm.vibration),
        pressure: Number(aiForm.pressure),
      });
      setAiResult(result);
    } catch (err) { notify(err.message || "AI service is unavailable."); }
    finally { setAiBusy(false); }
  }

  const pageTitle = NAV.find((item) => item.id === activePage)?.label || "Overview";
  const navTo = (id) => { setActivePage(id); setMobileNavOpen(false); setSearch(""); };

  function renderOverview() {
    return <>
      <SectionHeading eyebrow="PLANT OVERVIEW" title="Operations at a glance" description="A consolidated view of registered assets, current readings and open maintenance events." action={<button className="button button-primary" onClick={() => setModal("asset")}><Plus size={16} /> Register asset</button>} />
      <div className="metric-grid">
        <MetricCard label="Registered assets" value={assets.length} note="Assets in the register" icon={Boxes} tone="blue" />
        <MetricCard label="Sensor records" value={sensors.length} note="Readings currently stored" icon={Activity} tone="teal" />
        <MetricCard label="Open alerts" value={activeAlerts.length} note={`${criticalAlerts.length} high / critical severity`} icon={AlertTriangle} tone="orange" />
        <MetricCard label="Maintenance tasks" value={maintenance.filter((m) => String(m.status).toUpperCase() !== "COMPLETED").length} note="Not marked completed" icon={Wrench} tone="purple" />
      </div>

      <div className="dashboard-grid">
        <section className="panel panel-wide">
          <div className="panel-heading"><div><h3>Current sensor readings</h3><p>Latest records returned by the backend · not a historical trend</p></div><span className="panel-tag"><Activity size={13} /> LIVE DATA</span></div>
          {sensorChartData.length ? <div className="chart-wrap"><ResponsiveContainer width="100%" height="100%"><BarChart data={sensorChartData} margin={{ top: 8, right: 12, left: -18, bottom: 4 }}><CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e9eef4" /><XAxis dataKey="name" tick={{ fill: "#7b8797", fontSize: 11 }} axisLine={false} tickLine={false} /><YAxis tick={{ fill: "#7b8797", fontSize: 11 }} axisLine={false} tickLine={false} /><Tooltip contentStyle={{ border: "1px solid #e5eaf0", borderRadius: 10, boxShadow: "0 8px 24px #10233b12" }} /><Bar dataKey="temperature" name="Temperature (°C)" fill="#168b9b" radius={[5, 5, 0, 0]} /><Bar dataKey="vibration" name="Vibration" fill="#e9a23b" radius={[5, 5, 0, 0]} /></BarChart></ResponsiveContainer></div> : <EmptyState icon={Activity} title="No sensor readings yet" description="Connect or add sensor records to populate this monitoring panel." />}
        </section>
        <section className="panel">
          <div className="panel-heading"><div><h3>Asset status</h3><p>Distribution by registered status</p></div></div>
          {assetStatusData.length ? <><div className="donut-wrap"><ResponsiveContainer width="100%" height="100%"><PieChart><Pie data={assetStatusData} dataKey="value" nameKey="name" innerRadius={57} outerRadius={83} paddingAngle={3}>{assetStatusData.map((entry, i) => <Cell key={entry.name} fill={["#1596a5", "#e7a33e", "#dc6b60", "#8b9aaa", "#6476b8"][i % 5]} />)}</Pie><Tooltip /></PieChart></ResponsiveContainer><div className="donut-center"><strong>{assets.length}</strong><span>ASSETS</span></div></div><div className="legend-list">{assetStatusData.map((item, i) => <div key={item.name}><span className="legend-dot" style={{ background: ["#1596a5", "#e7a33e", "#dc6b60", "#8b9aaa", "#6476b8"][i % 5] }} />{item.name}<b>{item.value}</b></div>)}</div></> : <EmptyState icon={Boxes} title="No assets registered" description="Register your first asset to see its status here." />}
        </section>
      </div>

      <div className="dashboard-grid lower-grid">
        <section className="panel">
          <div className="panel-heading"><div><h3>Priority alerts</h3><p>Events requiring operator attention</p></div><button className="text-button" onClick={() => navTo("alerts")}>View all <ChevronRight size={14} /></button></div>
          {activeAlerts.length ? <div className="event-list">{activeAlerts.slice(0, 5).map((a) => <div className="event-row" key={a.id}><span className={`event-symbol ${statusTone(a.severity)}`}><AlertTriangle size={15} /></span><div className="event-copy"><strong>{a.message || "Equipment alert"}</strong><span>{a.asset?.name || "Asset not linked"} · {dateLabel(a.createdAt)}</span></div><StatusPill value={a.severity} />{a.id && <button className="icon-button" title="Resolve alert" onClick={() => resolveAlert(a.id)}><Check size={15} /></button>}</div>)}</div> : <EmptyState icon={ShieldCheck} title="No open alerts" description="New active alerts will appear here." />}
        </section>
        <section className="panel">
          <div className="panel-heading"><div><h3>Maintenance schedule</h3><p>Planned work and follow-ups</p></div><button className="text-button" onClick={() => navTo("maintenance")}>View all <ChevronRight size={14} /></button></div>
          {maintenance.length ? <div className="schedule-list">{maintenance.slice(0, 5).map((m) => <div className="schedule-row" key={m.id}><div className="date-tile"><strong>{m.scheduledDate ? new Date(m.scheduledDate).getDate() : "—"}</strong><span>{m.scheduledDate && !Number.isNaN(new Date(m.scheduledDate).getTime()) ? new Date(m.scheduledDate).toLocaleString([], { month: "short" }) : "DATE"}</span></div><div className="event-copy"><strong>{m.description || "Maintenance activity"}</strong><span>{m.asset?.name || "Asset not linked"}</span></div><StatusPill value={m.status} /></div>)}</div> : <EmptyState icon={CalendarClock} title="No maintenance planned" description="Create a maintenance task to start tracking work." />}
        </section>
      </div>
    </>;
  }

  function renderAssets() {
    return <>
      <SectionHeading eyebrow="ASSET REGISTER" title="Equipment & asset register" description="Manage the equipment currently registered in GridGuard." action={<button className="button button-primary" onClick={() => setModal("asset")}><Plus size={16} /> Register asset</button>} />
      <div className="panel table-panel"><div className="table-toolbar"><div><strong>{filteredAssets.length} assets</strong><span> · Registered equipment</span></div><span className="table-hint">Select an asset to review its record</span></div>
        {filteredAssets.length ? <div className="table-scroll"><table><thead><tr><th>Asset</th><th>Equipment type</th><th>Location</th><th>Status</th><th>Asset ID</th><th /></tr></thead><tbody>{filteredAssets.map((a) => <tr key={a.id}><td><div className="asset-cell"><span className="asset-avatar"><Zap size={17} /></span><strong>{a.name || "Unnamed asset"}</strong></div></td><td>{a.type || "—"}</td><td>{a.location || "—"}</td><td><StatusPill value={a.status} /></td><td className="muted-cell">GG-{String(a.id).padStart(4, "0")}</td><td><button className="icon-button danger-hover" title="Delete asset" onClick={() => removeAsset(a.id)}><X size={16} /></button></td></tr>)}</tbody></table></div> : <EmptyState icon={Boxes} title="No matching assets" description="Register an asset or adjust your search." />}
      </div>
    </>;
  }

  function renderSensors() {
    return <>
      <SectionHeading eyebrow="CONDITION MONITORING" title="Sensor readings" description="Review the sensor values and AI results currently stored by the backend." />
      <div className="metric-grid compact-metrics"><MetricCard label="Total records" value={sensors.length} note="Stored sensor records" icon={Activity} /><MetricCard label="Flagged records" value={warningSensors.length} note="AI flag or simple threshold indicator" icon={AlertTriangle} tone="orange" /><MetricCard label="Avg. temperature" value={sensors.length ? fmt(sensors.reduce((n, s) => n + (Number(s.temperature) || 0), 0) / sensors.length) : "—"} unit="°C" note="Across returned records" icon={Thermometer} tone="teal" /><MetricCard label="AI service" value="On demand" note="Prediction endpoint" icon={Cpu} tone="purple" /></div>
      <div className="panel table-panel"><div className="table-toolbar"><div><strong>{filteredSensors.length} records</strong><span> · Sensor observations</span></div></div>{filteredSensors.length ? <div className="table-scroll"><table><thead><tr><th>Asset / sensor</th><th>Temperature</th><th>Vibration</th><th>Pressure</th><th>AI assessment</th><th>Anomaly score</th></tr></thead><tbody>{filteredSensors.map((s, i) => <tr key={s.id ?? i}><td><div className="asset-cell"><span className="asset-avatar sensor"><Activity size={16} /></span><strong>{s.asset?.name || `Sensor record ${s.id ?? i + 1}`}</strong></div></td><td>{fmt(s.temperature)} °C</td><td>{fmt(s.vibration, 2)}</td><td>{fmt(s.pressure, 1)}</td><td><StatusPill value={s.aiPrediction || "NOT ANALYSED"} /></td><td>{fmt(s.anomalyScore, 3)}</td></tr>)}</tbody></table></div> : <EmptyState icon={Activity} title="No sensor data available" description="Sensor records returned by the backend will appear here." />}</div>
      <section className="panel ai-panel"><div className="panel-heading"><div><div className="eyebrow">MODEL TEST CONSOLE</div><h3>Run an AI assessment</h3><p>Submit a reading to the existing Isolation Forest API. This is an on-demand model result, not a failure probability.</p></div><span className="panel-tag"><Cpu size={13} /> ISOLATION FOREST</span></div><form className="ai-form" onSubmit={runPrediction}><label>Temperature (°C)<input type="number" step="any" required value={aiForm.temperature} onChange={(e) => setAiForm({ ...aiForm, temperature: e.target.value })} /></label><label>Vibration<input type="number" step="any" required value={aiForm.vibration} onChange={(e) => setAiForm({ ...aiForm, vibration: e.target.value })} /></label><label>Pressure<input type="number" step="any" required value={aiForm.pressure} onChange={(e) => setAiForm({ ...aiForm, pressure: e.target.value })} /></label><button className="button button-primary" disabled={aiBusy}>{aiBusy ? "Analysing…" : "Run assessment"} <ArrowUpRight size={15} /></button></form>{aiResult && <div className="ai-result"><div><span>Model output</span><strong>{aiResult.prediction || aiResult.label || "Result received"}</strong></div><div><span>Anomaly score</span><strong>{fmt(aiResult.anomaly_score ?? aiResult.anomalyScore, 4)}</strong></div><small>Interpretation depends on the model's training and evaluation. This score is not a calibrated probability of failure.</small></div>}</section>
    </>;
  }

  function renderAlerts() {
    return <>
      <SectionHeading eyebrow="OPERATIONS" title="Alerts & events" description="Review active events, inspect severity and close alerts after the required follow-up." />
      <div className="metric-grid compact-metrics"><MetricCard label="All alerts" value={alerts.length} note="Total alert records" icon={Bell} /><MetricCard label="Open alerts" value={activeAlerts.length} note="Not marked resolved" icon={AlertTriangle} tone="orange" /><MetricCard label="High / critical" value={criticalAlerts.length} note="Severity classification" icon={ShieldCheck} tone="purple" /></div>
      <div className="panel table-panel">{filteredAlerts.length ? <div className="table-scroll"><table><thead><tr><th>Event</th><th>Asset</th><th>Severity</th><th>Status</th><th>Created</th><th>Action</th></tr></thead><tbody>{filteredAlerts.map((a) => <tr key={a.id}><td><strong>{a.message || "Equipment alert"}</strong></td><td>{a.asset?.name || "—"}</td><td><StatusPill value={a.severity} /></td><td><StatusPill value={a.status} /></td><td>{dateLabel(a.createdAt)}</td><td>{String(a.status).toUpperCase() !== "RESOLVED" && <button className="button button-small button-quiet" onClick={() => resolveAlert(a.id)}><Check size={14} /> Resolve</button>}</td></tr>)}</tbody></table></div> : <EmptyState icon={ShieldCheck} title="No alerts found" description="There are no alert records matching this search." />}</div>
    </>;
  }

  function renderMaintenance() {
    return <>
      <SectionHeading eyebrow="MAINTENANCE MANAGEMENT" title="Maintenance planner" description="Schedule maintenance activities and track their status against registered assets." action={<button className="button button-primary" onClick={() => setModal("maintenance")}><Plus size={16} /> Schedule work</button>} />
      <div className="metric-grid compact-metrics"><MetricCard label="Total tasks" value={maintenance.length} note="All maintenance records" icon={ClipboardList} /><MetricCard label="Pending" value={maintenance.filter((m) => String(m.status).toUpperCase() === "PENDING").length} note="Awaiting action" icon={Clock3} tone="orange" /><MetricCard label="Completed" value={maintenance.filter((m) => String(m.status).toUpperCase() === "COMPLETED").length} note="Marked completed" icon={CheckCircle2} tone="teal" /></div>
      <div className="panel table-panel">{filteredMaintenance.length ? <div className="table-scroll"><table><thead><tr><th>Work description</th><th>Asset</th><th>Scheduled date</th><th>Status</th><th>Update status</th><th /></tr></thead><tbody>{filteredMaintenance.map((m) => <tr key={m.id}><td><strong>{m.description || "Maintenance activity"}</strong></td><td>{m.asset?.name || "—"}</td><td>{m.scheduledDate || "—"}</td><td><StatusPill value={m.status} /></td><td><select className="status-select" value={m.status || "PENDING"} onChange={(e) => changeMaintenance(m.id, e.target.value)}><option value="PENDING">Pending</option><option value="IN_PROGRESS">In progress</option><option value="COMPLETED">Completed</option></select></td><td><button className="icon-button danger-hover" title="Delete record" onClick={() => removeMaintenance(m.id)}><X size={16} /></button></td></tr>)}</tbody></table></div> : <EmptyState icon={CalendarClock} title="No maintenance tasks" description="Schedule an activity to start building your maintenance history." />}</div>
    </>;
  }

  return (
    <div className="app-shell">
      {mobileNavOpen && <button className="mobile-scrim" aria-label="Close navigation" onClick={() => setMobileNavOpen(false)} />}
      <aside className={`sidebar ${mobileNavOpen ? "sidebar-open" : ""}`}>
        <div className="brand"><div className="brand-mark"><Zap size={20} fill="currentColor" /></div><div><strong>GridGuard<span>2.0</span></strong><small>ASSET INTELLIGENCE</small></div><button className="mobile-close" onClick={() => setMobileNavOpen(false)}><X size={18} /></button></div>
        <div className="site-switcher"><span className="site-icon"><Boxes size={16} /></span><div><small>ACTIVE SITE</small><strong>Plant overview</strong></div><ChevronDown size={15} /></div>
        {["WORKSPACE", "OPERATIONS"].map((group) => <div className="nav-group" key={group}><div className="nav-label">{group}</div>{NAV.filter((item) => item.group === group).map(({ id, label, icon: Icon }) => <button key={id} className={`nav-item ${activePage === id ? "selected" : ""}`} onClick={() => navTo(id)}><Icon size={18} /><span>{label}</span>{id === "alerts" && activeAlerts.length > 0 && <b>{activeAlerts.length}</b>}</button>)}</div>)}
        <div className="sidebar-bottom"><div className="sidebar-help"><CircleHelp size={17} /><div><strong>Need assistance?</strong><span>GridGuard workspace</span></div><ChevronRight size={14} /></div><div className="user-profile"><div className="user-avatar">GG</div><div><strong>GridGuard Operator</strong><span>Operations workspace</span></div><Settings2 size={17} /></div></div>
      </aside>

      <main className="main-area">
        <header className="topbar"><div className="topbar-left"><button className="mobile-menu" onClick={() => setMobileNavOpen(true)}><Menu size={20} /></button><div className="breadcrumb">GridGuard <ChevronRight size={13} /> <strong>{pageTitle}</strong></div></div><div className="topbar-actions"><div className={`connection ${apiOnline ? "connected" : "disconnected"}`}>{apiOnline ? <Wifi size={14} /> : <WifiOff size={14} />}<span>{apiOnline ? "Backend connected" : "Backend offline"}</span></div><button className="icon-button top-refresh" onClick={() => loadDashboard(true)} title="Refresh data"><RefreshCw size={17} className={refreshing ? "spin" : ""} /></button><div className="operator-chip"><span>OP</span><strong>Operator</strong></div></div></header>
        <div className="page-content">
          <div className="page-toolbar"><div><div className="page-date">{new Date().toLocaleDateString([], { weekday: "long", day: "numeric", month: "long", year: "numeric" })}</div><div className="page-context">Industrial asset performance workspace</div></div><div className="search-box"><Search size={16} /><input aria-label="Search current page" placeholder={`Search ${pageTitle.toLowerCase()}…`} value={search} onChange={(e) => setSearch(e.target.value)} /><kbd>⌘ K</kbd></div></div>
          {error && <div className="connection-banner"><WifiOff size={17} /><div><strong>Live backend data unavailable</strong><span>{error}. The dashboard is showing empty states rather than invented operational values.</span></div><button className="button button-small button-quiet" onClick={() => loadDashboard(true)}>Retry</button></div>}
          {loading ? <div className="loading-state"><RefreshCw className="spin" size={22} /><span>Loading GridGuard workspace…</span></div> : <>{activePage === "overview" && renderOverview()}{activePage === "assets" && renderAssets()}{activePage === "sensors" && renderSensors()}{activePage === "alerts" && renderAlerts()}{activePage === "maintenance" && renderMaintenance()}</>}
          <footer className="page-footer"><span>GRIDGUARD 2.0</span><span>Industrial asset monitoring · Prototype environment</span><span>Refreshes every 30 seconds</span></footer>
        </div>
      </main>

      {modal && <div className="modal-backdrop" onMouseDown={(e) => { if (e.target === e.currentTarget) setModal(""); }}><section className="modal-card"><div className="modal-header"><div><div className="eyebrow">{modal === "asset" ? "ASSET REGISTER" : "WORK MANAGEMENT"}</div><h3>{modal === "asset" ? "Register new asset" : "Schedule maintenance"}</h3></div><button className="icon-button" onClick={() => setModal("")}><X size={18} /></button></div>{modal === "asset" ? <form className="modal-form" onSubmit={submitAsset}><label>Asset name<input required value={assetForm.name} onChange={(e) => setAssetForm({ ...assetForm, name: e.target.value })} placeholder="e.g. Main Transformer T-01" /></label><label>Equipment type<select value={assetForm.type} onChange={(e) => setAssetForm({ ...assetForm, type: e.target.value })}><option value="TRANSFORMER">Transformer</option><option value="MOTOR">Motor</option><option value="GENERATOR">Generator</option><option value="BREAKER">Circuit breaker</option><option value="OTHER">Other</option></select></label><label>Location<input value={assetForm.location} onChange={(e) => setAssetForm({ ...assetForm, location: e.target.value })} placeholder="e.g. Substation A" /></label><label>Initial status<select value={assetForm.status} onChange={(e) => setAssetForm({ ...assetForm, status: e.target.value })}><option value="ACTIVE">Active</option><option value="INACTIVE">Inactive</option><option value="UNDER_MAINTENANCE">Under maintenance</option></select></label><div className="modal-actions"><button type="button" className="button button-quiet" onClick={() => setModal("")}>Cancel</button><button className="button button-primary" disabled={saving}>{saving ? "Saving…" : "Register asset"}</button></div></form> : <form className="modal-form" onSubmit={submitMaintenance}><label>Work description<input required value={maintenanceForm.description} onChange={(e) => setMaintenanceForm({ ...maintenanceForm, description: e.target.value })} placeholder="e.g. Inspect cooling system" /></label><label>Related asset<select required value={maintenanceForm.assetId} onChange={(e) => setMaintenanceForm({ ...maintenanceForm, assetId: e.target.value })}><option value="">Select an asset</option>{assets.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}</select></label><label>Scheduled date<input type="date" required value={maintenanceForm.scheduledDate} onChange={(e) => setMaintenanceForm({ ...maintenanceForm, scheduledDate: e.target.value })} /></label><div className="modal-actions"><button type="button" className="button button-quiet" onClick={() => setModal("")}>Cancel</button><button className="button button-primary" disabled={saving || !assets.length}>{saving ? "Saving…" : "Create schedule"}</button></div>{!assets.length && <small className="form-hint">Register an asset before scheduling maintenance.</small>}</form>}</section></div>}
      {notice && <div className="toast"><CheckCircle2 size={17} />{notice}</div>}
    </div>
  );
}

export default App;
