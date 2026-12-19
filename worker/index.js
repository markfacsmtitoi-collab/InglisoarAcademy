const ACTIVATION_NO_EXPIRY=253402300799000;
const DAY=86400000,COOKIE='__Host-inglisoar_session',encoder=new TextEncoder();
const now=()=>Date.now();
const randomHex=(size=32)=>Array.from(crypto.getRandomValues(new Uint8Array(size)),x=>x.toString(16).padStart(2,'0')).join('');
async function sha(s){return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',encoder.encode(s))),x=>x.toString(16).padStart(2,'0')).join('')}
const htmlHeaders={'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Referrer-Policy':'same-origin'};
const html=(body,status=200,headers={})=>new Response(body,{status,headers:{...htmlHeaders,...headers}});
const redirect=(url,headers={})=>new Response(null,{status:303,headers:{Location:url,'Cache-Control':'no-store',...headers}});
const deny=(status=403)=>new Response('Akses ditolak',{status,headers:{'Cache-Control':'no-store','Content-Type':'text/plain; charset=utf-8'}});
const cookie=(token,age=604800)=>COOKIE+'='+token+'; Path=/; Secure; HttpOnly; SameSite=Lax; Max-Age='+age;
const escapeHtml = (s = '') => String(s ?? '').replace(/[&<>"']/g, (c) => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
}[c]));

