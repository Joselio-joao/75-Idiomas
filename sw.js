const CACHE_NAME = "75-idiomas-shell-v11";
const APP_SHELL = [
  "./",
  "./index.html",
  "./css/styles.css",
  "./css/mobile.css",
  "./js/app.js",
  "./js/navigation-logic.mjs",
  "./js/pwa.js",
  "./data/languages.json",
  "./data/dictionary.json",
  "./data/dictionary-candidates-1.txt",
  "./data/dictionary-candidates-2.txt",
  "./data/dictionary-candidates-3.txt",
  "./data/dictionary-candidates-4.txt",
  "./data/dictionary-candidates-5.txt",
  "./assets/75-idiomas-logo-light.svg",
  "./assets/75-idiomas-logo-dark.svg",
  "./assets/75-idiomas-mark.svg"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(APP_SHELL))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) => Promise.all(
      keys.filter((key) => key.startsWith("75-idiomas-") && key !== CACHE_NAME)
        .map((key) => caches.delete(key))
    )).then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  if (request.mode === "navigate") {
    event.respondWith(fetch(request).catch(() => caches.match("./index.html")));
    return;
  }

  event.respondWith(
    caches.match(request, { ignoreSearch: true }).then((cached) => {
      if (cached) return cached;
      return fetch(request).then((response) => {
        if (response.ok && url.origin === self.location.origin) {
          const copy = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
        }
        return response;
      });
    })
  );
});
