/* TEXO service worker – makes the app installable and usable offline.
 * Strategy: network-first for the app's own files (so updates show immediately),
 * falling back to the cached copy when offline. API calls are never cached. */
const CACHE = "texo-learning-v5";
const SHELL = ["/", "/index.html", "/styles.css", "/data.js", "/agents.js", "/app.js", "/features.js", "/life.js", "/community.js", "/scholar.js", "/intern.js", "/skills.js", "/comm.js", "/hub.js", "/account.js", "/admin.js", "/classes.js", "/weekly.js", "/privacy.js", "/media.js",
  "/manifest.webmanifest", "/icons/icon-192.png", "/icons/icon-512.png",
  "/vendor/pdfjs/pdf.min.mjs", "/vendor/pdfjs/pdf.worker.min.mjs"];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener("fetch", e => {
  const url = new URL(e.request.url);
  if (e.request.method !== "GET" || url.origin !== location.origin || url.pathname.startsWith("/api/")) return;
  e.respondWith(
    fetch(e.request).then(res => {
      if (res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); }
      return res;
    }).catch(() => caches.match(e.request).then(hit => hit || caches.match("/index.html")))
  );
});

// Show reminder notifications even when the TEXO tab is in the background.
self.addEventListener("message", e => {
  if (e.data?.type === "notify") self.registration.showNotification(e.data.title, { body: e.data.body, icon: "/icons/icon-192.png", badge: "/icons/icon-192.png", tag: e.data.title });
});
self.addEventListener("notificationclick", e => {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: "window" }).then(list => list.length ? list[0].focus() : self.clients.openWindow("/#/reminders")));
});
