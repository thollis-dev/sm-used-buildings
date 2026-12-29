const V='smb-camera-1230',F=["./", "index.html", "manifest.json", "icon-180.png", "icon-192.png", "icon-512.png", "overlays/01-front-open.webp", "overlays/02-left-front-corner.webp", "overlays/03-right-front-corner.webp", "overlays/04-back.webp", "overlays/05-inside-floor.webp", "overlays/06-inside-door-header.webp", "overlays/07-spot-on-lot.webp", "overlays/08-inside-toward-door.webp", "overlays/09-loft.webp", "overlays/10-porch.webp"];
self.addEventListener('install',e=>{e.waitUntil(caches.open(V).then(c=>c.addAll(F)).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==V).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method!=='GET'||u.origin!==location.origin)return;
 if(e.request.mode==='navigate'){e.respondWith(fetch(e.request.url,{cache:'no-cache'}).then(r=>{const c=r.clone();caches.open(V).then(x=>x.put('index.html',c));return r}).catch(()=>caches.match('index.html')));return}
 e.respondWith(caches.match(e.request).then(m=>m||fetch(e.request)))});

// Sends waiting photos and buildings when signal comes back, even with the app closed. Same steps as flush1() in index.html, one sender at a time.
const EXEC='https://script.google.com/macros/s/AKfycbzIOxy4IlcqgSHG7IM3ybvonEws4ie7gL5Ye3MnKPOFIC8SCjwO7gFnNYYdci5dKDPg8g/exec';
const db=()=>new Promise((res,rej)=>{const q=indexedDB.open('smub',1);q.onupgradeneeded=()=>{const d=q.result;d.createObjectStore('ph',{keyPath:'lid'});d.createObjectStore('ob',{keyPath:'qid'});d.createObjectStore('kv',{keyPath:'k'})};q.onsuccess=()=>res(q.result);q.onerror=()=>rej(q.error)});
const act=(d,st,mode,fn)=>new Promise((res,rej)=>{const t=d.transaction(st,mode),q=fn(t.objectStore(st));t.oncomplete=()=>res(q.result);t.onerror=()=>rej(t.error)});
const b64=async b=>{const u=new Uint8Array(await b.arrayBuffer());let s='';for(let i=0;i<u.length;i+=32768)s+=String.fromCharCode.apply(null,u.subarray(i,i+32768));return btoa(s)};
async function ask(code,op,args){const c=new AbortController(),t=setTimeout(()=>c.abort(),90000);let r;try{r=await(await fetch(EXEC,{method:'POST',body:JSON.stringify({...args,op,code}),signal:c.signal,redirect:'follow'})).json()}finally{clearTimeout(t)}if(!r||!r.ok){const e=new Error(r&&r.err||'Failed');e.said=true;throw e}return r}
async function sendAll(){const d=await db();try{const au=await act(d,'kv','readonly',o=>o.get('auth'));if(!au||!au.code)return;
 for(const p of(await act(d,'ph','readonly',o=>o.getAll())).filter(p=>!p.rid).sort((a,b)=>a.t-b.t)){const r=await ask(au.code,'photo',{b64:await b64(p.blob),mime:p.mime,name:p.name});p.rid=r.photo.id;p.rurl=r.photo.url;await act(d,'ph','readwrite',o=>o.put(p))}
 const m={};(await act(d,'ph','readonly',o=>o.getAll())).forEach(p=>{if(p.rid)m[p.lid]={id:p.rid,url:p.rurl}});const isL=v=>v&&typeof v==='object'&&typeof v.id==='string'&&v.id.startsWith('L:');
 for(const it of(await act(d,'ob','readonly',o=>o.getAll())).sort((a,b)=>a.t-b.t)){if(it.err)continue;const used=[];let left=false;
  const rec=JSON.parse(JSON.stringify(it.rec),(k,v)=>{if(!isL(v))return v;used.push(v.id);if(m[v.id])return m[v.id];left=true;return v});if(left)continue;
  const again=it.tried&&!rec._id;it.tried=1;await act(d,'ob','readwrite',o=>o.put(it));
  try{let there=false;const id=rec.shots&&(rec.shots.spot||rec.shots.front||{}).id;if(again&&id)there=(await ask(au.code,'list',{})).items.some(b=>b.shots&&((b.shots.spot||{}).id===id||(b.shots.front||{}).id===id));
   if(!there)await ask(au.code,'save',{rec,who:it.who,oldId:''})}
  catch(e){if(!e.said)throw e;it.err=e.message;await act(d,'ob','readwrite',o=>o.put(it));continue}
  await act(d,'ob','readwrite',o=>o.delete(it.qid));for(const l of used)await act(d,'ph','readwrite',o=>o.delete(l))}
 }finally{d.close();(await self.clients.matchAll()).forEach(c=>c.postMessage('sent'))}}
// a failed try is thrown on purpose: that tells the phone to try again later
self.addEventListener('sync',e=>{if(e.tag==='smub-send')e.waitUntil(self.navigator.locks?self.navigator.locks.request('smub-send',sendAll):sendAll())});
