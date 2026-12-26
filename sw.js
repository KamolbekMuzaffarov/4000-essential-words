/* Offline support. Pages, code and lessons come from the network first, so a push to GitHub shows up on the
   next open. Pictures, fonts and audio come from the cache and are refreshed in the background. */
const VERSION = "re2-v5";
const CORE = ["./", "index.html", "css/site.css", "icons/mark.svg", "manifest.webmanifest", "icons/mark-192.png",
  ...["app", "lib", "icons", "schemes", "words", "verbs", "topics", "reader", "marks", "ink", "search", "account", "config", "cloud", "vendor/firebase"].map((f) => `js/${f}.js`),
  "content/index.json", "content/search.json",
  "fonts/urbanist-latin-wght-normal.woff2", "fonts/literata-latin-wght-normal.woff2"];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(VERSION).then((c) => c.addAll(CORE.map((u) => new Request(u, { cache: "no-cache" })))).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys()
    .then((keys) => Promise.all(keys.filter((k) => /^re\d+-v/.test(k) && k !== VERSION).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});

const isMedia = (url) => /\/(images|audio|icons|fonts)\//.test(url.pathname);

self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  const photo = url.hostname === "upload.wikimedia.org" && req.mode === "cors";
  if (url.origin !== location.origin && !photo) return;
  if (req.headers.has("range")) return;                 // let the browser stream audio ranges itself

  if (photo || isMedia(url)) {
    e.respondWith(caches.open(VERSION).then(async (c) => {
      const hit = await c.match(req);
      const fresh = fetch(req).then((res) => { if (res.ok) c.put(req, res.clone()); return res; });
      if (hit) { fresh.catch(() => {}); return hit; }
      return fresh;
    }));
    return;
  }
  e.respondWith(fetch(req, { cache: "no-cache" })
    .then((res) => {
      if (res.ok) { const copy = res.clone(); caches.open(VERSION).then((c) => c.put(req, copy)); }
      return res;
    })
    .catch(() => caches.match(req, { ignoreSearch: true }).then((hit) => hit || (req.mode === "navigate" ? caches.match("index.html") : Response.error()))));
});
