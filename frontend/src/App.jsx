import { useDashboardData } from "./hooks/useDashboardData";
import { useHashRoute } from "./hooks/useHashRoute";
import { DEFAULT_ROUTE, PAGE_META, ROUTE_IDS } from "./config/navigation";
import { AppShell } from "./components/layout/AppShell";
import { ErrorBanner } from "./components/ui/StateViews";
import { OverviewPage } from "./pages/OverviewPage";
import { SettingsPage } from "./pages/SettingsPage";
import { AssetsPage } from "./pages/AssetsPage";
import { SensorsPage } from "./pages/SensorsPage";
import { AlertsPage } from "./pages/AlertsPage";
import { AiAnalyticsPage } from "./pages/AiAnalyticsPage";
import { MaintenancePage } from "./pages/MaintenancePage";

function App() {
  const data = useDashboardData();
  const route = useHashRoute(ROUTE_IDS, DEFAULT_ROUTE);
  const meta = PAGE_META[route];
  const hasData =
    data.assets.length + data.sensors.length + data.alerts.length + data.maintenance.length > 0;

  let page;
  if (route === "overview") page = <OverviewPage data={data} />;
  else if (route === "assets") page = <AssetsPage data={data} />;
  else if (route === "sensors") page = <SensorsPage data={data} />;
  else if (route === "alerts") page = <AlertsPage data={data} />;
  else if (route === "ai") page = <AiAnalyticsPage data={data} />;
  else if (route === "maintenance") page = <MaintenancePage data={data} />;
  else if (route === "settings") page = <SettingsPage />;

  return (
    <AppShell
      activeRoute={route}
      pageTitle={meta.title}
      loading={data.loading}
      error={data.error}
      lastUpdated={data.lastUpdated}
      activeAlertCount={data.activeAlerts.length}
      onRefresh={data.loadDashboard}
    >
      <div className="mx-auto flex w-full max-w-7xl flex-col gap-6">
        <div className="flex flex-col gap-1">
          <h1 className="text-2xl font-semibold tracking-tight text-ink text-balance">
            {meta.title}
          </h1>
          <p className="text-sm text-ink-muted text-pretty">{meta.description}</p>
        </div>

        {data.error && (
          <ErrorBanner message={data.error} onRetry={data.loadDashboard} hasData={hasData} />
        )}

        {page}
      </div>
    </AppShell>
  );
}

export default App;
