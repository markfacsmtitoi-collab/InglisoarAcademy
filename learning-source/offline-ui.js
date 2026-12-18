/* User-triggered, complete offline download with a visible progress indicator. */
let offlineInfo={ready:false},offlineWorking=false,offlineMessage='',offlinePercent=0;
const offlineMode=()=>location.pathname.startsWith('/app/')?'premium':'demo';
const offlineSW='serviceWorker' in navigator;
let offlineRegistration=offlineSW?navigator.serviceWorker.getRegistration('/').then(existing=>navigator.onLine?navigator.serviceWorker.register('/sw-auth-v30.js',{scope:'/'}).catch(()=>existing):existing).catch(()=>null):Promise.resolve(null);
function offlineBanner(){
 queueMicrotask(refreshOfflineStatus);
 return '<section class="offlineBanner" aria-label="Materi offline"><div class="offlineHeader"><span class="offlineIcon" aria-hidden="true">📥</span><div><h2>Belajar tanpa internet</h2><p id="offlineDescription">Simpan materi, gambar, audio, permainan, dan latihan ke perangkat ini.</p></div></div><p id="offlineStatus" class="offlineStatus" role="status" aria-live="polite"></p><progress id="offlineProgress" max="100" value="0" hidden aria-label="Kemajuan unduhan"></progress><div class="offlineActions"><button class="primary" id="offlineSave" onclick="saveOffline()">Simpan untuk offline</button><button class="secondary" id="offlineClear" onclick="removeOffline()" hidden>Hapus unduhan</button></div><p class="offlineNote">Video YouTube dan aktivasi tetap memerlukan internet. '+(offlineMode()==='premium'?'Akses offline Premium mengikuti masa sesi (maksimal 7 hari); masuk kembali saat online untuk memperbarui. ':'')+'</p></section>';
}
function paintOffline(){
 const status=document.getElementById('offlineStatus'),button=document.getElementById('offlineSave'),clear=document.getElementById('offlineClear'),progress=document.getElementById('offlineProgress');
 if(!status||!button)return;
 const isReady=offlineInfo.ready&&(!offlineInfo.expiresAt||offlineInfo.expiresAt>Date.now());
 status.textContent=offlineMessage||(isReady?'✓ Siap digunakan offline'+(offlineInfo.expiresAt?' sampai '+new Date(offlineInfo.expiresAt).toLocaleDateString('id-ID'):'')+'.':!navigator.onLine?'Tidak ada internet. Sambungkan untuk mengunduh materi.':'Materi belum diunduh.');
 status.classList.toggle('offlineReady',isReady&&!offlineWorking);
 if(progress){progress.hidden=!offlineWorking;progress.value=offlinePercent}
 button.textContent=offlineWorking?'Mengunduh '+offlinePercent+'%…':isReady?'Perbarui materi':'Simpan untuk offline';
 button.disabled=!offlineSW||offlineWorking||!navigator.onLine;
 if(clear){clear.hidden=!isReady;clear.disabled=offlineWorking}
}
async function offlineWorker(){
 const reg=await offlineRegistration;if(!reg)throw new Error('Mode offline belum didukung browser ini. Gunakan Chrome atau Safari terbaru.');
 if(reg.update&&navigator.onLine)await reg.update().catch(()=>{});
 const pending=reg.installing||reg.waiting;
 if(pending&&pending.state!=='activated')await Promise.race([new Promise(resolve=>pending.addEventListener('statechange',()=>{if(['activated','redundant'].includes(pending.state))resolve()})),new Promise(resolve=>setTimeout(resolve,8000))]);
 const active=await Promise.race([navigator.serviceWorker.ready,new Promise((_,reject)=>setTimeout(()=>reject(new Error('Mode offline belum siap. Muat ulang halaman saat online.')),12000))]);
 return active.active||navigator.serviceWorker.controller;
}
async function sendOffline(type,receive){
 const worker=await offlineWorker();if(!worker)throw new Error('Mode offline belum siap. Muat ulang halaman.');
 const ch=new MessageChannel();let timer;
 const arm=()=>{clearTimeout(timer);timer=setTimeout(()=>{ch.port1.close();receive({type:'error',message:'Mode offline belum merespons. Muat ulang aplikasi saat online dan coba lagi.'})},30000)};arm();
 ch.port1.onmessage=e=>{clearTimeout(timer);receive(e.data);if(e.data.type!=='progress')ch.port1.close();else arm()};
 worker.postMessage({type},[ch.port2]);
}
async function refreshOfflineStatus(){
 paintOffline();if(!offlineSW||offlineWorking)return;
 try{await sendOffline('OFFLINE_STATUS',m=>{if(m.type==='status'){offlineInfo=m;paintOffline()}})}catch(e){offlineMessage=e.message;paintOffline()}
}
async function saveOffline(){
 if(offlineWorking||!navigator.onLine)return;
 offlineWorking=true;offlinePercent=0;offlineMessage='Menyiapkan paket materi…';paintOffline();
 // If the browser allows persistent storage, it reduces the chance of eviction.
 navigator.storage?.persist?.().catch(()=>{});
 try{await sendOffline('PREPARE_OFFLINE',m=>{
  if(m.type==='progress'){offlinePercent=Math.round(m.done/m.total*100);offlineMessage='Mengunduh '+m.done+' dari '+m.total+' berkas…';paintOffline();return}
  offlineWorking=false;
  if(m.type==='ready'){offlineInfo={ready:true,expiresAt:m.expiresAt,release:m.release};offlineMessage='✓ Materi lengkap tersimpan! Kamu bisa mematikan internet.'}
  else{offlineMessage=m.message||'Unduhan gagal. Coba lagi.'}
  paintOffline();refreshOfflineStatus();
 })}catch(e){offlineWorking=false;offlineMessage=e.message;paintOffline()}
}
async function removeOffline(){
 if(offlineWorking)return;
 try{await sendOffline('CLEAR_OFFLINE',()=>{offlineInfo={ready:false};offlineMessage='Unduhan offline dihapus dari perangkat ini.';paintOffline()})}catch(e){offlineMessage=e.message;paintOffline()}
}
window.addEventListener('online',()=>{offlineMessage='';refreshOfflineStatus()});
window.addEventListener('offline',()=>{offlineMessage='';paintOffline()});
document.addEventListener('submit',e=>{if(e.target.action?.endsWith('/api/logout')&&!navigator.onLine){e.preventDefault();alert('Keluar akun memerlukan internet. Untuk menghapus materi offline, pilih Hapus unduhan di Home.')}});
