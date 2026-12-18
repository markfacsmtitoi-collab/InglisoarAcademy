// Browser-native PWA installation and platform-specific fallback.
let installPrompt=null, installBusy=false, installedHere=false;
const standaloneQuery=window.matchMedia('(display-mode: standalone)');
function isInstalledApp(){return installedHere||standaloneQuery.matches||window.navigator.standalone===true}
function refreshInstallButton(){
 const button=document.getElementById('installAppButton');if(!button)return;
 const installed=isInstalledApp();
 button.disabled=installed||installBusy;
 button.querySelector('.installButtonText').textContent=installed?'Aplikasi terpasang':installBusy?'Menyiapkan…':'Download / Install App';
 const small=document.getElementById('installAppHint');
 if(small)small.textContent=installed?'Buka Inglisoar dari ikon di perangkat ini.':'Pasang langsung ke layar utama HP.';
}
window.addEventListener('beforeinstallprompt',event=>{event.preventDefault();installPrompt=event;refreshInstallButton()});
window.addEventListener('appinstalled',()=>{installedHere=true;installPrompt=null;refreshInstallButton();const dialog=document.getElementById('installGuide');if(dialog?.open){document.getElementById('installGuideTitle').textContent='Aplikasi terpasang!';document.getElementById('installGuideContent').innerHTML='<p>Inglisoar Academy kini dapat dibuka dari ikon di perangkat ini.</p>'}});
standaloneQuery.addEventListener?.('change',refreshInstallButton);
function installBanner(){return `<section class="installBanner" aria-label="Pasang aplikasi"><div class="installArt"><img src="inglisoar-icon-192.png" alt=""></div><div class="installCopy"><b>Inglisoar di HP-mu!</b><small id="installAppHint">${isInstalledApp()?'Buka Inglisoar dari ikon di perangkat ini.':'Pasang langsung ke layar utama HP.'}</small></div><button id="installAppButton" class="installButton" onclick="requestInstallApp()" ${isInstalledApp()?'disabled':''}><span aria-hidden="true">${isInstalledApp()?'✓':'⬇'}</span><span class="installButtonText">${isInstalledApp()?'Aplikasi terpasang':'Download / Install App'}</span></button></section>`}
async function requestInstallApp(){
 if(isInstalledApp()||installBusy)return;
 if(installPrompt){
   const prompt=installPrompt; installPrompt=null;installBusy=true;refreshInstallButton();
   try {await prompt.prompt();const choice=await prompt.userChoice;if(choice?.outcome!=='accepted'){showInstallGuide('Pemasangan dibatalkan. Kamu bisa memasangnya nanti melalui menu browser.');}} catch(e){showInstallGuide('Pemasangan otomatis belum tersedia. Gunakan panduan di bawah.');}
   finally{installBusy=false;refreshInstallButton()}
 }else showInstallGuide();
}
function showInstallGuide(message=''){
 const dialog=document.getElementById('installGuide');
 const ios=/iPhone|iPad|iPod/i.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
 const android=/Android/i.test(navigator.userAgent);
 const instructions=ios?'<h3>iPhone / iPad — Safari</h3><ol><li>Buka halaman ini di Safari.</li><li>Ketuk Bagikan (Share).</li><li>Pilih Tambahkan ke Layar Utama (Add to Home Screen).</li><li>Jika tersedia, aktifkan Buka sebagai App Web. Ketuk Tambah.</li></ol>':android?'<h3>Android — Chrome</h3><ol><li>Buka halaman ini di Google Chrome.</li><li>Ketuk menu ⋮ di pojok browser.</li><li>Pilih Instal aplikasi atau Tambahkan ke layar utama.</li><li>Ikuti konfirmasi pemasangan.</li></ol>':'<h3>Komputer — Chrome / Edge</h3><ol><li>Buka halaman ini di Chrome atau Edge.</li><li>Cari ikon instal di bilah alamat atau menu browser.</li><li>Pilih Instal aplikasi dan konfirmasi.</li></ol><h3>Di HP</h3><p>Android: Chrome → menu ⋮ → Instal aplikasi / Tambahkan ke layar utama. iPhone: Safari → Bagikan → Tambahkan ke Layar Utama.</p>';
 document.getElementById('installGuideTitle').textContent='Pasang Inglisoar Academy';
 document.getElementById('installGuideContent').innerHTML=(message?'<p role="status">'+message+'</p>':'')+instructions+'<p class="installNote">Jika dibuka dari WhatsApp atau aplikasi lain, buka dahulu di Chrome atau Safari. Nama menu dapat berbeda. Ini aplikasi web (PWA), bukan file APK atau aplikasi Google Play Store. Video YouTube tetap memerlukan internet.</p>';
 if(typeof dialog.showModal==='function'){if(!dialog.open)dialog.showModal()}else dialog.setAttribute('open','');
}
function closeInstallGuide(){const dialog=document.getElementById('installGuide');if(typeof dialog.close==='function')dialog.close();else dialog.removeAttribute('open')}
