/* Offline shell for the installed app. Supabase calls are never cached. */
const CACHE='trm-v2';
const SHELL=['./','./icons/favicon-64.png','./icons/apple-touch-icon.png','./index.html','./manifest.webmanifest','./js/layout-data.js','./js/reference-data.js','./js/store.js','./js/staff.js','./js/scene.js','./js/app.js','./js/entry-report.js','./js/i18n.js','./js/config.js','./js/cloud.js','./icons/icon-192.png','./icons/icon-512.png'];
const CDN=['https://cdn.jsdelivr.net/npm/three@0.128.0/','https://cdn.jsdelivr.net/npm/@supabase/supabase-js@','https://cdnjs.cloudflare.com/ajax/libs/xlsx/','https://fonts.googleapis.com/','https://fonts.gstatic.com/'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(SHELL)).then(()=>self.skipWaiting()));});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()));});
self.addEventListener('fetch',e=>{
  const req=e.request; if(req.method!=='GET') return;
  const url=req.url;
  if(url.includes('.supabase.co')) return;                                   // live data: always network
  const same=new URL(url).origin===self.location.origin;
  if(same){                                                                  // app files: network first, cache fallback
    e.respondWith(fetch(req).then(r=>{const c=r.clone();caches.open(CACHE).then(k=>k.put(req,c));return r;}).catch(()=>caches.match(req).then(r=>r||caches.match('./index.html'))));
    return;
  }
  if(CDN.some(p=>url.startsWith(p))){                                        // pinned libraries + fonts: cache first
    e.respondWith(caches.match(req).then(r=>r||fetch(req).then(n=>{const c=n.clone();caches.open(CACHE).then(k=>k.put(req,c));return n;})));
  }
});
