import { CheckCircle2, AlertOctagon } from "lucide-react";

export function FlashMessage({ message }) {
  if (!message) return null;
  const success = /success/i.test(message);
  const Icon = success ? CheckCircle2 : AlertOctagon;

  return (
    <p
      role="status"
      className={`flex items-start gap-2 rounded-lg px-3 py-2 text-xs leading-relaxed ${
        success ? "bg-ok-soft text-ok" : "bg-crit-soft text-crit"
      }`}
    >
      <Icon size={14} className="mt-px shrink-0" aria-hidden="true" />
      {message}
    </p>
  );
}