function page(title, body) {
  return `<!doctype html><html lang="id"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${escapeHtml(title)}</title></head><body>${body}</body></html>`;
}
const dateText=n=>n?new Intl.DateTimeFormat('id-ID',{dateStyle:'medium',timeStyle:'short',timeZone:'Asia/Jakarta'}).format(new Date(n)):'—';
function authPage(mode='login',message='',isError=true){
return page('Masuk Premium',`<div class="hero"><section class="welcome"><span class="tag">Belajar sambil bermain</span><h1>Fun and Easy English Learning for Kids!</h1><p>Learn, Play, Speak &amp; Explore English!</p><alt="Anak-anak belajar dan membaca bersama"><a class="btn" href="/demo/">Coba gratis · Numbers</a><p class="muted">Belajar angka, bermain matching game, latihan worksheet, dan kuis gratis.</p></section><section class="panel"><span class="tag green">E-book + Akses Premium</span><h2 style="margin-top:14px">Selamat datang!</h2><p>Masukkan nama orang tua atau guru dan kode dari admin untuk membuka semua materi.</p>${message?`<div role="alert" class="${isError?'error':'success'}">${escapeHtml(message)}</div>`:''}<form method="post" action="/api/access"><label for="name">Nama pembeli (orang tua / guru)</label><input id="name" name="name" autocomplete="name" minlength="2" maxlength="100" required placeholder="Nama lengkap"><label for="code">Kode aktivasi</label><input id="code" name="code" type="password" autocomplete="off" autocapitalize="characters" spellcheck="false" maxlength="80" required placeholder="ING-..."><p class="muted">Gunakan nama dan kode yang sama saat masuk kembali. Nama dan waktu login tersimpan untuk pengelolaan akses. Jangan masukkan data pribadi anak.</p><button class="btn primary wide" type="submit">Masuk / aktifkan Premium</button></form><a class="btn wide" href="/buy">Beli E-book + Premium · Rp65.000</a><p class="muted">Belum punya atau lupa kode? <a href="https://wa.me/6282182450779" rel="noopener">Hubungi admin</a>.</p></section></div>`);
}
function checkoutPage(env){
const account=String(env.PAYMENT_ACCOUNT||'').trim(),holder=String(env.PAYMENT_HOLDER||'').trim();
const wa='https://wa.me/6282182450779?text='+encodeURIComponent('Halo admin Inglisoar Academy, saya ingin konfirmasi pembayaran Premium Rp65.000. Nama pembeli: ');
return page('Beli Premium',`<div class="hero"><section class="welcome"><span class="tag green">Inglisoar Academy Premium</span><h1>Ayo belajar tanpa batas!</h1>"<alt="Anak-anak belajar bersama"><h2>Rp65.000</h2><p>E-book lengkap 60 halaman + akses semua tema, kosakata dengan audio, permainan, worksheet, writing fun, video dan kuis.</p><a href="/demo/" class="btn secondary">Coba demo gratis</a></section><section class="panel"><h2>Pembayaran Premium</h2><p>Pembayaran melalui transfer bank. Kamu dapat menggunakan aplikasi bank atau layanan transfer yang mendukung SeaBank.</p><div class="stat" style="background:#eff8fb"><b style="font-size:26px">SeaBank</b><label for="rekening">Nomor rekening tujuan</label>${account?`<input id="rekening" readonly value="${escapeHtml(account)}" aria-label="Nomor rekening SeaBank"><button class="secondary wide" id="copyAccount" type="button">Salin nomor rekening</button>`: '<p>Hubungi admin untuk mendapatkan rekening pembayaran.</p>'}${holder?`<p>Atas nama: <strong>${escapeHtml(holder)}</strong></p>`:'<p class="muted">Konfirmasikan nama pemilik rekening kepada admin sebelum transfer.</p>'}<label>Jumlah transfer</label><b style="font-size:30px">Rp65.000</b></div><ol><li>Transfer Rp65.000 ke rekening di atas setelah mencocokkan nama penerima.</li><li>Konfirmasi pembayaran melalui WhatsApp. Bila mengirim bukti, tutupi saldo dan informasi rekening pribadi yang tidak diperlukan.</li><li>Admin memeriksa dana masuk, lalu mengirim kode aktivasi Premium ke kamu.</li></ol><a class="btn primary wide" href="${escapeHtml(wa)}" target="_blank" rel="noopener noreferrer">Konfirmasi pembayaran via WhatsApp</a><a class="btn secondary wide" href="/">Sudah punya kode? Masuk</a><p class="muted">Pembayaran belum otomatis terverifikasi. Jangan pernah memberikan PIN atau OTP kepada admin.</p></section></div><script>const copy=document.getElementById('copyAccount');if(copy)copy.addEventListener('click',async()=>{const input=document.getElementById('rekening');try{await navigator.clipboard.writeText(input.value);copy.textContent='Nomor disalin';}catch{input.select();copy.textContent='Salin nomor yang dipilih';}});</script>`);
}
function adminLogin(wrong=false){return page('Admin',`<section class="panel" style="max-width:540px;margin:auto"><h2>Dashboard pemilik</h2><p>${wrong?'Akun ChatGPT ini tidak memiliki izin admin. Gunakan akun pemilik yang telah didaftarkan.':'Masuk menggunakan akun ChatGPT pemilik Inglisoar Academy.'}</p><a class="btn primary" target="_top" href="/signin-with-chatgpt?return_to=%2Fadmin">Masuk dengan ChatGPT</a><p><a href="/">Kembali ke halaman belajar</a></p></section>`);}
function adminPage(users,codes,counts,note='',newCode=''){
const form=(action,field,value,label,kind='secondary')=>`<form method="post" action="/api/admin/${action}"><input type="hidden" name="${field}" value="${escapeHtml(value)}"><button type="submit" class="${kind}">${label}</button></form>`;
return page('Dashboard Admin',`<section class="panel"><span class="tag green">Pemilik terverifikasi</span><h1>Dashboard Inglisoar Academy</h1><p>Kelola akun Premium, aktivitas login dan kode akses pembeli.</p><div class="links"><a class="btn secondary" href="/app/">Lihat aplikasi Premium</a><a href="/">Halaman utama</a><a target="_top" href="/signout-with-chatgpt?return_to=%2F">Keluar admin</a></div>${note?`<div class="success">${escapeHtml(note)}</div>`:''}${newCode?`<div class="success">Salin kode berikut sekarang dan kirim hanya kepada pembeli yang bersangkutan. Kode tidak dapat ditampilkan lagi setelah halaman ditutup.<code>${escapeHtml(newCode)}</code><button class="secondary copy-code" type="button" data-copy-code="${escapeHtml(newCode)}">Salin kode</button></div>`:''}</section><div class="stats"><div class="stat">Total akun Premium<b>${counts.total}</b></div><div class="stat">Akun aktif<b>${counts.active}</b></div><div class="stat">Login berhasil<b>${counts.logins}</b></div><div class="stat">Kode siap dipakai<b>${counts.available}</b></div></div><section class="panel"><h2>Kode aktivasi</h2><p>Buat satu kode untuk satu pembeli. Kode yang belum diklaim tidak memiliki masa kedaluwarsa. Setelah diklaim, kode hanya dapat digunakan atas nama pembeli yang sama.</p><form method="post" action="/api/admin/code"><button class="primary" type="submit">+ Buat kode aktivasi</button></form><div class="section"><label for="codeSearch">Cari kode, nomor urut, ID, atau nama pembeli</label><input id="codeSearch" type="search" placeholder="Cari kode..."><p class="muted">Salin satu kode untuk setiap pembayaran yang sudah diverifikasi. Menyalin kode tidak mengaktifkannya. Tandai pembeli di daftar pribadi agar tidak mengirim kode yang sama dua kali.</p><label for="codeStatus">Filter status kode</label><select id="codeStatus"><option value="">Semua kode</option><option value="available">Tersedia</option><option value="used">Sudah digunakan</option><option value="revoked">Dicabut</option><option value="replacement">Kode pengganti</option></select><p class="muted"><span class="code-status status-available">Tersedia</span> &nbsp; <span class="code-status status-used">Sudah digunakan</span></p><p class="muted" id="codeFilterCount" aria-live="polite"></p></div><div class="tablewrap section"><table id="codeTable"><thead><tr><th>Kode aktivasi</th><th>Status</th><th>Pembeli</th><th>Aksi</th></tr></thead><tbody>${codes.length?codes.map(c=>`<tr data-status="${c.revoked?'revoked':c.used_at?'used':c.used_by?'replacement':'available'}"><td><span class="muted">${c.sequence?'#'+String(c.sequence).padStart(3,'0')+' · ':''}ID ${escapeHtml(c.code_hash.slice(0,10))}</span>${c.copyCode?`<code style="font-size:14px;overflow-wrap:anywhere;white-space:normal">${escapeHtml(c.copyCode)}</code><button class="secondary copy-code" type="button" data-copy-code="${escapeHtml(c.copyCode)}">Salin kode</button>`:''}</td><td><span class="code-status status-${c.revoked?'revoked':c.used_at?'used':c.used_by?'replacement':'available'}">${c.revoked?'Dicabut':c.used_at?'Sudah digunakan':c.used_by?'Kode pengganti':'Tersedia'}</span></td><td>${escapeHtml(c.buyer_name||'—')}</td><td>${!c.used_by&&!c.revoked?form('revoke','hash',c.code_hash,'Cabut','danger'):'—'}</td></tr>`).join(''):'<tr><td colspan="4">Belum ada kode.</td></tr>'}</tbody></table></div></section><section class="panel section"><h2>Pengguna terdaftar</h2><p>Menampilkan hingga 500 akun terbaru dan login terakhir (WIB). Pembeli hanya memasukkan nama dan kode.</p><div class="tablewrap"><table><thead><tr><th>Nama</th><th>Daftar</th><th>Login terakhir</th><th>Jumlah login</th><th>Status</th><th>Aksi</th></tr></thead><tbody>${users.length?users.map(u=>`<tr><td>${escapeHtml(u.name)}</td><td>${dateText(u.created_at)}</td><td>${dateText(u.last_login)}</td><td>${u.login_count}</td><td>${u.active?'Aktif':'Nonaktif'}</td><td>${form('toggle','id',u.id,u.active?'Nonaktifkan':'Aktifkan',u.active?'danger':'secondary')}${u.active?form('reset-code','id',u.id,'Ganti kode'):''}</td></tr>`).join(''):'<tr><td colspan="6">Belum ada pengguna terdaftar.</td></tr>'}</tbody></table></div><p class="muted">Kode pengganti berlaku sampai dipakai pertama kali. Kode lama dan sesi lama langsung dicabut. Pastikan kode diberikan hanya kepada pembeli yang benar.</p></section><script>
(function(){const search=document.getElementById('codeSearch'),status=document.getElementById('codeStatus'),count=document.getElementById('codeFilterCount'),rows=[...document.querySelectorAll('#codeTable tbody tr')];function apply(){const q=search.value.trim().toLowerCase();let shown=0;for(const row of rows){if(!row.hasAttribute('data-status'))continue;const show=(!status.value||row.dataset.status===status.value)&&(!q||row.textContent.toLowerCase().includes(q));row.hidden=!show;if(show)shown++}count.textContent=shown+' kode ditampilkan';}search.addEventListener('input',apply);status.addEventListener('change',apply);apply();document.addEventListener('click',async e=>{const b=e.target.closest('button[data-copy-code]');if(!b)return;let ok=false;try{await navigator.clipboard.writeText(b.dataset.copyCode);ok=true}catch{const t=document.createElement('textarea');t.value=b.dataset.copyCode;t.style.position='fixed';t.style.opacity='0';document.body.append(t);t.select();try{ok=document.execCommand('copy')}catch{}t.remove()}b.textContent=ok?'Tersalin ✓':'Gagal menyalin — tekan lagi';if(ok){b.setAttribute('aria-label','Kode berhasil disalin');setTimeout(()=>{b.textContent='Salin lagi';b.setAttribute('aria-label','Salin kode lagi')},1800)}})})();
</script>`);
}
function ebookPage(){return page('E-book lengkap',`<section class="panel" style="padding:18px;max-width:1000px;margin:auto"><div class="links"><a class="btn secondary" href="/app/">Kembali ke aplikasi</a><span class="tag green">Premium</span></div><h1 style="font-size:clamp(23px,4vw,33px);margin:18px 0 5px">Fun and Easy English Learning Activities for Kids</h1><p>Voleta English Course · 60 halaman</p><div class="links"><a class="btn secondary" href="/app/reader/english-kids.pdf" target="_blank" rel="noopener">Buka PDF</a><a class="btn" href="/app/reader/english-kids.pdf" download="Fun and Easy English Learning Activities for Kids.pdf">Unduh PDF</a></div><div style="margin:18px 0 8px;display:flex;flex-wrap:wrap;gap:8px;align-items:center"><button id="prevPage" class="secondary" aria-label="Halaman sebelumnya">Sebelumnya</button><div style="display:flex;align-items:center;gap:6px"><input type="number" id="pageNum" aria-label="Nomor halaman" min="1" max="60" style="width:70px" value="1"><span>/ <span id="totalPages">60</span></span></div><button id="nextPage" class="secondary" aria-label="Halaman berikutnya">Berikutnya</button><button class="secondary" id="zoomOut" aria-label="Perkecil">−</button><button class="secondary" id="zoomIn" aria-label="Perbesar">+</button><select id="jumpChapter" aria-label="Pilih bab" style="max-width:230px;padding:10px"><option value="">Lompat ke bab</option><option value="1">Cover</option><option value="8">Listening Audio Library</option><option value="9">1. Numbers</option><option value="12">2. Colors</option><option value="15">3. Animals</option><option value="18">4. Vegetables</option><option value="21">5. Fruits</option><option value="24">6. Family Members</option><option value="27">7. Body Parts</option><option value="30">8. Daily Activities</option><option value="33">9. Classroom Objects</option><option value="60">Bonus Bingo &amp; Stickers</option></select></div><p id="readerStatus" aria-live="polite" style="margin:8px 0;font-size:14px">Memuat e-book… Jika tidak terbuka, gunakan Buka PDF atau Unduh PDF.</p><div id="readingViewport" style="overflow:auto;background:#e6edf5;padding:10px;min-height:220px;border-radius:15px"><div id="pageHolder" style="position:relative;width:max-content;margin:0 auto"><canvas id="pdfPage" role="img" aria-label="Halaman e-book" style="display:block;background:white"></canvas><div id="pageLinks" style="position:absolute;inset:0"></div></div></div><p class="muted">Tautan dan QR di e-book dapat dibuka sesuai layanan sumbernya. Harap dampingi anak saat membuka video.</p></section><style>#pageLinks a{position:absolute;display:block;border:1px solid transparent}#pageLinks a:focus-visible,#pageLinks a:hover{border:2px solid #2874ac;background:#70b6ec22}#pdfPage{max-width:none}#readingViewport{max-height:82vh}#pageNum{padding:9px}#pageNum::-webkit-inner-spin-button{opacity:1}</style><script type="module" src="/app/reader/reader.mjs"></script><noscript><p>Aktifkan JavaScript untuk membaca di browser, atau gunakan Buka PDF.</p></noscript>`);}
function isAdmin(req,env){return !!env.ADMIN_EMAIL&&!!req.headers.get('oai-authenticated-user-id')&&req.headers.get('oai-authenticated-user-email')?.trim().toLowerCase()===env.ADMIN_EMAIL.trim().toLowerCase()}
function sessionToken(req){const t=req.headers.get('cookie')?.split(';').map(s=>s.trim()).find(s=>s.startsWith(COOKIE+'='))?.slice(COOKIE.length+1);return /^[a-f0-9]{64}$/.test(t||'')?t:null}
async function getUser(req,env){const token=sessionToken(req);if(!token)return null;return env.DB.prepare('SELECT u.id,u.name,s.expires_at AS session_expires_at FROM sessions s JOIN users u ON u.id=s.user_id WHERE s.token_hash=? AND s.expires_at>? AND u.active=1').bind(await sha(token),now()).first()}
async function issueSession(env,id,codeHash){
const t=randomHex(),ts=now(),tokenHash=await sha(t);
const result=await env.DB.batch([
env.DB.prepare('DELETE FROM sessions WHERE expires_at<=?').bind(ts),
env.DB.prepare('INSERT INTO sessions (token_hash,user_id,expires_at) SELECT ?,?,? FROM activation_codes c JOIN users u ON u.id=c.used_by WHERE c.code_hash=? AND c.used_by=? AND c.revoked=0 AND c.used_at IS NOT NULL AND u.active=1').bind(tokenHash,id,ts+7*DAY,codeHash,id),
env.DB.prepare('UPDATE users SET last_login=? WHERE id=? AND EXISTS(SELECT 1 FROM sessions WHERE token_hash=?)').bind(ts,id,tokenHash),
env.DB.prepare('INSERT INTO login_events(user_id,created_at) SELECT ?,? FROM sessions WHERE token_hash=?').bind(id,ts,tokenHash)]);
return result[1].meta.changes===1?redirect('/app/',{'Set-Cookie':cookie(t)}):fail('login','Kode aktivasi tidak berlaku atau akun belum aktif.',401);
}
async function throttle(env,key,limit){const hashed=await sha(env.PASSWORD_PEPPER+'|'+key),window=Math.floor(now()/900000)*900000;const r=await env.DB.prepare('INSERT INTO auth_limits(key,window_start,count) VALUES(?,?,1) ON CONFLICT(key) DO UPDATE SET count=CASE WHEN auth_limits.window_start=excluded.window_start THEN auth_limits.count+1 ELSE 1 END,window_start=excluded.window_start RETURNING count').bind(hashed,window).first();return r.count<=limit}
const normalizeName=s=>String(s||'').normalize('NFC').trim().replace(/\s+/g,' ');
const normalizeCode=s=>String(s||'').trim().toUpperCase().replace(/\s/g,'');
function fail(mode,msg,status=400){return html(authPage(mode,msg),status)}
async function dashboard(env,note='',code=''){
const [users,codes,counts]=await Promise.all([env.DB.prepare('SELECT u.id,u.name,u.active,u.created_at,u.last_login,(SELECT COUNT(*) FROM login_events l WHERE l.user_id=u.id) login_count FROM users u ORDER BY u.created_at DESC LIMIT 500').all(),env.DB.prepare('SELECT c.*,u.name buyer_name FROM activation_codes c LEFT JOIN users u ON u.id=c.used_by ORDER BY c.created_at DESC LIMIT 1000').all(),env.DB.prepare('SELECT (SELECT COUNT(*) FROM users) total,(SELECT COUNT(*) FROM users WHERE active=1) active,(SELECT COUNT(*) FROM login_events) logins,(SELECT COUNT(*) FROM activation_codes WHERE used_by IS NULL AND revoked=0) available').first()]);const batch=await seedCodeMap(env);const rows=codes.results.map(c=>{const b=batch.get(c.code_hash);return {...c,sequence:b?.index,copyCode:!c.used_by&&!c.revoked?b?.code:undefined};}).sort((a,b)=>(a.sequence??0)-(b.sequence??0));return html(adminPage(users.results,rows,counts,note,code));}
const codeString=prefix=>prefix+'-'+randomHex(16).toUpperCase().match(/.{4}/g).join('-');
// Provision the owner-authorized initial batch from a private runtime seed. Only hashes enter D1.
function parseSeed(env){
 if(!env.ACTIVATION_BATCH_SEED)return null;
 const cfg=JSON.parse(env.ACTIVATION_BATCH_SEED);
 if(!cfg.key||!Number.isInteger(cfg.count)||cfg.count<1||cfg.count>500||!Number.isFinite(cfg.created))throw Error('Invalid activation seed');
 return cfg;
}
async function seedKey(cfg){return crypto.subtle.importKey('raw',encoder.encode(cfg.key),{name:'HMAC',hash:'SHA-256'},false,['sign']);}
async function deriveSeedCode(key,i){
 const bytes=new Uint8Array(await crypto.subtle.sign('HMAC',key,encoder.encode('inglisoar-batch-v32:'+i)));
 const hex=Array.from(bytes.slice(0,16),b=>b.toString(16).padStart(2,'0')).join('').toUpperCase();const code='ING-'+hex.match(/.{4}/g).join('-');return {hash:await sha(code),code,index:i};
}
let cachedSeed=null;
async function seedCodeMap(env){
 const cfg=parseSeed(env);if(!cfg)return new Map();
 if(cachedSeed?.key===cfg.key&&cachedSeed.count===cfg.count)return cachedSeed.map;
 const key=await seedKey(cfg),map=new Map();for(let i=1;i<=cfg.count;i+=50){const indexes=Array.from({length:Math.min(50,cfg.count-i+1)},(_,j)=>i+j);const list=await Promise.all(indexes.map(n=>deriveSeedCode(key,n)));for(const item of list)map.set(item.hash,item);}
 cachedSeed={key:cfg.key,count:cfg.count,map};return map;
}
async function seedActivationCodes(env){
 const cfg=parseSeed(env);if(!cfg)return;
 const first=await deriveSeedCode(await seedKey(cfg),1);
 if(await env.DB.prepare('SELECT code_hash FROM activation_codes WHERE code_hash=?').bind(first.hash).first())return;
 const hashes=[...(await seedCodeMap(env)).keys()];
 const statements=[];for(let i=0;i<hashes.length;i+=30){const chunk=hashes.slice(i,i+30);statements.push(env.DB.prepare('INSERT OR IGNORE INTO activation_codes(code_hash,created_at,expires_at) VALUES '+chunk.map(()=>'(?,?,?)').join(',')).bind(...chunk.flatMap(h=>[h,cfg.created,ACTIVATION_NO_EXPIRY])));}
 await env.DB.batch(statements);
}
async function post(req,env,path){
const origin=req.headers.get('Origin'),expectedOrigin=new URL(req.url).origin,site=req.headers.get('Sec-Fetch-Site');
// Old installed clients sent Origin: null because the prior page used Referrer-Policy: no-referrer.
// Trust an opaque origin only when browser Fetch Metadata independently confirms same-origin navigation.
const trustedOrigin=origin===expectedOrigin||((origin==='null'||origin===null)&&site==='same-origin'&&req.headers.get('Sec-Fetch-Mode')==='navigate'&&req.headers.get('Sec-Fetch-Dest')==='document');
const formType=req.headers.get('Content-Type')?.split(';')[0].trim().toLowerCase()==='application/x-www-form-urlencoded';
if(!trustedOrigin||!formType){
 if(path==='/api/access')return fail('login','Permintaan masuk tidak dapat diverifikasi. Buka ulang halaman aplikasi dan coba lagi.',403);
 if(path.startsWith('/api/admin/'))return html(page('Akses ditolak','<section class="panel"><h2>Permintaan admin tidak dapat diverifikasi.</h2><p>Buka ulang dashboard dan coba lagi.</p><a class="btn" href="/admin">Kembali ke dashboard</a></section>'),403);
 return deny();
}
const body=await req.text();if(body.length>8192)return deny(413);const f=new URLSearchParams(body);
const ip=req.headers.get('CF-Connecting-IP')||'unknown';
if(path.startsWith('/api/admin/')){
if(!isAdmin(req,env))return deny();
if(path==='/api/admin/code'){const code=codeString('ING');await env.DB.prepare('INSERT INTO activation_codes(code_hash,created_at,expires_at) VALUES(?,?,?)').bind(await sha(code),now(),ACTIVATION_NO_EXPIRY).run();return dashboard(env,'Kode aktivasi baru berhasil dibuat.',code);}
if(path==='/api/admin/revoke'){await env.DB.prepare('UPDATE activation_codes SET revoked=1 WHERE code_hash=? AND used_by IS NULL').bind(f.get('hash')||'').run();return dashboard(env,'Kode aktivasi dicabut.');}
if(path==='/api/admin/toggle'){const id=f.get('id')||'';await env.DB.batch([env.DB.prepare('UPDATE users SET active=1-active WHERE id=?').bind(id),env.DB.prepare('DELETE FROM sessions WHERE user_id=?').bind(id)]);return dashboard(env,'Status pengguna diperbarui.');}
if(path==='/api/admin/reset-code'){const id=f.get('id')||'',u=await env.DB.prepare('SELECT id FROM users WHERE id=? AND active=1').bind(id).first();if(!u)return dashboard(env,'Akun tidak ditemukan atau nonaktif.');const code=codeString('ING'),ts=now();await env.DB.batch([env.DB.prepare('UPDATE activation_codes SET revoked=1 WHERE used_by=?').bind(id),env.DB.prepare('DELETE FROM sessions WHERE user_id=?').bind(id),env.DB.prepare('INSERT INTO activation_codes(code_hash,created_at,expires_at,used_by) VALUES(?,?,?,?)').bind(await sha(code),ts,ACTIVATION_NO_EXPIRY,id)]);return dashboard(env,'Kode pengganti dibuat. Kode dan sesi sebelumnya telah dicabut.',code);}
return deny(404);}
if(path==='/api/logout'){const t=sessionToken(req);if(t)await env.DB.prepare('DELETE FROM sessions WHERE token_hash=?').bind(await sha(t)).run();return redirect('/',{'Set-Cookie':cookie('',0)});}
if(!env.PASSWORD_PEPPER)return html(page('Belum siap','<section class="panel"><h2>Akses Premium sedang disiapkan.</h2><a href="/demo/">Coba demo</a></section>'),503);
if(path!=='/api/access')return redirect('/');
const name=normalizeName(f.get('name')),code=normalizeCode(f.get('code'));
if(!await throttle(env,'access-ip:'+ip,35))return fail('login','Terlalu banyak percobaan. Coba lagi dalam 15 menit.',429);
if(name.length<2||name.length>100||!/^ING(-[A-F0-9]{4}){8}$/.test(code))return fail('login','Isi nama pembeli dan kode aktivasi yang valid.');
const codeHash=await sha(code),ts=now();
if(!await throttle(env,'access-code:'+codeHash,12))return fail('login','Terlalu banyak percobaan. Coba lagi dalam 15 menit.',429);
const c=await env.DB.prepare('SELECT c.code_hash,c.used_by,c.used_at,c.revoked,c.expires_at,u.name,u.active FROM activation_codes c LEFT JOIN users u ON u.id=c.used_by WHERE c.code_hash=?').bind(codeHash).first();
const msg='Nama atau kode aktivasi tidak sesuai, kode dicabut, atau akun nonaktif.';
if(!c||c.revoked)return fail('login',msg,401);
if(c.used_by){
if(!c.active||normalizeName(c.name).toLowerCase()!==name.toLowerCase())return fail('login',msg,401);
if(!c.used_at){const activated=await env.DB.prepare('UPDATE activation_codes SET used_at=? WHERE code_hash=? AND used_by=? AND used_at IS NULL AND revoked=0').bind(ts,codeHash,c.used_by).run();if(activated.meta.changes!==1)return fail('login',msg,401);}
return issueSession(env,c.used_by,codeHash);
}
const id=randomHex(16);
// Existing schema retains legacy mandatory columns, but new accounts use internal placeholders, not an email or password.
const result=await env.DB.batch([
env.DB.prepare('INSERT INTO users(id,name,email,password_hash,created_at) SELECT ?,?,?,?,? FROM activation_codes WHERE code_hash=? AND used_by IS NULL AND revoked=0').bind(id,name,'internal:'+id,'disabled-no-password',ts,codeHash),
env.DB.prepare('UPDATE activation_codes SET used_by=?,used_at=? WHERE code_hash=? AND used_by IS NULL AND EXISTS(SELECT 1 FROM users WHERE id=?)').bind(id,ts,codeHash,id)]);
if(result[0].meta.changes!==1||result[1].meta.changes!==1)return fail('login',msg,401);
return issueSession(env,id,codeHash);
}
const commonAssets=new Set(['inglisoar-logo.webp','ebook-kids.webp','inglisoar-icon-192.png','inglisoar-icon-512.png','video-ui-v20.js','demo-pronunciation.js','install-v22.js','offline-ui.js','demo-content.js','demo-app.js','demo-videos.js','art/pencil.webp','art/numbers.webp','art/hero-reading-garden-v24.webp','art/home-star.webp','art/storybook-wallpaper-v25.webp','audio/playground-music-v23.mp3','audio/answer-correct-v28.wav','audio/answer-try-again-v28.wav']);
const demoAsset=k=>commonAssets.has(k)||/^art\/home-[\w-]+\.webp$/.test(k)||/^audio\/(?:i-can-count-)?(?:one|two|three|four|five|six|seven|eight|nine|ten)\.mp3$/.test(k);
const MIME={html:'text/html; charset=utf-8',js:'text/javascript; charset=utf-8',mjs:'text/javascript; charset=utf-8',pdf:'application/pdf',webp:'image/webp',png:'image/png',mp3:'audio/mpeg',wav:'audio/wav',webmanifest:'application/manifest+json'};
function serveAsset(key,req){if(!Object.hasOwn(ASSETS,key))return deny(404);const raw=atob(ASSETS[key]),data=new Uint8Array(raw.length);for(let i=0;i<raw.length;i++)data[i]=raw.charCodeAt(i);const headers={'Content-Type':MIME[key.split('.').pop()]||'application/octet-stream','Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Accept-Ranges':'bytes'};if(key.endsWith('.pdf'))headers['Content-Disposition']='inline; filename="Fun and Easy English Learning Activities for Kids.pdf"';const range=req.headers.get('Range');if(range){const m=range.match(/^bytes=(\d+)-(\d*)$/);if(m){let start=Number(m[1]),end=m[2]?Math.min(Number(m[2]),data.length-1):data.length-1;if(start<=end)return new Response(data.slice(start,end+1),{status:206,headers:{...headers,'Content-Range':`bytes ${start}-${end}/${data.length}`,'Content-Length':String(end-start+1)}});}}return new Response(data,{headers});}
const offlineRelease='3.7';
const publicOfflineFiles=['/manifest-v25.webmanifest','/inglisoar-logo.webp','/inglisoar-icon-192.png','/inglisoar-icon-512.png'];
const premiumClientFiles=new Set(['content-v16.js','videos-v20.js','video-ui-v20.js','pronunciation-v21.js','install-v22.js','offline-ui.js','app-v28.js','inglisoar-logo.webp','ebook-kids.webp','inglisoar-icon-192.png','inglisoar-icon-512.png']);
function offlineManifest(mode,user){
 const premium=mode==='premium',scope=premium?'/app/':'/demo/';
 const paths=Object.keys(ASSETS).filter(k=>premium?(premiumClientFiles.has(k)||/^(art|audio|reader)\//.test(k)):demoAsset(k)).map(k=>scope+k);
 const files=[scope,...(premium?['/app/ebook']:[]),...publicOfflineFiles,...paths];
 return Response.json({mode,release:offlineRelease,files,account:premium?user.id:null,expiresAt:premium?Math.min(user.session_expires_at||now()+7*DAY,now()+7*DAY):null},{headers:{'Cache-Control':'no-store'}});
}
function forAccount(res,user){
 const headers=new Headers(res.headers);headers.set('X-Inglisoar-Account',user.id);
 return new Response(res.body,{status:res.status,headers});
}
const ALLOWED_ORIGIN = 'https://markfacsmtitoi-collab.github.io';

const withCors = (res, req) => {
  const origin = req.headers.get('Origin');
  const headers = new Headers(res.headers);
  if (origin === ALLOWED_ORIGIN) {
    headers.set('Access-Control-Allow-Origin', ALLOWED_ORIGIN);
    headers.set('Access-Control-Allow-Methods', 'GET, HEAD, POST, OPTIONS');
    headers.set('Access-Control-Allow-Headers', 'Content-Type');
    headers.set('Vary', 'Origin');
  }
  return new Response(res.body, {
    status: res.status,
    statusText: res.statusText,
    headers,
  });
};
export default {async fetch(req,env){
try{if (req.method === 'OPTIONS') {
  return withCors(new Response(null, { status: 204 }), req);
}
const path=new URL(req.url).pathname;
if(env.ACTIVATION_BATCH_SEED&&(path==='/'||path==='/admin'||path==='/api/access'))await seedActivationCodes(env);
if(req.method==='POST') return withCors(await post(req,env,path), req);
if(req.method!=='GET'&&req.method!=='HEAD')return deny(405);
if(/^\/sw(?:-[\w-]+)?\.js$/.test(path))return new Response(new TextDecoder().decode(Uint8Array.from(atob(ASSETS['offline-sw.js']),c=>c.charCodeAt(0))),{headers:{'Content-Type':'text/javascript; charset=utf-8','Cache-Control':'no-store','Service-Worker-Allowed':'/'}});
if(path==='/admin'){if(!isAdmin(req,env))return html(adminLogin(!!req.headers.get('oai-authenticated-user-id')),req.headers.get('oai-authenticated-user-id')?403:200);return await dashboard(env);}
if(path==='/app')return redirect('/app/');
if(path==='/demo')return redirect('/demo/');
if(path.startsWith('/app/')){let user=isAdmin(req,env)?{id:'admin'}:await getUser(req,env);if(!user)return (path==='/app/'||path==='/app/ebook')?redirect('/login'):deny(401);if(path==='/app/offline-manifest.json')return offlineManifest('premium',user);if(path==='/app/ebook')return forAccount(html(ebookPage()),user);let key=path.slice(5);if(!key){const source=new TextDecoder().decode(Uint8Array.from(atob(ASSETS['premium-index.html']),x=>x.charCodeAt(0))).replace('<script src="app-v28.js">','<script>window.learningAccount='+JSON.stringify(user.id)+';</script><script src="app-v28.js">');return forAccount(html(user.id==='admin'?source.replace('<form method="POST" action="/api/logout" style="margin:0"><button class="secondary" type="submit">Keluar</button></form>','<a href="/admin" class="secondary">Dashboard admin</a>'):source),user);}return forAccount(serveAsset(key,req),user);}
if(path==='/demo/offline-manifest.json')return offlineManifest('demo',null);
if (path.startsWith('/demo/')) {
  if (typeof serveAsset === 'function') {
  if (path.startsWith('/art/')) {
  return new Response('Not found', { status: 404 });
}
  const key = path.slice(6);
    if (key) return await serveAsset('demo-index.html');
  }
  return new Response('Demo tidak tersedia.', { status: 404 });
}
if(path==='/buy')return html(checkoutPage(env));
if(['/','/login','/register','/reset'].includes(path)){if(path==='/'&&await getUser(req,env))return redirect('/app/');return html(authPage(),200,{'X-Inglisoar-View':'guest'});}
const key=path.slice(1);if(['manifest-v25.webmanifest','inglisoar-logo.webp','inglisoar-icon-192.png','inglisoar-icon-512.png','art/hero-reading-garden-v24.webp'].includes(key))return serveAsset(key,req);if(/^manifest-.*\.webmanifest$/.test(key))return serveAsset('manifest-v25.webmanifest',req);return deny(404);
}catch(e){console.error('Request failed:',e?.name||'Error');return html(page('Mohon coba lagi','<section class="panel"><h2>Terjadi gangguan sementara.</h2><p>Silakan coba kembali atau hubungi admin.</p><a href="/">Kembali ke halaman utama</a></section>'),500);}
}};
