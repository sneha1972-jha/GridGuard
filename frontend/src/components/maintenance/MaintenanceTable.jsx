import { Trash2 } from "lucide-react";
import { StatusBadge } from "../ui/StatusBadge";
import { formatStatus } from "../../lib/status";
import { MAINTENANCE_STATUSES, isOverdue } from "../../lib/maintenance";
import { iconButtonClass } from "../../lib/formStyles";

export function MaintenanceTable({ items, today, actionId, onStatusChange, onDelete }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[640px] text-left text-sm">
        <thead className="border-b border-line bg-surface-muted text-xs text-ink-muted">
          <tr>
            <th scope="col" className="px-5 py-2.5 font-medium">Description</th>
            <th scope="col" className="px-3 py-2.5 font-medium">Asset</th>
            <th scope="col" className="px-3 py-2.5 font-medium">Scheduled</th>
            <th scope="col" className="px-3 py-2.5 font-medium">Status</th>
            <th scope="col" className="px-5 py-2.5 text-right font-medium">
              <span className="sr-only">Actions</span>
            </th>
          </tr>
        </thead>
        <tbody className="divide-y divide-line">
          {items.map((item) => {
            const overdue = isOverdue(item, today);
            const busy = actionId === item.id;
            const knownStatus = MAINTENANCE_STATUSES.some((s) => s.value === item.status);

            return (
              <tr key={item.id} className={`hover:bg-surface-muted ${busy ? "opacity-60" : ""}`}>
                <td className="px-5 py-3">
                  <div className="flex flex-col">
                    <span className="font-medium text-ink text-pretty">{item.description}</span>
                    <span className="font-mono text-xs text-ink-subtle">record #{item.id}</span>
                  </div>
                </td>
                <td className="px-3 py-3">
                  <div className="flex flex-col">
                    <span className="text-ink">{item.asset?.name ?? "Unknown Asset"}</span>
                    {item.asset?.location && (
                      <span className="text-xs text-ink-muted">{item.asset.location}</span>
                    )}
                  </div>
                </td>
                <td className="px-3 py-3">
                  <div className="flex flex-col gap-1">
                    <span className={`font-mono tabular ${overdue ? "font-medium text-crit" : "text-ink"}`}>
                      {item.scheduledDate ?? "N/A"}
                    </span>
                    {overdue && <StatusBadge tone="crit" label="Overdue" />}
                  </div>
                </td>
                <td className="px-3 py-3">
                  <div className="flex flex-col items-start gap-1.5">
                    <StatusBadge status={item.status} />
                    <select
                      className="rounded-md border border-line-strong bg-surface px-2 py-1 text-xs text-ink focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20 disabled:opacity-60"
                      value={item.status ?? ""}
                      disabled={busy}
                      onChange={(event) => onStatusChange(item.id, event.target.value)}
                      aria-label={`Change status for ${item.description}`}
                    >
                      {!knownStatus && (
                        <option value={item.status ?? ""} disabled>
                          {formatStatus(item.status)}
                        </option>
                      )}
                      {MAINTENANCE_STATUSES.map((status) => (
                        <option key={status.value} value={status.value}>
                          {status.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </td>
                <td className="px-5 py-3 text-right">
                  <button
                    type="button"
                    onClick={() => onDelete(item.id)}
                    disabled={busy}
                    className={`${iconButtonClass} hover:text-crit`}
                    title="Delete maintenance record"
                    aria-label={`Delete ${item.description}`}
                  >
                    <Trash2 size={16} aria-hidden="true" />
                  </button>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
