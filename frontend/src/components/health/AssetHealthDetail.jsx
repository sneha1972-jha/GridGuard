import { AlertTriangle, BrainCircuit, CalendarCheck, Info, Lightbulb } from "lucide-react";
import { StatusBadge } from "../ui/StatusBadge";
import { SensorTrendChart } from "../sensors/SensorTrendChart";
import { useSensorHistory } from "../../hooks/useSensorHistory";
import { HEURISTIC_LABEL, formatAge } from "../../lib/health";
import { formatScore, formatDateTime, toHistoryPoint } from "../../lib/sensors";
import { SCORE_EXPLANATION } from "../../lib/ai";

function Section({ icon: Icon, title, children }) {
  return (
    <section className="flex flex-col gap-2 border-b border-line px-5 py-4">
      <h3 className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-ink-muted">
        {Icon && <Icon size={14} aria-hidden="true" />}
        {title}
      </h3>
      {children}
    </section>
  );
}

function Reading({ label, value, unit, limit }) {
  const over = value != null && limit != null && value > limit;
  return (
    <div className="flex flex-col gap-0.5 rounded-lg border border-line px-3 py-2">
      <span className="text-xs text-ink-muted">{label}</span>
      <span className={`font-mono text-sm tabular ${over ? "font-medium text-crit" : "text-ink"}`}>
        {value ?? "N/A"}
        {value != null && unit}
      </span>
      <span className="text-[11px] text-ink-subtle">
        {limit != null ? `Alert limit > ${limit}${unit}` : "No validated limit; not scored"}
      </span>
    </div>
  );
}

function StatsRow({ label, stats }) {
  if (!stats) return null;
  return (
    <tr>
      <th scope="row" className="py-1 pr-3 text-left font-normal text-ink-muted">{label}</th>
      <td className="py-1 pr-3 font-mono tabular">{stats.min}</td>
      <td className="py-1 pr-3 font-mono tabular">{stats.avg}</td>
      <td className="py-1 font-mono tabular">{stats.max}</td>
    </tr>
  );
}

