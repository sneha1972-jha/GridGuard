import { StatusBadge } from "../ui/StatusBadge";
import { aiStatusOf, formatScore } from "../../lib/sensors";

export function AssetAssessmentTable({ readings }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[640px] text-left text-sm">
        <thead className="border-b border-line bg-surface-muted text-xs text-ink-muted">
          <tr>
            <th scope="col" className="px-5 py-2.5 font-medium">Asset</th>
            <th scope="col" className="px-3 py-2.5 text-right font-medium">Temperature</th>
            <th scope="col" className="px-3 py-2.5 text-right font-medium">Vibration</th>
            <th scope="col" className="px-3 py-2.5 text-right font-medium">Pressure</th>
            <th scope="col" className="px-3 py-2.5 font-medium">Stored prediction</th>
            <th scope="col" className="px-5 py-2.5 text-right font-medium">Decision score</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-line">
          {readings.map((sensor) => {
            const status = aiStatusOf(sensor);
            return (
              <tr key={sensor.id} className="hover:bg-surface-muted">
                <td className="px-5 py-3">
                  <div className="flex flex-col">
                    <span className="font-medium text-ink">{sensor.asset?.name ?? "Unknown Asset"}</span>
                    <span className="font-mono text-xs text-ink-subtle">latest: sensor #{sensor.id}</span>
                  </div>
                </td>
                <td className="px-3 py-3 text-right font-mono text-ink tabular">
                  {sensor.temperature ?? "N/A"}
                  {sensor.temperature != null && " °C"}
                </td>
                <td className="px-3 py-3 text-right font-mono text-ink tabular">
                  {sensor.vibration ?? "N/A"}
                </td>
                <td className="px-3 py-3 text-right font-mono text-ink tabular">
                  {sensor.pressure ?? "N/A"}
                </td>
                <td className="px-3 py-3">
                  <StatusBadge status={status} />
                </td>
                <td
                  className={`px-5 py-3 text-right font-mono tabular ${
                    status === "ANOMALY" ? "font-medium text-crit" : "text-ink-muted"
                  }`}
                >
                  {formatScore(sensor.anomalyScore)}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
