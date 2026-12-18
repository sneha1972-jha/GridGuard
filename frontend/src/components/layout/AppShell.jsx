import { useEffect, useState } from "react";
import { X } from "lucide-react";
import { Sidebar } from "./Sidebar";
import { Topbar } from "./Topbar";
import { API_BASE_URL } from "../../services/api";

function getApiHost() {
  try {
    return new URL(API_BASE_URL).host;
  } catch {
    return API_BASE_URL;
  }
}

export function AppShell({
  activeRoute,
  pageTitle,
  loading,
  error,
  lastUpdated,
  activeAlertCount,
  onRefresh,
  children,
}) {
  const [drawerOpen, setDrawerOpen] = useState(false);

  useEffect(() => {
    if (!drawerOpen) return;
    function onKeyDown(event) {
      if (event.key === "Escape") setDrawerOpen(false);
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [drawerOpen]);

  const isLive = !error && lastUpdated !== null;
  const connection = {
    label: loading ? "Connecting..." : isLive ? "Backend online" : "Backend unreachable",
    dotClass: loading ? "bg-warn" : isLive ? "bg-ok" : "bg-crit",
    host: getApiHost(),
  };
  const badges = { activeAlerts: activeAlertCount };

  return (
    <div className="flex min-h-screen bg-workspace">
      <aside className="sticky top-0 hidden h-screen shrink-0 border-r border-navy-950 md:block md:w-[72px] lg:w-64">
        <Sidebar
          activeRoute={activeRoute}
          badges={badges}
          connection={connection}
          compact
        />
      </aside>

      {drawerOpen && (
        <div className="fixed inset-0 z-40 flex md:hidden" role="dialog" aria-modal="true" aria-label="Navigation">
          <button
            type="button"
            className="absolute inset-0 bg-navy-950/60"
            aria-label="Close navigation"
            onClick={() => setDrawerOpen(false)}
          />
          <div className="relative flex h-full w-72 max-w-[85vw] flex-col shadow-2xl">
            <Sidebar
              activeRoute={activeRoute}
              badges={badges}
              connection={connection}
              onNavigate={() => setDrawerOpen(false)}
            />
            <button
              type="button"
              onClick={() => setDrawerOpen(false)}
              className="absolute top-4 right-3 flex size-8 items-center justify-center rounded-lg text-navy-300 hover:bg-navy-800 hover:text-surface"
              aria-label="Close navigation"
            >
              <X size={18} aria-hidden="true" />
            </button>
          </div>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar
          title={pageTitle}
          onOpenMenu={() => setDrawerOpen(true)}
          onRefresh={onRefresh}
          lastUpdated={lastUpdated}
          isLive={isLive}
          activeAlertCount={activeAlertCount}
        />
        <main className="flex flex-1 flex-col px-4 py-6 md:px-6 lg:px-8 lg:py-8">
          {children}
        </main>
      </div>
    </div>
  );
}