export function AssetHealthDetail({ assessment }) {
  const hasReadings = assessment.health !== "NO_DATA";
  const { history, loading } = useSensorHistory(hasReadings ? assessment.assetId : null);
  const points = history.map(toHistoryPoint);
  const latest = assessment.latestReading;
  const ml = assessment.ml;
  const age = latest ? formatAge(latest.recordedAt) : null;

  return (
    <div className="flex flex-col text-sm">
      <Section title="Assessment">
        <div className="flex flex-wrap items-center gap-2">
          <StatusBadge status={assessment.health} />
          {assessment.score != null && (
            <span className="font-mono text-2xl font-medium text-ink tabular">
              {assessment.score}
              <span className="text-sm text-ink-muted">/100</span>
            </span>
          )}
          {assessment.assetStatus !== "ACTIVE" && (
            <StatusBadge status={assessment.assetStatus} label={`Asset ${assessment.assetStatus.toLowerCase()}`} />
          )}
        </div>
        <p className="text-ink text-pretty">{assessment.statusExplanation}</p>
        {ml.raisedStatus && (
          <p className="rounded-lg bg-warn-soft px-3 py-2 text-xs text-warn">
            Displayed status: WARNING (raised by the ML signal). Rule-based score: {assessment.score},
            which on its own is {assessment.scoreStatus}.
          </p>
        )}
        <p className="flex items-start gap-1.5 text-xs text-ink-muted">
          <Info size={14} aria-hidden="true" className="mt-0.5 shrink-0" />
          <span>
            <strong className="font-medium">{HEURISTIC_LABEL}.</strong> {assessment.scoreNote}
          </span>
        </p>
      </Section>

      {assessment.factors.length > 0 && (
        <Section title="Score breakdown">
          <ul className="flex flex-col gap-1.5">
            {assessment.factors.map((factor) => (
              <li key={factor.code} className="flex items-start justify-between gap-3">
                <span className="flex flex-col">
                  <span className="text-ink">{factor.label}</span>
                  <span className="text-xs text-ink-muted">{factor.detail}</span>
                </span>
                <span className="shrink-0 font-mono text-crit tabular">-{factor.deduction}</span>
              </li>
            ))}
          </ul>
        </Section>
      )}

      {latest && (
        <Section title="Latest reading">
          <p className="text-xs text-ink-muted">
            Reading #{latest.id} ·{" "}
            {latest.recordedAt ? `${formatDateTime(latest.recordedAt)} (${age})` : "time not recorded"}
          </p>
          <div className="grid grid-cols-3 gap-2">
            <Reading label="Temperature" value={latest.temperature} unit=" °C" limit={assessment.limits.temperatureMax} />
            <Reading label="Vibration" value={latest.vibration} unit="" limit={assessment.limits.vibrationMax} />
            <Reading label="Pressure" value={latest.pressure} unit="" limit={null} />
          </div>
          {assessment.history.readingsConsidered > 0 && (
            <table className="mt-1 text-xs">
              <caption className="pb-1 text-left text-ink-muted">
                Last {assessment.history.readingsConsidered} of up to {assessment.history.window} readings ·{" "}
                {assessment.history.breachingReadings} over an alert limit
              </caption>
              <thead>
                <tr className="text-ink-subtle">
                  <th scope="col" className="pr-3 text-left font-normal"><span className="sr-only">Measure</span></th>
                  <th scope="col" className="pr-3 text-left font-normal">Min</th>
                  <th scope="col" className="pr-3 text-left font-normal">Avg</th>
                  <th scope="col" className="text-left font-normal">Max</th>
                </tr>
              </thead>
              <tbody>
                <StatsRow label="Temperature" stats={assessment.history.temperature} />
                <StatsRow label="Vibration" stats={assessment.history.vibration} />
                <StatsRow label="Pressure" stats={assessment.history.pressure} />
              </tbody>
            </table>
          )}
        </Section>
      )}

      {hasReadings && (
        <div className="flex flex-col gap-4 border-b border-line px-5 py-4">
          <SensorTrendChart
            title="Temperature trend"
            description="Stored readings"
            data={points}
            dataKey="temperature"
            name="Temperature (°C)"
            color="#0e7490"
            limit={assessment.limits.temperatureMax}
            loading={loading}
          />
          <SensorTrendChart
            title="Vibration trend"
            description="Stored readings"
            data={points}
            dataKey="vibration"
            name="Vibration"
            color="#b45309"
            limit={assessment.limits.vibrationMax}
            loading={loading}
          />
        </div>
      )}

      <Section icon={BrainCircuit} title="ML anomaly signal (separate from the score)">
        <div className="flex items-center gap-2">
          <StatusBadge status={ml.prediction} />
          {ml.anomalyScore != null && (
            <span className="font-mono text-xs text-ink-muted tabular" title={SCORE_EXPLANATION}>
              decision score {formatScore(ml.anomalyScore)}
            </span>
          )}
        </div>
        {ml.reason && <p className="text-xs text-ink-muted">{ml.reason}</p>}
        <p className="text-xs text-ink-muted">{ml.note}</p>
      </Section>

      <Section icon={AlertTriangle} title={`Active alerts (${assessment.activeAlerts.length})`}>
        {assessment.activeAlerts.length === 0 ? (
          <p className="text-xs text-ink-muted">No active alerts.</p>
        ) : (
          <ul className="flex flex-col gap-1.5">
            {assessment.activeAlerts.map((alert) => (
              <li key={alert.id} className="flex flex-col">
                <span className="text-ink">{alert.message}</span>
                <span className="text-xs text-ink-muted">
                  #{alert.id} · {alert.severity} · {formatDateTime(alert.createdAt)}
                </span>
              </li>
            ))}
          </ul>
        )}
        {assessment.activeAlerts.length > 0 && (
          <a href="#/alerts" className="text-xs font-medium text-accent hover:text-accent-strong">
            Review on the Alerts page
          </a>
        )}
      </Section>

      <Section icon={CalendarCheck} title="Open maintenance">
        {assessment.openMaintenance.length === 0 ? (
          <p className="text-xs text-ink-muted">No pending or in-progress maintenance.</p>
        ) : (
          <ul className="flex flex-col gap-1.5">
            {assessment.openMaintenance.map((item) => (
              <li key={item.id} className="flex items-center justify-between gap-3">
                <span className="flex flex-col">
                  <span className="text-ink">{item.description}</span>
                  <span className="font-mono text-xs text-ink-muted tabular">{item.scheduledDate ?? "N/A"}</span>
                </span>
                <StatusBadge status={item.status} />
              </li>
            ))}
          </ul>
        )}
      </Section>

      <Section icon={Lightbulb} title="Recommendations (advisory)">
        <ul className="flex list-disc flex-col gap-1.5 pl-4">
          {assessment.recommendations.map((recommendation) => (
            <li key={recommendation.code} className="text-ink text-pretty">{recommendation.text}</li>
          ))}
        </ul>
      </Section>

      <Section icon={Info} title="Notes">
        <ul className="flex list-disc flex-col gap-1 pl-4 text-xs text-ink-muted">
          {assessment.notes.map((note) => (
            <li key={note}>{note}</li>
          ))}
          <li>{assessment.limits.pressureNote}</li>
          {latest?.recordedAt && <li>Reading age is shown for context only; it is not scored.</li>}
        </ul>
      </Section>
    </div>
  );
}
