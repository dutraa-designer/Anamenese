self.addEventListener('install', (e)=>{
  e.waitUntil(caches.open('daga-consent-v1').then(cache => cache.addAll([
    './','index.html','app.js','manifest.webmanifest','styles.css','icon-192.png','icon-512.png'
  ])));
  self.skipWaiting();
});
self.addEventListener('activate', (e)=>{ self.clients.claim(); });
self.addEventListener('fetch', (e)=>{
  e.respondWith(caches.match(e.request).then(res => res || fetch(e.request)));
});
