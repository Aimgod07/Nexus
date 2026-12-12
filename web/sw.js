const CACHE = "nexus-shell-v2";
const files = [
  "./",
  "index.html",
  "style.css",
  "icons.js",
  "content.js",
  "library.js",
  "catalog.js",
  "comparisons.js",
  "academy.js",
  "labs.js",
  "plans.js",
  "engine.js",
  "app.js",
  "study.js",
  "workspace.js",
  "terrain.webp",
  "icon.png",
  "manifest.webmanifest",
];
self.addEventListener("install", (event) =>
  event.waitUntil(
    caches
      .open(CACHE)
      .then((c) => c.addAll(files))
      .then(() => self.skipWaiting()),
  ),
);
self.addEventListener("activate", (event) =>
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((k) => k.startsWith("nexus-shell-") && k !== CACHE)
            .map((k) => caches.delete(k)),
        ),
      )
      .then(() => self.clients.claim()),
  ),
);
self.addEventListener("fetch", (event) => {
  const url = new URL(event.request.url);
  if (
    event.request.method !== "GET" ||
    url.origin !== location.origin ||
    url.pathname.startsWith("/api/")
  )
    return;
  event.respondWith(
    caches.open(CACHE).then(async (c) => {
      const cached = await c.match(event.request);
      return (
        cached ||
        fetch(event.request).catch(() =>
          event.request.mode === "navigate" ? c.match("./") : Response.error(),
        )
      );
    }),
  );
});
