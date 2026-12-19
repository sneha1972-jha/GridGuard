import { AlertOctagon, FlaskConical } from "lucide-react";
import { StatusBadge } from "../ui/StatusBadge";
import { EmptyState } from "../ui/StateViews";
import { SCORE_EXPLANATION } from "../../lib/ai";

function Reading({ label, value, unit }) {
  return (
    <div className="flex flex-col gap-0.5">
      <dt className="text-xs text-ink-muted">{label}</dt>
      <dd className="font-mono text-sm text-ink tabular">
        {value}
        {unit && ` ${unit}`}
      </dd>
    </div>
  );
}

export function PredictionResult({ result, error, loading }) {
  if (error) {
    return (
      <div role="alert" className="flex items-start gap-3 rounded-lg border border-crit/25 bg-crit-soft p-4">
        <AlertOctagon size={18} className="mt-0.5 shrink-0 text-crit" aria-hidden="true" />
        <div className="flex flex-col gap-1">
          <p className="text-sm font-semibold text-crit">Prediction failed</p>
          <p className="text-xs leading-relaxed text-ink-muted">
            <span className="font-mono">{error}</span>. The backend forwards predictions to the GridGuard ML service. Check that the ML
            service is running on port 8000 and the backend on port 8080, then try again.
          </p>
        </div>
      </div>
    );
  }

  if (!result) {
    return (
      <div className="rounded-lg border border-dashed border-line-strong">
        <EmptyState
          icon={FlaskConical}
          title={loading ? "Running prediction..." : "No manual prediction yet"}
          description="Enter readings and run the model to see its classification here."
        />
      </div>
    );
  }

  const isAnomaly = result.prediction === "ANOMALY";

  return (
    <div
      aria-live="polite"
      className={`flex flex-col gap-4 rounded-lg border p-4 ${
        isAnomaly ? "border-crit/30 bg-crit-soft/50" : "border-ok/30 bg-ok-soft/50"
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-medium uppercase tracking-wider text-ink-muted">
          Manual prediction result
        </span>
        <StatusBadge tone="neutral" label="Not saved" />
      </div>

      <div className="grid grid-cols-2 items-end gap-4">
        <div className="flex flex-col gap-1">
          <span className="text-xs text-ink-muted">Classification</span>
          <span className={`text-xl font-semibold ${isAnomaly ? "text-crit" : "text-ok"}`}>
            {result.prediction}
          </span>
        </div>
        <div className="flex flex-col items-end gap-1">
          <span className="text-xs text-ink-muted">Decision score</span>
          <span className="font-mono text-xl font-medium text-ink tabular">
            {result.anomaly_score}
          </span>
        </div>
      </div>

      <p className="text-xs leading-relaxed text-ink-muted">{SCORE_EXPLANATION}</p>

      <dl className="grid grid-cols-3 gap-3 border-t border-line pt-3">
        <Reading label="Temperature" value={result.temperature} unit="°C" />
        <Reading label="Vibration" value={result.vibration} />
        <Reading label="Pressure" value={result.pressure} />
      </dl>
    </div>
  );
}
