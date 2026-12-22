'use strict';
// Only the primary game's own assets are cached. Live rankings and archived versions are never intercepted.
const CACHE='necronaut-shell-170b1';
const FILES=['/','/manifest.webmanifest','/icon-192.png','/icon-512.png','/icon-maskable.png',
 '/style.css?v=170b1','/rewards.css?v=180local','/audio.js?v=170b1','/leaderboard.js?v=170b1','/ink.js?v=170b1','/phaser.js',
 '/game.js?v=170b1','/room.js?v=170b1','/hero.js?v=170b1','/fx.js?v=170b1','/ship.js?v=170b1','/app-shell.js?v=170b1',
 '/walk.webp','/jammer.webp','/mutant.webp','/motion.webp','/bestiary.webp','/machinery.webp','/sections.webp','/miniboss.webp','/centerpieces.webp'];
const paths=new Set(FILES.map(p=>new URL(p,self.location.origin).pathname));
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(FILES))));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('necronaut-shell-')&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{
 const u=new URL(e.request.url);
 if(e.request.method!=='GET'||u.origin!==self.location.origin||!paths.has(u.pathname))return;
 // Always fetch current versions while online. Cache only successful shell responses.
 e.respondWith((async()=>{
  const c=await caches.open(CACHE);
  try{
   const result=await fetch(e.request);
   if(result.ok){try{await c.put(e.request,result.clone())}catch{}}
   return result
  }catch{
   const saved=await c.match(e.request);
   if(saved)return saved;
   return new Response('Игра требует подключения к интернету.',{status:503,headers:{'content-type':'text/plain; charset=utf-8'}});
  }
 })());
});
