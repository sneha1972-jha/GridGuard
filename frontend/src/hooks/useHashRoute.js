import { useSyncExternalStore } from "react";

function subscribe(callback) {
  window.addEventListener("hashchange", callback);
  return () => window.removeEventListener("hashchange", callback);
}

function getHash() {
  return window.location.hash.replace(/^#\/?/, "");
}

export function useHashRoute(validRoutes, fallback) {
  const hash = useSyncExternalStore(subscribe, getHash, () => "");
  return validRoutes.includes(hash) ? hash : fallback;
}
