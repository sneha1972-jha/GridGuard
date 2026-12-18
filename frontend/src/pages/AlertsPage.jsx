import { useMemo, useState } from "react";
import { BellOff, RefreshCw } from "lucide-react";
import { Panel } from "../components/ui/Panel";
import { EmptyState, Skeleton } from "../components/ui/StateViews";
import { FilterTabs } from "../components/ui/FilterTabs";
import { AlertList } from "../components/alerts/AlertList";
import { AlertDetail } from "../components/alerts/AlertDetail";
import { latestSensorByAsset } from "../lib/sensors";
import { secondaryButtonClass } from "../lib/formStyles";

const EMPTY_COPY = {
  ACTIVE: { title: "No active alerts", description: "All alerts have been resolved." },
  RESOLVED: { title: "No resolved alerts", description: "Resolved alerts will be listed here." },
  ALL: {
    title: "No alerts yet",
    description: "The backend raises alerts automatically when sensor readings exceed limits.",
  },
};

export function AlertsPage({ data }) {
  const { alerts, activeAlerts, sensors, loading, resolvingId, handleResolveAlert, loadDashboard } =
    data;
  const [tab, setTab] = useState("ACTIVE");
  const [selectedId, setSelectedId] = useState(null);

  const latestByAsset = useMemo(() => latestSensorByAsset(sensors), [sensors]);

  const resolvedCount = alerts.length - activeAlerts.length;
  const options = [
    { id: "ACTIVE", label: "Active", count: activeAlerts.length },
    { id: "RESOLVED", label: "Resolved", count: resolvedCount },
    { id: "ALL", label: "All", count: alerts.length },
  ];

  const visibleAlerts =
    tab === "ACTIVE"
      ? activeAlerts
      : tab === "RESOLVED"
        ? alerts.filter((alert) => alert.status !== "ACTIVE")
        : alerts;

  const selectedAlert = alerts.find((alert) => alert.id === selectedId) ?? null;
  const selectedSensor = selectedAlert?.asset?.id != null
    ? latestByAsset.get(selectedAlert.asset.id)
    : undefined;

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <FilterTabs label="Filter alerts by status" options={options} value={tab} onChange={setTab} />
        <button type="button" onClick={loadDashboard} className={secondaryButtonClass}>
          <RefreshCw size={16} aria-hidden="true" />
          Refresh
        </button>
      </div>

      <div className="grid items-start gap-6 lg:grid-cols-3">
        <Panel title="Alerts" description="Select an alert to view details" className="lg:col-span-2">
          {loading ? (
            <div className="flex flex-col gap-3 p-5">
              {[0, 1, 2].map((row) => (
                <Skeleton key={row} className="h-14 w-full" />
              ))}
            </div>
          ) : visibleAlerts.length === 0 ? (
            <EmptyState icon={BellOff} {...EMPTY_COPY[tab]} />
          ) : (
            <AlertList
              alerts={visibleAlerts}
              selectedId={selectedId}
              onSelect={setSelectedId}
              resolvingId={resolvingId}
              onResolve={handleResolveAlert}
            />
          )}
        </Panel>

        <div className={`lg:sticky lg:top-20 ${selectedAlert ? "order-first lg:order-none" : ""}`}>
          <AlertDetail
            alert={selectedAlert}
            latestSensor={selectedSensor}
            resolvingId={resolvingId}
            onResolve={handleResolveAlert}
          />
        </div>
      </div>
    </div>
  );
}
