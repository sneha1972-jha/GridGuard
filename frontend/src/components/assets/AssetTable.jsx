import { HeartPulse, Pencil, Trash2 } from "lucide-react";
import { StatusBadge } from "../ui/StatusBadge";
import { HealthBadge } from "../health/HealthBadge";
import { formatStatus } from "../../lib/status";
import { aiStatusOf, isOverTemperature, isOverVibration } from "../../lib/sensors";
import { iconButtonClass } from "../../lib/formStyles";

function LatestReading({ sensor }) {
  if (!sensor) return <span className="text-xs text-ink-subtle">No readings</span>;
  return (
    <span className="flex flex-col font-mono text-xs tabular">
      <span className={isOverTemperature(sensor) ? "text-warn" : "text-ink"}>
        {sensor.temperature ?? "N/A"} °C
      </span>
      <span className={isOverVibration(sensor) ? "text-warn" : "text-ink-muted"}>
        vib {sensor.vibration ?? "N/A"}
      </span>
    </span>
  );
}

export function AssetTable({ assets, latestByAsset, healthByAsset, editingId, onEdit, onDelete, onViewHealth }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[880px] text-left text-sm">
        <thead className="border-b border-line bg-surface-muted text-xs text-ink-muted">
          <tr>
            <th scope="col" className="px-5 py-2.5 font-medium">Asset</th>
            <th scope="col" className="px-3 py-2.5 font-medium">Type</th>
            <th scope="col" className="px-3 py-2.5 font-medium">Location</th>
            <th scope="col" className="px-3 py-2.5 font-medium">Status</th>
            <th scope="col" className="px-3 py-2.5 font-medium">Health</th>
            <th scope="col" className="px-3 py-2.5 font-medium">Latest reading</th>
            <th scope="col" className="px-3 py-2.5 font-medium">AI status</th>
            <th scope="col" className="px-5 py-2.5 text-right font-medium">
              <span className="sr-only">Actions</span>
            </th>
          </tr>
        </thead>
        <tbody className="divide-y divide-line">
          {assets.map((asset) => {
            const sensor = latestByAsset.get(asset.id);
            return (
              <tr
                key={asset.id}
                className={editingId === asset.id ? "bg-accent-soft" : "hover:bg-surface-muted"}
              >
                <td className="px-5 py-3">
                  <div className="flex flex-col">
                    <span className="font-medium text-ink">{asset.name}</span>
                    <span className="font-mono text-xs text-ink-subtle">#{asset.id}</span>
                  </div>
                </td>
                <td className="px-3 py-3 text-ink-muted">{formatStatus(asset.type)}</td>
                <td className="px-3 py-3 text-ink-muted">{asset.location}</td>
                <td className="px-3 py-3">
                  <StatusBadge status={asset.status} />
                </td>
                <td className="px-3 py-3">
                  <HealthBadge assessment={healthByAsset.get(asset.id)} />
                </td>
                <td className="px-3 py-3">
                  <LatestReading sensor={sensor} />
                </td>
                <td className="px-3 py-3">
                  {sensor ? (
                    <StatusBadge status={aiStatusOf(sensor)} />
                  ) : (
                    <span className="text-xs text-ink-subtle">-</span>
                  )}
                </td>
                <td className="px-5 py-3">
                  <div className="flex justify-end gap-1">
                    <button
                      type="button"
                      onClick={() => onViewHealth(asset.id)}
                      disabled={!healthByAsset.has(asset.id)}
                      className={`${iconButtonClass} disabled:opacity-40`}
                      title="View health details"
                      aria-label={`View health of ${asset.name}`}
                    >
                      <HeartPulse size={16} aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onEdit(asset)}
                      className={iconButtonClass}
                      title="Edit asset"
                      aria-label={`Edit ${asset.name}`}
                    >
                      <Pencil size={16} aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDelete(asset.id)}
                      className={`${iconButtonClass} hover:bg-crit-soft hover:text-crit`}
                      title="Delete asset"
                      aria-label={`Delete ${asset.name}`}
                    >
                      <Trash2 size={16} aria-hidden="true" />
                    </button>
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
