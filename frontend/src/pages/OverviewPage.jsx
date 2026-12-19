import { KpiStrip } from "../components/overview/KpiStrip";
import { TelemetryTrend } from "../components/overview/TelemetryTrend";
import { AiConditionPanel } from "../components/overview/AiConditionPanel";
import { AssetHealthPanel } from "../components/overview/AssetHealthPanel";
import { ActiveAlertsPanel } from "../components/overview/ActiveAlertsPanel";
import { UpcomingMaintenancePanel } from "../components/overview/UpcomingMaintenancePanel";

export function OverviewPage({ data }) {
  const {
    loading,
    assets,
    sensors,
    alerts,
    maintenance,
    assetHealth,
    healthError,
    activeAlerts,
    warningCount,
    resolvingId,
    handleResolveAlert,
  } = data;

  return (
    <div className="flex flex-col gap-6">
      <KpiStrip
        loading={loading}
        assets={assets}
        sensors={sensors}
        warningCount={warningCount}
        alerts={alerts}
        activeAlerts={activeAlerts}
      />

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        <div className="xl:col-span-2">
          <TelemetryTrend loading={loading} sensors={sensors} />
        </div>
        <AiConditionPanel loading={loading} sensors={sensors} />
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        <div className="xl:col-span-2">
          <ActiveAlertsPanel
            loading={loading}
            activeAlerts={activeAlerts}
            resolvingId={resolvingId}
            onResolve={handleResolveAlert}
          />
        </div>
        <UpcomingMaintenancePanel loading={loading} maintenance={maintenance} />
      </div>

      <AssetHealthPanel loading={loading} assetHealth={assetHealth} healthError={healthError} />
    </div>
  );
}
