/* 인터넷이 되면 최신 화면, 안 되면 저장해 둔 화면. 금액이 바뀌면 다음에 열 때 바로 반영된다. */
var C='calc-d8a6e4df', F=['/calc','/calc.webmanifest','/calc-icons/192.png','/logo.png'];
self.addEventListener('install',function(e){e.waitUntil(caches.open(C).then(function(c){return c.addAll(F)}).then(function(){return self.skipWaiting()}))});
self.addEventListener('activate',function(e){e.waitUntil(caches.keys().then(function(k){return Promise.all(k.filter(function(n){return n.indexOf('calc-')===0&&n!==C}).map(function(n){return caches.delete(n)}))}).then(function(){return self.clients.claim()}))});
self.addEventListener('fetch',function(e){
  if(e.request.method!=='GET'||new URL(e.request.url).origin!==location.origin)return;
  e.respondWith(fetch(e.request,{cache:'no-cache'}).then(function(r){if(r.ok){var x=r.clone();caches.open(C).then(function(c){c.put(e.request,x)})}return r}).catch(function(){return caches.match(e.request,{ignoreSearch:true}).then(function(m){return m||(e.request.mode==='navigate'?caches.match('/calc'):Response.error())})}));
});
