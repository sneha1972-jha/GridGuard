import { useEffect, useState } from "react";
import { getSensorHistory } from "../services/api";
import { POLL_INTERVAL_MS } from "./useDashboardData";

export const HISTORY_LIMIT = 50;

// Stored readings for one asset, loaded from the backend and refreshed on the
// dashboard's polling interval. Because the data lives in the database, the
// chart shows the same history after a page refresh or backend restart.
export function useSensorHistory(assetId, limit = HISTORY_LIMIT) {
  const [state, setState] = useState({ assetId: null, history: [], error: "" });

  useEffect(() => {
    if (assetId == null) return undefined;
    let cancelled = false;

    async function load() {
      try {
        const history = await getSensorHistory(assetId, limit);
        if (!cancelled) setState({ assetId, history, error: "" });
      } catch (err) {
        if (!cancelled) {
          setState((previous) => ({
            assetId,
            history: previous.assetId === assetId ? previous.history : [],
            error: err.message,
          }));
        }
      }
    }

    load();
    const interval = setInterval(load, POLL_INTERVAL_MS);
    return () => {
      cancelled = true;
      clearInterval(interval);
    };
  }, [assetId, limit]);

  const current = state.assetId === assetId;
  return {
    history: current ? state.history : [],
    error: current ? state.error : "",
    loading: assetId != null && !current,
  };
}
