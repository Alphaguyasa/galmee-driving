/* Galmee Driving School service worker: offline shell.
 * - Static build assets: cache first (file names are content-hashed).
 * - Page navigations: network first, then the cached copy, then /offline.
 * - Supabase/API calls are never cached here; offline writes go through the offline queue.
 * - "warm" message: while online, the app asks for the board, today's schedule, the exams
 *   list and the cards of the students on today's schedule (and the scripts they load) to be
 *   cached, so the desk can open a student and take a payment after a cold start with no network.
 * - "forget-pages" message (logout): every cached page is removed, so the next login on a
 *   shared phone never sees the previous school's students.
 */
const VERSION = "v1";
const SHELL_CACHE = `galmee-shell-${VERSION}`;
const PAGE_CACHE = `galmee-pages-${VERSION}`;
const PRECACHE = ["/offline", "/manifest.webmanifest", "/icons/icon-192.png", "/icons/icon-512.png"];

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(SHELL_CACHE).then((cache) => cache.addAll(PRECACHE)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => ![SHELL_CACHE, PAGE_CACHE].includes(k)).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

// Same values as src/lib/page-cache.ts (checked by its test).
const WARM_PATHS = ["/","/schedule","/exams"];
const WARM_STUDENT_LIMIT = 30;
const STUDENT_LINK = /\/students\/([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})(?![0-9a-f\/-])/g;
const ASSET_RE = /\/_next\/static\/[^"'\s)\\]+/g;

function studentLinks(html) {
  const seen = new Set();
  for (const m of html.matchAll(STUDENT_LINK)) {
    seen.add("/students/" + m[1]);
    if (seen.size >= WARM_STUDENT_LIMIT) break;
  }
  return [...seen];
}

/** Content-hashed script and style files referenced by a page, so it can start offline. */
async function cacheAssets(html) {
  const shell = await caches.open(SHELL_CACHE);
  await Promise.all(
    [...new Set(html.match(ASSET_RE) || [])].map(async (path) => {
      if (await shell.match(path)) return;
      const res = await fetch(path);
      if (res.ok) await shell.put(path, res);
    }),
  );
}

/** Fetches and keeps one page; returns its HTML, or null when logged out or on an error. */
async function warm(path) {
  const res = await fetch(path, { credentials: "same-origin", redirect: "follow" });
  if (!res.ok || res.redirected || !(res.headers.get("content-type") || "").includes("text/html")) return null;
  const html = await res.clone().text();
  await (await caches.open(PAGE_CACHE)).put(path, res);
  await cacheAssets(html);
  return html;
}

async function warmAll() {
  const pages = await Promise.all(WARM_PATHS.map((p) => warm(p).catch(() => null)));
  const schedule = pages[WARM_PATHS.indexOf("/schedule")];
  if (!schedule) return;
  for (const path of studentLinks(schedule)) await warm(path).catch(() => null);
}

self.addEventListener("message", (event) => {
  if (event.origin && event.origin !== self.location.origin) return;
  const type = event.data && event.data.type;
  if (type === "warm") event.waitUntil(warmAll());
  else if (type === "forget-pages") event.waitUntil(caches.delete(PAGE_CACHE));
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  if (url.pathname.startsWith("/_next/static/") || url.pathname.startsWith("/icons/")) {
    event.respondWith(
      caches.match(request).then(
        (hit) =>
          hit ||
          fetch(request).then((res) => {
            if (res.ok) {
              const copy = res.clone();
              caches.open(SHELL_CACHE).then((c) => c.put(request, copy));
            }
            return res;
          }),
      ),
    );
    return;
  }

  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request)
        .then((res) => {
          if (res.ok && !res.redirected) {
            const copy = res.clone();
            caches.open(PAGE_CACHE).then((c) => c.put(request, copy));
          }
          return res;
        })
        .catch(async () => (await caches.match(request)) || (await caches.match("/offline")) || Response.error()),
    );
  }
});
