import { create } from "zustand";
import { flushAutosave } from "../state/persistence";

/**
 * The offline app (ADR 0011). Production builds register the service worker the build writes,
 * which keeps every file of this version so the editor opens and works with no network. A newer
 * version downloads in the background and waits; the top bar offers to reload into it.
 */
export const useOfflineStore = create<{ waiting: ServiceWorker | null }>(() => ({
  waiting: null,
}));

const HOUR_MS = 60 * 60 * 1000;

function watch(registration: ServiceWorkerRegistration) {
  // A worker that installs while another controls the page is an update. The first install has
  // no controller, and takes over the page as soon as it activates.
  const offer = (worker: ServiceWorker | null) => {
    if (worker && navigator.serviceWorker.controller) useOfflineStore.setState({ waiting: worker });
  };
  offer(registration.waiting);
  registration.addEventListener("updatefound", () => {
    const worker = registration.installing;
    worker?.addEventListener("statechange", () => {
      if (worker.state === "installed") offer(worker);
    });
  });
  // Look for a new version when the tab comes back into view, and hourly while it stays open.
  const check = () => void registration.update().catch(() => undefined);
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") check();
  });
  setInterval(check, HOUR_MS);
}

export function registerOfflineApp() {
  if (!import.meta.env.PROD || !("serviceWorker" in navigator)) return;
  navigator.serviceWorker
    .register(`${import.meta.env.BASE_URL}sw.js`, { updateViaCache: "none" })
    .then(watch)
    // Without a worker the editor still runs; it just needs the network to open next time.
    .catch((error: unknown) => console.warn("The offline app couldn't be set up.", error));
}

/** Save what's waiting, then let the new version take over and reload into it. */
export async function applyUpdate() {
  const worker = useOfflineStore.getState().waiting;
  if (!worker) return;
  await flushAutosave();
  let reloading = false;
  navigator.serviceWorker.addEventListener("controllerchange", () => {
    if (reloading) return;
    reloading = true;
    window.location.reload();
  });
  worker.postMessage({ type: "skip-waiting" });
}
