const CACHE_NAME = "ch-wavecandle-166b22cd3f7e";
self.addEventListener("install", (e) => {
  self.skipWaiting();
  e.waitUntil(caches.open(CACHE_NAME).then((c) => c.addAll(["./", "./index.html"])));
});
self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", (e) => {
  const url = e.request.url || "";
  if (e.request.method !== "GET" || url.includes("/gradio_api/") || url.includes("/api/") || url.includes("/ws/")) return;
  if (url.includes("/logos/")) {
    e.respondWith(
      caches.open(CACHE_NAME).then((cache) =>
        cache.match(e.request).then((cached) => {
          const net = fetch(e.request).then((resp) => { if (resp && resp.ok) cache.put(e.request, resp.clone()); return resp; });
          return cached || net;
        })
      )
    );
    return;
  }
  if (e.request.mode === "navigate" || url.endsWith("index.html") || url.endsWith("/")) {
    e.respondWith(
      caches.open(CACHE_NAME).then((cache) =>
        fetch(e.request, { cache: "no-store" })
          .then((resp) => { if (resp && resp.ok) cache.put(e.request, resp.clone()); return resp; })
          .catch(() => cache.match(e.request))
      )
    );
  }
});
