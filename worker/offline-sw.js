/* Offline package is explicitly saved on this device after online authorization. */
const RELEASE='3.7', PREFIX='inglisoar-offline-', STATE=PREFIX+'state-v1';
const ORIGIN=self.location.origin, modes=['demo','premium'];
const epoch={demo:0,premium:0}, busy={demo:false,premium:false};
const key=mode=>ORIGIN+'/_offline-state/'+mode;
const scope=mode=>mode==='premium'?'/app/':'/demo/';
const manifestURL=mode=>scope(mode)+'offline-manifest.json';
const metaStore=()=>caches.open(STATE);
async function rawState(mode){try{const res=await(await metaStore()).match(key(mode));return res?await res.json():null}catch{return null}}
async function clearMode(mode){
 epoch[mode]++;
 const store=await metaStore(),old=await rawState(mode);
 await store.delete(key(mode));
 if(old?.cache?.startsWith(PREFIX+'pack-'))await caches.delete(old.cache);
}
async function state(mode){
 const s=await rawState(mode);
 if(!s)return null;
 if(!s.cache?.startsWith(PREFIX+'pack-')||(mode==='premium'&&(!Number.isFinite(s.expiresAt)||s.expiresAt<=Date.now()))){
   await clearMode(mode);return null;
 }
 if(!(await caches.has(s.cache))){await clearMode(mode);return null}
 return s;
}
self.addEventListener('install',e=>e.waitUntil(self.skipWaiting()));
self.addEventListener('activate',e=>e.waitUntil((async()=>{
 // Retain only completed packages; remove abandoned temporary downloads.
 const keep=new Set([STATE]);
 for(const mode of modes){const s=await state(mode);if(s)keep.add(s.cache)}
 for(const name of await caches.keys())if(name.startsWith(PREFIX)&&!keep.has(name))await caches.delete(name);
 await self.clients.claim();
})()));
function post(port,message){try{port?.postMessage(message)}catch{}}
async function manifest(mode){
 const res=await fetch(new URL(manifestURL(mode),ORIGIN),{credentials:'same-origin',cache:'no-store',redirect:'error'});
 if(res.status===401||res.status===403){if(mode==='premium')await clearMode(mode);throw new Error('Akses Premium belum aktif. Masuk kembali saat online.')}
 if(!res.ok)throw new Error('Tidak dapat menyiapkan materi. Periksa internet dan coba lagi.');
 const m=await res.json();
 if(m.mode!==mode||m.release!==RELEASE||!Array.isArray(m.files)||!m.files.includes(scope(mode))||m.files.length>600)throw new Error('Ada pembaruan aplikasi. Muat ulang halaman.');
 if(mode==='premium'&&(!m.account||!Number.isFinite(m.expiresAt)||m.expiresAt<=Date.now()))throw new Error('Sesi Premium telah berakhir. Masuk kembali saat online.');
 return m;
}
const publicPaths=new Set(['/manifest-v25.webmanifest','/inglisoar-logo.webp','/inglisoar-icon-192.png','/inglisoar-icon-512.png']);
function allowedFile(mode,path){
 return typeof path==='string'&&path.startsWith('/')&&!path.includes('..')&&!path.includes('?')&&(publicPaths.has(path)||path.startsWith(scope(mode)))&&!path.endsWith('offline-manifest.json');
}
async function download(mode,port){
 if(busy[mode]){post(port,{type:'error',message:'Unduhan sedang berjalan.'});return}
 busy[mode]=true;
 let cacheName=null;
 try{
  let prev=await state(mode);
  let ticket=epoch[mode];
  const m=await manifest(mode);
  if(m.files.some(p=>!allowedFile(mode,p)))throw new Error('Paket materi tidak valid.');
  if(mode==='premium'&&prev&&prev.account!==m.account){await clearMode(mode);prev=null;ticket=epoch[mode];}
  if(ticket!==epoch[mode])throw new Error('Unduhan dibatalkan.');
  cacheName=PREFIX+'pack-'+mode+'-'+Date.now()+'-'+Math.random().toString(36).slice(2);
  const cache=await caches.open(cacheName),files=[...new Set(m.files)];let next=0,done=0;
  post(port,{type:'progress',done,total:files.length});
  async function getNext(){
   while(next<files.length){
    if(ticket!==epoch[mode])throw new Error('Unduhan dibatalkan.');
    const p=files[next++],url=new URL(p,ORIGIN);
    const res=await fetch(url,{credentials:'same-origin',cache:'no-store',redirect:'error'});
    if(!res.ok||res.status!==200)throw new Error('Materi belum lengkap. Periksa internet dan coba lagi.');
    if(mode==='premium'&&p.startsWith('/app/')&&res.headers.get('X-Inglisoar-Account')!==m.account)throw new Error('Sesi Premium berubah. Masuk kembali.');
    await cache.put(url.href,res);
    post(port,{type:'progress',done:++done,total:files.length});
   }
  }
  const results=await Promise.allSettled(Array.from({length:5},getNext));
  if(results.some(r=>r.status==='rejected'))throw results.find(r=>r.status==='rejected').reason;
  // Revalidate the account after all downloads. Logout or revocation must not finalize a package.
  const latest=await manifest(mode);
  if(ticket!==epoch[mode]||latest.account!==m.account||latest.release!==m.release)throw new Error('Sesi berubah. Unduh ulang setelah masuk.');
  const info={cache:cacheName,release:RELEASE,account:m.account||null,expiresAt:latest.expiresAt||null,savedAt:Date.now(),files:files.length};
  await(await metaStore()).put(key(mode),new Response(JSON.stringify(info),{headers:{'Content-Type':'application/json'}}));
  if(ticket!==epoch[mode]){await clearMode(mode);throw new Error('Unduhan dibatalkan.')}
  cacheName=null;
  if(prev?.cache&&prev.cache!==info.cache)await caches.delete(prev.cache);
  post(port,{type:'ready',expiresAt:info.expiresAt,release:info.release});
 }catch(e){if(cacheName)await caches.delete(cacheName);post(port,{type:'error',message:e instanceof TypeError?'Koneksi terputus atau penyimpanan tidak tersedia. Coba lagi saat online.':(e.message||'Unduhan belum selesai. Coba lagi.')})}
 finally{busy[mode]=false}
}
self.addEventListener('message',e=>{
 let sourceURL;try{sourceURL=new URL(e.source.url)}catch{return}
 if(sourceURL.origin!==ORIGIN)return;
 const mode=sourceURL.pathname.startsWith('/app/')?'premium':sourceURL.pathname.startsWith('/demo/')?'demo':null;
 if(!mode)return;
 const port=e.ports[0],type=e.data?.type;
 if(type==='PREPARE_OFFLINE')e.waitUntil(download(mode,port));
 if(type==='OFFLINE_STATUS')e.waitUntil((async()=>{const info=await state(mode);post(port,{type:'status',ready:!!info,release:info?.release||null,expiresAt:info?.expiresAt||null,busy:busy[mode]})})());
 if(type==='CLEAR_OFFLINE')e.waitUntil((async()=>{await clearMode(mode);post(port,{type:'cleared'})})());
});
function offlineNotice(message,extra=''){
 return new Response('<!doctype html><html lang="id"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Inglisoar · Offline</title><body style="margin:0;background:#e5f6fa;color:#19365d;font:18px/1.5 system-ui"><main style="max-width:440px;margin:65px auto;padding:24px;background:#fff;border-radius:22px;text-align:center"><h1 style="font-size:27px">Inglisoar Academy</h1><p>'+message+'</p><p>'+extra+'</p><a style="display:inline-block;padding:12px 18px;border-radius:14px;background:#ffd65a;color:#173454;font-weight:700" href="/">Buka aplikasi</a></main></body></html>',{status:503,headers:{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store'}});
}
async function cachedResponse(mode,req,url){
 const info=await state(mode);if(!info)return null;
 const hit=await(await caches.open(info.cache)).match(ORIGIN+url.pathname);
 if(!hit)return null;
 const range=req.headers.get('Range');
 if(range){
  const bytes=await hit.arrayBuffer(),length=bytes.byteLength;
  const m=range.match(/^bytes=(\d*)-(\d*)$/);
  if(m&&(m[1]||m[2])){
   const start=m[1]?Number(m[1]):Math.max(0,length-Number(m[2]));
   const end=m[1]&&m[2]?Math.min(Number(m[2]),length-1):length-1;
   if(start>=0&&start<=end&&start<length){
    const headers=new Headers(hit.headers);
    headers.set('Content-Range','bytes '+start+'-'+end+'/'+length);
    headers.set('Content-Length',String(end-start+1));
    headers.delete('Content-Encoding');
    return new Response(bytes.slice(start,end+1),{status:206,headers});
   }
   return new Response(null,{status:416,headers:{'Content-Range':'bytes */'+length}});
  }
 }
 return hit;
}
function offlineRedirect(path){return Response.redirect(ORIGIN+path,302)}
async function offlineFallback(req,url){
 const p=url.pathname;
 if(p==='/'&&req.mode==='navigate'){
  if(await state('premium'))return offlineRedirect('/app/');
  if(await state('demo'))return offlineRedirect('/demo/');
  return offlineNotice('Belum ada materi offline di perangkat ini. Sambungkan internet lalu pilih Simpan untuk offline di Home.');
 }
 if(p==='/app'&&req.mode==='navigate')return offlineRedirect('/app/');
 if(p==='/demo'&&req.mode==='navigate')return offlineRedirect('/demo/');
 const mode=p.startsWith('/app/')?'premium':p.startsWith('/demo/')?'demo':null;
 if(mode&&!p.endsWith('offline-manifest.json')){
  const res=await cachedResponse(mode,req,url);if(res)return res;
 }
 if(publicPaths.has(p)){
  for(const m of modes){const res=await cachedResponse(m,req,url);if(res)return res}
 }
 if(req.mode==='navigate')return offlineNotice(mode==='premium'?'Materi Premium belum tersimpan atau akses offline telah berakhir. Sambungkan internet, masuk kembali, dan simpan materi.':'Halaman ini perlu internet atau belum tersimpan.','Video YouTube, pembelian, aktivasi, dan dashboard admin selalu memerlukan internet.');
 return new Response('',{status:503,headers:{'Cache-Control':'no-store'}});
}
async function networkFirst(req,url){
 let response;try{response=await fetch(req)}catch{return offlineFallback(req,url)}
  // Never use cached Premium for an explicit server denial, guest login, or switched account.
  if(url.pathname.startsWith('/app/')){
   const old=await rawState('premium'),account=response.headers.get('X-Inglisoar-Account');
   if(response.status===401||response.status===403||(old&&account&&old.account!==account))await clearMode('premium');
  }
  if(response.headers.get('X-Inglisoar-View')==='guest')await clearMode('premium');
  return response;
}
self.addEventListener('fetch',e=>{
 const req=e.request,url=new URL(req.url);
 if(url.origin!==ORIGIN)return;
 if(req.method==='POST'&&(url.pathname==='/api/logout'||url.pathname==='/api/access')){
  e.respondWith((async()=>{await clearMode('premium');try{return await fetch(req)}catch{return offlineNotice('Permintaan masuk atau keluar akun memerlukan internet. Materi Premium offline pada perangkat ini sudah dihapus.')}})());return;
 }
 if(req.method==='GET')e.respondWith(networkFirst(req,url));
});
