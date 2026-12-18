import { StatusBadge } from "../ui/StatusBadge";
import {
  TEMPERATURE_LIMIT,
  VIBRATION_LIMIT,
  aiStatusOf,
  formatScore,
  isOverTemperature,
  isOverVibration,
} from "../../lib/sensors";

function Reading({ value, unit, over, limitLabel }) {
  return (
    <span className={`font-mono tabular ${over ? "font-medium text-warn" : "text-ink"}`}>
      {value ?? "N/A"}
      {unit && value != null && ` ${unit}`}
      {over && <span className="sr-only"> (above {limitLabel})</span>}
    </span>
  );
}

export function SensorTable({ sensors }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[720px] text-left text-sm">
        <thead className="border-b border-line bg-surface-muted text-xs text-ink-muted">
          <tr>
            <th scope="col" className="px-5 py-2.5 font-medium">Asset</th>
            <th scope="col" className="px-3 py-2.5 text-right font-medium">Temperature</th>
            <th scope="col" className="px-3 py-2.5 text-right font-medium">Vibration</th>
            <th scope="col" className="px-3 py-2.5 text-right font-medium">Pressure</th>
            <th scope="col" className="px-3 py-2.5 font-medium">AI status</th>
            <th scope="col" className="px-5 py-2.5 text-right font-medium">Anomaly score</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-line">
          {sensors.map((sensor) => (
            <tr key={sensor.id} className="hover:bg-surface-muted">
              <td className="px-5 py-3">
                <div className="flex flex-col">
                  <span className="font-medium text-ink">
                    {sensor.asset?.name ?? "Unknown Asset"}
                  </span>
                  <span className="font-mono text-xs text-ink-subtle">sensor #{sensor.id}</span>
                </div>
              </td>
              <td className="px-3 py-3 text-right">
                <Reading
                  value={sensor.temperature}
                  unit="°C"
                  over={isOverTemperature(sensor)}
                  limitLabel={`${TEMPERATURE_LIMIT} °C`}
                />
              </td>
              <td className="px-3 py-3 text-right">
                <Reading
                  value={sensor.vibration}
                  over={isOverVibration(sensor)}
                  limitLabel={`${VIBRATION_LIMIT}`}
                />
              </td>
              <td className="px-3 py-3 text-right">
                <Reading value={sensor.pressure} />
              </td>
              <td className="px-3 py-3">
                <StatusBadge status={aiStatusOf(sensor)} />
              </td>
              <td className="px-5 py-3 text-right font-mono text-ink-muted tabular">
                {formatScore(sensor.anomalyScore)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
