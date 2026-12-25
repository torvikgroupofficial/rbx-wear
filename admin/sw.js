// Lets the panel open like an app. It always asks for the newest files first and falls back to the saved ones without internet.
const KEEP="rbx-admin-1",SHELL=["./","admin.css","admin.js","manifest.webmanifest","icon-192.png","../fonts/cinzel.woff2","../fonts/jost.woff2","../img/leather.webp"].map(p=>new URL(p,location).href);
addEventListener("install",e=>{skipWaiting();e.waitUntil(caches.open(KEEP).then(c=>c.addAll(SHELL)));});
addEventListener("activate",e=>e.waitUntil((async()=>{for(const k of await caches.keys())if(k.startsWith("rbx-admin-")&&k!==KEEP)await caches.delete(k);await clients.claim();})()));
addEventListener("fetch",e=>{
  const u=e.request.url.split(/[?#]/)[0].replace(/index\.html$/,"");
  if(e.request.method!=="GET"||!SHELL.includes(u))return;
  e.respondWith((async()=>{const c=await caches.open(KEEP);try{const r=await fetch(e.request);if(r.ok)c.put(u,r.clone());return r;}catch{return await c.match(u)||Response.error();}})());
});
/* Designed and built by Torvik Group, Karachi. https://torvikgroupofficial.github.io | (c) 2026 Torvik Group. All rights reserved. */
