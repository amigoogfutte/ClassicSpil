// Genereres af build.py – ret i sw.template.js
const VERSION='498d5111cc',CACHE='spil-'+VERSION,FILES=["./", "games.json", "index.html", "manifest.webmanifest", "version.json", "games/batteri/icon.png", "games/batteri/index.html", "games/batteri/three.js", "games/bombebo/icon.png", "games/bombebo/index.html", "games/bowling/fysik.js", "games/bowling/icon.png", "games/bowling/index.html", "games/bowling/scene.js", "games/bowling/skrift.woff2", "games/bowling/spil.js", "games/bowling/tal.woff2", "games/bowling/three.js", "games/bowling/lyd/KREDIT.txt", "games/bowling/lyd/ding0.mp3", "games/bowling/lyd/ding1.mp3", "games/bowling/lyd/ding2.mp3", "games/bowling/lyd/klap0.mp3", "games/bowling/lyd/klap1.mp3", "games/bowling/lyd/kort.json", "games/bowling/lyd/musik0.mp3", "games/bowling/lyd/musik1.mp3", "games/bowling/lyd/musik2.mp3", "games/bowling/lyd/musik3.mp3", "games/bowling/lyd/rul.mp3", "games/bowling/lyd/slag.wav", "games/bowling/lyd/snak.mp3", "games/buskoe/icon.png", "games/buskoe/index.html", "games/dam/icon.png", "games/dam/index.html", "games/flagehop/icon.png", "games/flagehop/index.html", "games/hoest/icon.png", "games/hoest/index.html", "games/isbalance/icon.png", "games/isbalance/index.html", "games/klodsfald/icon.png", "games/klodsfald/index.html", "games/kvist/icon.png", "games/kvist/index.html", "games/ludo/icon.png", "games/ludo/index.html", "games/mahjong/icon.png", "games/mahjong/index.html", "games/millemus/icon.png", "games/millemus/index.html", "games/moelle/icon.png", "games/moelle/index.html", "games/pjokker/icon.png", "games/pjokker/index.html", "games/rumvagt/icon.png", "games/rumvagt/index.html", "games/skak/icon.png", "games/skak/index.html", "games/skub/icon.png", "games/skub/index.html", "games/slikstorm/icon.png", "games/slikstorm/index.html", "games/stogsloeber/icon.png", "games/stogsloeber/index.html", "games/stormfalk/icon.png", "games/stormfalk/index.html", "games/viggo/icon.png", "games/viggo/index.html", "icons/icon-180.png", "icons/icon-192.png", "icons/icon-512.png", "version.json"];
self.addEventListener('install',e=>{
  e.waitUntil(caches.open(CACHE).then(c=>Promise.all(FILES.map(f=>fetch(new Request(f,{cache:'reload'})).then(r=>{if(r.ok)return c.put(f,r)}).catch(()=>{})))).then(()=>self.skipWaiting()));
});
self.addEventListener('activate',e=>{
  e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(n=>n.startsWith('spil-')&&n!==CACHE).map(n=>caches.delete(n)))).then(()=>self.clients.claim()));
});
self.addEventListener('fetch',e=>{
  const req=e.request;if(req.method!=='GET'||new URL(req.url).origin!==location.origin)return;
  e.respondWith(caches.open(CACHE).then(async c=>{
    const u=new URL(req.url);u.search='';u.hash='';
    const hit=await c.match(req,{ignoreSearch:true})||(u.pathname.endsWith('/')?await c.match(u.href+'index.html'):null);
    if(hit)return hit;
    try{const r=await fetch(req);if(r.ok)c.put(req,r.clone());return r}
    catch(err){return (await c.match(new URL('./',self.registration.scope).href))||Response.error()}
  }));
});
