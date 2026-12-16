/// <reference lib="webworker" />
/**
 * The editor's service worker (ADR 0011). The build writes it as `sw.js` with this version's id
 * and every file the build wrote, so once the editor has loaded it opens and works with no
 * network: editing, previewing in every engine, saving and exporting.
 *
 * - Install caches every file of this version. A new version then waits until the editor asks it
 *   to take over (the top bar's update notice), so an open session never mixes two builds.
 * - Activate deletes the caches of older versions.
 * - Fetch answers from this version's cache first, and every page navigation gets the editor.
 */

/** @type {ServiceWorkerGlobalScope} */
const worker = /** @type {any} */ (self);

const VERSION = "__VERSION__";
/** Paths relative to the worker's scope, filled in by the build. */
const FILES = /** @type {string[]} */ ([/* files */]);

const PREFIX = "motion-studio-";
const CACHE = `${PREFIX}${VERSION}`;
const scope = new URL(worker.registration.scope);
const PAGE = new URL("index.html", scope).href;

worker.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(CACHE)
      // Straight from the server, so the HTTP cache can't hand back an older build's file.
      .then((cache) =>
        cache.addAll(FILES.map((file) => new Request(new URL(file, scope), { cache: "reload" }))),
      ),
  );
});

worker.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const names = await caches.keys();
      await Promise.all(
        names
          .filter((name) => name.startsWith(PREFIX) && name !== CACHE)
          .map((name) => caches.delete(name)),
      );
      await worker.clients.claim();
    })(),
  );
});

worker.addEventListener("message", (event) => {
  if (event.data?.type === "skip-waiting") void worker.skipWaiting();
});

worker.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET" || new URL(request.url).origin !== scope.origin) return;
  if (new URL(request.url).pathname.startsWith("/cloud/")) return;
  event.respondWith(
    (async () => {
      const cache = await caches.open(CACHE);
      // Every cached file belongs to this build, so a request's headers (such as the Origin a
      // module script sends, which servers list in Vary) don't change which file it gets.
      const cached = await cache.match(request.mode === "navigate" ? PAGE : request, {
        ignoreVary: true,
      });
      return cached ?? fetch(request);
    })(),
  );
});
