/* نسخة الكاش بتتغير مع كل تحديث — والكاش القديم بيتشال لوحده */
var CACHE = "shiftbook-v4";
var ASSETS = ["./", "./index.html", "./manifest.json", "./icon-192.png", "./icon-512.png", "./icon-maskable-512.png", "./apple-touch-icon.png"];

self.addEventListener("install", function(e){
  /* كل ملف لوحده: لو واحد منهم مش موجود، التحديث مايقفش */
  e.waitUntil(
    caches.open(CACHE)
      .then(function(c){
        return Promise.all(ASSETS.map(function(a){ return c.add(a).catch(function(){}); }));
      })
      .then(function(){ return self.skipWaiting(); })
  );
});

self.addEventListener("activate", function(e){
  e.waitUntil(
    caches.keys()
      .then(function(keys){
        return Promise.all(keys.filter(function(k){ return k !== CACHE; }).map(function(k){ return caches.delete(k); }));
      })
      .then(function(){ return self.clients.claim(); })
  );
});

self.addEventListener("message", function(e){
  if (e.data && e.data.type === "SKIP_WAITING") self.skipWaiting();
});

function isPage(req, url){
  return req.mode === "navigate" || url.pathname === "/" || /\/index\.html$/.test(url.pathname);
}

self.addEventListener("fetch", function(e){
  var req = e.request;
  if (req.method !== "GET") return;
  var url = new URL(req.url);
  if (url.origin !== self.location.origin) return;       /* Supabase وغيره: مش بنلمسه */
  if (url.searchParams.has("x")) return;                  /* فحص النسخه: نتورك بس */

  if (isPage(req, url)){
    /* الصفحه نفسها: نتورك الاول دايماً، والكاش بس لو مفيش نت */
    e.respondWith(
      fetch(req, { cache: "no-store" }).then(function(r){
        var copy = r.clone();
        caches.open(CACHE).then(function(c){ c.put("./index.html", copy); });
        return r;
      }).catch(function(){ return caches.match("./index.html"); })
    );
    return;
  }

  /* باقي الملفات: من الكاش فوراً وفي نفس الوقت بنجيب الجديد ونحدّثه */
  e.respondWith(
    caches.match(req).then(function(hit){
      var net = fetch(req).then(function(r){
        if (r && r.ok){
          var copy = r.clone();
          caches.open(CACHE).then(function(c){ c.put(req, copy); });
        }
        return r;
      }).catch(function(){ return hit; });
      return hit || net;
    })
  );
});
