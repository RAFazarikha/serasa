// Service worker: shell publik + halaman offline. API, auth, dan halaman akun TIDAK pernah di-cache.
const CACHE = "serasa-v3";
const MAX_ENTRIES = 80;

async function trim() {
  const c = await caches.open(CACHE);
  const keys = await c.keys();
  await Promise.all(keys.slice(0, Math.max(0, keys.length - MAX_ENTRIES)).map((k) => c.delete(k)));
}
const OFFLINE = "/offline";
const PRECACHE = [OFFLINE, "/icons/icon-192.png"];
// Hanya halaman publik tanpa data pribadi yang boleh disimpan untuk offline.
const CACHEABLE_PAGES = new Set(["/", "/room"]);
const STATIC = [/^\/_next\/static\//, /^\/icons\//, /^\/manifest\.webmanifest$/];

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(CACHE).then((c) => c.addAll(PRECACHE)));
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  const url = new URL(request.url);
  if (request.method !== "GET" || url.origin !== self.location.origin) return;
  if (url.pathname.startsWith("/api/") || url.pathname.startsWith("/auth/")) return;

  // Halaman: network-first. Offline → salinan halaman publik, kalau tidak ada → /offline.
  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request)
        .then((res) => {
          if (res.ok && CACHEABLE_PAGES.has(url.pathname)) {
            const copy = res.clone();
            caches.open(CACHE).then((c) => c.put(request, copy));
          }
          return res;
        })
        .catch(async () => {
          const hit = CACHEABLE_PAGES.has(url.pathname) ? await caches.match(request) : undefined;
          return hit || (await caches.match(OFFLINE)) || Response.error();
        }),
    );
    return;
  }

  // Aset statis saja: stale-while-revalidate.
  if (!STATIC.some((re) => re.test(url.pathname))) return;
  event.respondWith(
    caches.match(request).then((hit) => {
      const fresh = fetch(request).then((res) => {
        if (res.ok) {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(request, copy)).then(trim);
        }
        return res;
      });
      if (hit) {
        fresh.catch(() => {});
        return hit;
      }
      return fresh;
    }),
  );
});
