const STATIC_CACHE = "oxyain-pwa-v4";
const PAGE_CACHE = "oxyain-pages-v1";
const MODEL_CACHE = "oxyain-models-v1";
const ACTIVE_CACHES = [STATIC_CACHE, PAGE_CACHE, MODEL_CACHE];

const OFFLINE_URL = "/offline";
const PRECACHE_URLS = [
  OFFLINE_URL,
  "/icons/icon-192.png",
  "/icons/icon-512.png",
  "/icons/apple-touch-icon.png",
  "/icons/icon.svg",
];

const MAX_STATIC_ENTRIES = 60;
const MAX_PAGE_ENTRIES = 25;
const MAX_MODEL_ENTRIES = 6;

async function trimCache(cacheName, maxEntries) {
  try {
    const cache = await caches.open(cacheName);
    const keys = await cache.keys();
    if (keys.length <= maxEntries) return;
    const toDelete = keys.slice(0, keys.length - maxEntries);
    await Promise.all(toDelete.map((req) => cache.delete(req)));
  } catch {
    // Ignore storage eviction errors
  }
}

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(STATIC_CACHE)
      .then((cache) => cache.addAll(PRECACHE_URLS))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    Promise.all([
      self.registration.navigationPreload?.enable?.().catch(() => {}),
      caches
        .keys()
        .then((keys) =>
          Promise.all(
            keys
              .filter(
                (key) =>
                  (key.startsWith("oxyain-pwa-") ||
                    key.startsWith("oxyain-pages-") ||
                    key.startsWith("oxyain-models-")) &&
                  !ACTIVE_CACHES.includes(key)
              )
              .map((key) => caches.delete(key))
          )
        ),
    ]).then(() => self.clients.claim())
  );
});

self.addEventListener("message", (event) => {
  if (event.data && event.data.type === "SKIP_WAITING") {
    self.skipWaiting();
  }
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.startsWith("/api/")) return;

  const isCacheable = (res) =>
    res && res.ok && (res.type === "basic" || res.type === "cors");

  // Network-first for HTML navigations with navigation preload + bounded cache + offline fallback
  if (request.mode === "navigate") {
    event.respondWith(
      Promise.resolve(event.preloadResponse)
        .then((preload) => preload || fetch(request))
        .then((response) => {
          if (isCacheable(response)) {
            const copy = response.clone();
            caches.open(PAGE_CACHE).then(async (cache) => {
              await cache.put(request, copy);
              await trimCache(PAGE_CACHE, MAX_PAGE_ENTRIES);
            });
          }
          return response;
        })
        .catch(async () => {
          const cached = await caches.match(request);
          if (cached) return cached;
          return (await caches.match(OFFLINE_URL)) || Response.error();
        })
    );
    return;
  }

  // Dedicated bounded cache for 3D .glb models
  if (url.pathname.startsWith("/models/")) {
    event.respondWith(
      caches.open(MODEL_CACHE).then(async (cache) => {
        const cached = await cache.match(request);
        const networkFetch = fetch(request)
          .then(async (response) => {
            if (isCacheable(response)) {
              await cache.put(request, response.clone());
              await trimCache(MODEL_CACHE, MAX_MODEL_ENTRIES);
            }
            return response;
          })
          .catch(() => cached);
        return cached || networkFetch;
      })
    );
    return;
  }

  // Bounded stale-while-revalidate for static assets
  const isStaticAsset =
    url.pathname.startsWith("/_next/static/") ||
    url.pathname.startsWith("/images/") ||
    url.pathname.startsWith("/icons/") ||
    url.pathname.startsWith("/fonts/");

  if (isStaticAsset) {
    event.respondWith(
      caches.open(STATIC_CACHE).then(async (cache) => {
        const cached = await cache.match(request);
        const networkFetch = fetch(request)
          .then(async (response) => {
            if (isCacheable(response)) {
              await cache.put(request, response.clone());
              await trimCache(STATIC_CACHE, MAX_STATIC_ENTRIES);
            }
            return response;
          })
          .catch(() => cached);
        return cached || networkFetch;
      })
    );
  }
});
