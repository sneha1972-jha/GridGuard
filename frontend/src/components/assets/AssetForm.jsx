import { ASSET_STATUSES, ASSET_TYPES } from "../../lib/assets";
import {
  fieldClass,
  labelClass,
  primaryButtonClass,
  secondaryButtonClass,
} from "../../lib/formStyles";
import { FlashMessage } from "../ui/FlashMessage";

export function AssetForm({
  idPrefix,
  value,
  onChange,
  onSubmit,
  onCancel,
  saving,
  submitLabel,
  savingLabel,
  message,
}) {
  const update = (field) => (event) => onChange({ ...value, [field]: event.target.value });

  return (
    <form onSubmit={onSubmit} className="flex flex-1 flex-col">
      <div className="flex flex-1 flex-col gap-4 px-5 py-5">
        <div className="flex flex-col gap-1.5">
          <label htmlFor={`${idPrefix}-name`} className={labelClass}>
            Asset name
          </label>
          <input
            id={`${idPrefix}-name`}
            required
            maxLength={100}
            className={fieldClass}
            value={value.name}
            onChange={update("name")}
            placeholder="e.g. Transformer-04"
          />
        </div>

        <div className="flex flex-col gap-1.5">
          <label htmlFor={`${idPrefix}-type`} className={labelClass}>
            Asset type
          </label>
          <select
            id={`${idPrefix}-type`}
            className={fieldClass}
            value={value.type}
            onChange={update("type")}
          >
            {ASSET_TYPES.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-col gap-1.5">
          <label htmlFor={`${idPrefix}-location`} className={labelClass}>
            Location
          </label>
          <input
            id={`${idPrefix}-location`}
            required
            className={fieldClass}
            value={value.location}
            onChange={update("location")}
            placeholder="e.g. Plant-C"
          />
        </div>

        <div className="flex flex-col gap-1.5">
          <label htmlFor={`${idPrefix}-status`} className={labelClass}>
            Status
          </label>
          <select
            id={`${idPrefix}-status`}
            className={fieldClass}
            value={value.status}
            onChange={update("status")}
          >
            {ASSET_STATUSES.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>

        <FlashMessage message={message} />
      </div>

      <div className="flex justify-end gap-2 border-t border-line bg-surface-muted px-5 py-4">
        <button type="button" onClick={onCancel} className={secondaryButtonClass}>
          Cancel
        </button>
        <button type="submit" disabled={saving} className={primaryButtonClass}>
          {saving ? savingLabel : submitLabel}
        </button>
      </div>
    </form>
  );
}
