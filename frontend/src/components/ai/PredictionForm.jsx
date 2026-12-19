import { Play } from "lucide-react";
import { fieldClass, labelClass, primaryButtonClass } from "../../lib/formStyles";
import { TRAINING_PRESETS, hasAllReadings } from "../../lib/ai";

const FIELDS = [
  { key: "temperature", label: "Temperature", unit: "°C" },
  { key: "vibration", label: "Vibration", unit: "" },
  { key: "pressure", label: "Pressure", unit: "" },
];

const chipClass =
  "rounded-full border border-line px-2.5 py-1 text-xs font-medium text-ink-muted hover:border-accent/40 hover:bg-accent-soft hover:text-accent-strong";

export function PredictionForm({ value, onChange, onSubmit, loading, latestReadings }) {
  const fillable = latestReadings.filter(hasAllReadings);

  function fillFromReading(event) {
    const sensor = fillable.find((s) => String(s.id) === event.target.value);
    if (!sensor) return;
    onChange({
      temperature: String(sensor.temperature),
      vibration: String(sensor.vibration),
      pressure: String(sensor.pressure),
    });
  }

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-5 p-5">
      <div className="flex flex-col gap-2">
        <span className={labelClass}>Start from</span>
        <div className="flex flex-wrap items-center gap-2">
          {TRAINING_PRESETS.map((preset) => (
            <button
              key={preset.id}
              type="button"
              className={chipClass}
              onClick={() => onChange({ ...preset.values })}
            >
              {preset.label}
            </button>
          ))}
          {fillable.length > 0 && (
            <select
              aria-label="Copy readings from an asset's latest stored reading"
              className="rounded-full border border-line bg-surface px-2.5 py-1 text-xs text-ink-muted focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20"
              value=""
              onChange={fillFromReading}
            >
              <option value="">Latest reading from asset…</option>
              {fillable.map((sensor) => (
                <option key={sensor.id} value={sensor.id}>
                  {sensor.asset?.name ?? "Unknown Asset"} · sensor #{sensor.id}
                </option>
              ))}
            </select>
          )}
        </div>
        <p className="text-xs text-ink-subtle">
          Presets use the class means of the synthetic training data.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        {FIELDS.map((field) => (
          <div key={field.key} className="flex flex-col gap-1.5">
            <label htmlFor={`ai-${field.key}`} className={labelClass}>
              {field.label}
              {field.unit && <span className="text-ink-subtle"> ({field.unit})</span>}
            </label>
            <input
              id={`ai-${field.key}`}
              type="number"
              step="any"
              required
              inputMode="decimal"
              className={`${fieldClass} font-mono tabular`}
              value={value[field.key]}
              onChange={(event) => onChange({ ...value, [field.key]: event.target.value })}
            />
          </div>
        ))}
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <button type="submit" disabled={loading} className={primaryButtonClass}>
          <Play size={16} aria-hidden="true" />
          {loading ? "Analysing..." : "Run prediction"}
        </button>
        <span className="text-xs text-ink-muted">
          Runs the model once. The result is not saved and does not create alerts.
        </span>
      </div>
    </form>
  );
}
