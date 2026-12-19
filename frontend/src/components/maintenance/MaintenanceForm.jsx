import {
  fieldClass,
  labelClass,
  primaryButtonClass,
  secondaryButtonClass,
} from "../../lib/formStyles";
import { todayLocal } from "../../lib/maintenance";
import { FlashMessage } from "../ui/FlashMessage";

// Create-only form. The backend exposes no endpoint for editing an existing
// maintenance record, so only status changes and deletion happen elsewhere.
export function MaintenanceForm({ assets, value, onChange, onSubmit, onCancel, saving, message }) {
  const update = (field) => (event) => onChange({ ...value, [field]: event.target.value });
  const noAssets = assets.length === 0;

  return (
    <form onSubmit={onSubmit} className="flex flex-1 flex-col">
      <div className="flex flex-1 flex-col gap-4 px-5 py-5">
        <div className="flex flex-col gap-1.5">
          <label htmlFor="maintenance-description" className={labelClass}>
            Description
          </label>
          <textarea
            id="maintenance-description"
            required
            rows={3}
            className={`${fieldClass} resize-y`}
            value={value.description}
            onChange={update("description")}
            placeholder="e.g. Routine inspection of Transformer-03"
          />
        </div>

        <div className="flex flex-col gap-1.5">
          <label htmlFor="maintenance-date" className={labelClass}>
            Scheduled date
          </label>
          <input
            id="maintenance-date"
            type="date"
            required
            min={todayLocal()}
            className={`${fieldClass} font-mono tabular`}
            value={value.scheduledDate}
            onChange={update("scheduledDate")}
          />
        </div>

        <div className="flex flex-col gap-1.5">
          <label htmlFor="maintenance-asset" className={labelClass}>
            Asset
          </label>
          <select
            id="maintenance-asset"
            required
            disabled={noAssets}
            className={fieldClass}
            value={value.assetId}
            onChange={update("assetId")}
          >
            <option value="">Select an asset</option>
            {assets.map((asset) => (
              <option key={asset.id} value={asset.id}>
                {asset.name}
                {asset.location ? ` · ${asset.location}` : ""}
              </option>
            ))}
          </select>
          {noAssets && (
            <p className="text-xs text-ink-muted">
              Register an asset first on the{" "}
              <a href="#/assets" className="font-medium text-accent hover:text-accent-strong">
                Assets
              </a>{" "}
              page.
            </p>
          )}
        </div>

        <p className="text-xs leading-relaxed text-ink-muted">
          New records start as <span className="font-medium text-ink">Pending</span>. Existing
          records cannot be edited; you can change their status or delete them.
        </p>

        <FlashMessage message={message} />
      </div>

      <footer className="flex justify-end gap-2 border-t border-line px-5 py-4">
        <button type="button" onClick={onCancel} className={secondaryButtonClass}>
          Close
        </button>
        <button type="submit" disabled={saving || noAssets} className={primaryButtonClass}>
          {saving ? "Scheduling..." : "Schedule maintenance"}
        </button>
      </footer>
    </form>
  );
}
