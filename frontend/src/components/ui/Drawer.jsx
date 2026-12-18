import { useEffect, useId, useRef } from "react";
import { X } from "lucide-react";
import { iconButtonClass } from "../../lib/formStyles";

export function Drawer({ open, title, description, onClose, children }) {
  const panelRef = useRef(null);
  const onCloseRef = useRef(onClose);
  const titleId = useId();

  useEffect(() => {
    onCloseRef.current = onClose;
  });

  // Runs only when the drawer opens or closes, so the 5s dashboard refresh
  // never steals focus from the form.
  useEffect(() => {
    if (!open) return undefined;
    const previouslyFocused = document.activeElement;
    const firstField =
      panelRef.current?.querySelector("input, select, textarea") ??
      panelRef.current?.querySelector("button");
    firstField?.focus();

    function handleKeyDown(event) {
      if (event.key === "Escape") onCloseRef.current();
    }
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      previouslyFocused?.focus?.();
    };
  }, [open]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <button
        type="button"
        aria-label="Close panel"
        tabIndex={-1}
        onClick={() => onCloseRef.current()}
        className="absolute inset-0 bg-navy-950/40"
      />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="relative flex h-full w-full max-w-md flex-col border-l border-line bg-surface shadow-xl"
      >
        <header className="flex items-start justify-between gap-4 border-b border-line px-5 py-4">
          <div className="flex flex-col gap-0.5">
            <h2 id={titleId} className="text-base font-semibold text-ink text-balance">
              {title}
            </h2>
            {description && (
              <p className="text-xs leading-relaxed text-ink-muted text-pretty">{description}</p>
            )}
          </div>
          <button
            type="button"
            onClick={() => onCloseRef.current()}
            className={iconButtonClass}
            aria-label="Close"
          >
            <X size={18} aria-hidden="true" />
          </button>
        </header>
        <div className="flex flex-1 flex-col overflow-y-auto">{children}</div>
      </div>
    </div>
  );
}
