import { Skeleton } from "../ui/StateViews";

function Kpi({ label, value, tone = "ink", detail, href }) {
  const valueTone = {
    ink: "text-ink",
    crit: "text-crit",
    warn: "text-warn",
  }[tone];

  return (
    <a
      href={href}
      className="group flex flex-col gap-2 bg-surface px-5 py-4 transition-colors hover:bg-surface-muted"
    >
      <span className="text-xs font-medium uppercase tracking-wider text-ink-muted">
        {label}
      </span>
      <span className={`font-mono text-3xl font-medium tabular ${valueTone}`}>
        {value}
      </span>
      <span className="text-xs leading-relaxed text-ink-muted">{detail}</span>
    </a>
  );
}

export function KpiStrip({ loading, assets, sensors, warningCount, alerts, activeAlerts }) {
  if (loading) {
    return (
      <div className="grid grid-cols-2 gap-px overflow-hidden rounded-card border border-line bg-line lg:grid-cols-4">
        {Array.from({ length: 4 }).map((_, index) => (
          <div key={index} className="flex flex-col gap-3 bg-surface px-5 py-4">
            <Skeleton className="h-3 w-24" />
            <Skeleton className="h-8 w-16" />
            <Skeleton className="h-3 w-32" />
          </div>
        ))}
      </div>
    );
  }

  const countBy = (list, status) => list.filter((item) => item.status === status).length;
  const analysed = sensors.filter((sensor) => sensor.aiPrediction).length;

  return (
    <div className="grid grid-cols-2 gap-px overflow-hidden rounded-card border border-line bg-line lg:grid-cols-4">
      <Kpi
        label="Total assets"
        value={assets.length}
        href="#/assets"
        detail={`${countBy(assets, "ACTIVE")} active · ${countBy(assets, "MAINTENANCE")} maint. · ${countBy(assets, "INACTIVE")} inactive`}
      />
      <Kpi
        label="Sensor readings"
        value={sensors.length}
        href="#/sensors"
        detail={`${analysed} assessed by AI model`}
      />
      <Kpi
        label="Sensor warnings"
        value={warningCount}
        tone={warningCount > 0 ? "warn" : "ink"}
        href="#/sensors"
        detail={"Temp > 70 °C or vibration > 3"}
      />
      <Kpi
        label="Active alerts"
        value={activeAlerts.length}
        tone={activeAlerts.length > 0 ? "crit" : "ink"}
        href="#/alerts"
        detail={`${alerts.length - activeAlerts.length} resolved to date`}
      />
    </div>
  );
}
