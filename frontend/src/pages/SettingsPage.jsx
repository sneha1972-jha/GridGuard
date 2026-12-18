import { Settings } from "lucide-react";
import { Panel } from "../components/ui/Panel";
import { EmptyState } from "../components/ui/StateViews";
import { API_BASE_URL } from "../services/api";
import { POLL_INTERVAL_MS } from "../hooks/useDashboardData";

export function SettingsPage() {
  return (
    <div className="flex flex-col gap-6">
      <Panel title="Connection" description="Read-only frontend configuration">
        <dl className="grid grid-cols-1 gap-4 p-5 sm:grid-cols-2">
          <div className="flex flex-col gap-1">
            <dt className="text-xs text-ink-muted">API base URL</dt>
            <dd className="break-all font-mono text-sm text-ink">{API_BASE_URL}</dd>
          </div>
          <div className="flex flex-col gap-1">
            <dt className="text-xs text-ink-muted">Refresh interval</dt>
            <dd className="font-mono text-sm text-ink tabular">{POLL_INTERVAL_MS / 1000} s</dd>
          </div>
        </dl>
      </Panel>
      <Panel title="Preferences">
        <EmptyState
          icon={Settings}
          title="Frontend preferences arrive in Phase 3"
          description="Only workstation preferences will live here. Backend settings are not exposed by the API."
        />
      </Panel>
    </div>
  );
}
