import { Info } from "lucide-react";
import { LegacyAiSection, LegacyMaintenanceSection } from "../legacy/LegacySections";

import { LEGACY_ROUTE_PHASE } from "../config/legacyRoutes";

const SECTIONS = {
  ai: LegacyAiSection,
  maintenance: LegacyMaintenanceSection,
};

export function LegacyPage({ route, data }) {
  const Component = SECTIONS[route];
  const phase = LEGACY_ROUTE_PHASE[route];

  return (
    <div className="flex flex-col gap-6">
      <p className="flex items-start gap-2 rounded-card border border-accent/20 bg-accent-soft px-4 py-3 text-xs leading-relaxed text-accent-strong">
        <Info size={16} className="mt-px shrink-0" aria-hidden="true" />
        This page uses the existing GridGuard interface with full functionality. Its
        redesign is scheduled for Phase {phase}.
      </p>
      {data.loading ? (
        <p className="text-sm text-ink-muted">Loading data...</p>
      ) : (
        <Component data={data} />
      )}
    </div>
  );
}
