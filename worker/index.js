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
export default {async fetch(req,env){
try{
const path=new URL(req.url).pathname;
if(env.ACTIVATION_BATCH_SEED&&(path==='/'||path==='/admin'||path==='/api/access'))await seedActivationCodes(env);
if(req.method==='POST')return await post(req,env,path);
if(req.method!=='GET'&&req.method!=='HEAD')return deny(405);
if(/^\/sw(?:-[\w-]+)?\.js$/.test(path))return new Response(new TextDecoder().decode(Uint8Array.from(atob(ASSETS['offline-sw.js']),c=>c.charCodeAt(0))),{headers:{'Content-Type':'text/javascript; charset=utf-8','Cache-Control':'no-store','Service-Worker-Allowed':'/'}});
if(path==='/admin'){if(!isAdmin(req,env))return html(adminLogin(!!req.headers.get('oai-authenticated-user-id')),req.headers.get('oai-authenticated-user-id')?403:200);return await dashboard(env);}
if(path==='/app')return redirect('/app/');
if(path==='/demo')return redirect('/demo/');
if(path.startsWith('/app/')){let user=isAdmin(req,env)?{id:'admin'}:await getUser(req,env);if(!user)return (path==='/app/'||path==='/app/ebook')?redirect('/login'):deny(401);if(path==='/app/offline-manifest.json')return offlineManifest('premium',user);if(path==='/app/ebook')return forAccount(html(ebookPage()),user);let key=path.slice(5);if(!key){const source=new TextDecoder().decode(Uint8Array.from(atob(ASSETS['premium-index.html']),x=>x.charCodeAt(0))).replace('<script src="app-v28.js">','<script>window.learningAccount='+JSON.stringify(user.id)+';</script><script src="app-v28.js">');return forAccount(html(user.id==='admin'?source.replace('<form method="POST" action="/api/logout" style="margin:0"><button class="secondary" type="submit">Keluar</button></form>','<a href="/admin" class="secondary">Dashboard admin</a>'):source),user);}return forAccount(serveAsset(key,req),user);}
if(path==='/demo/offline-manifest.json')return offlineManifest('demo',null);
if(path.startsWith('/demo/')){const key=path.slice(6);if(!key)return serveAsset('demo-index.html',req);return demoAsset(key)?serveAsset(key,req):deny(404);}
if(path==='/buy')return html(checkoutPage(env));
if(['/','/login','/register','/reset'].includes(path)){if(path==='/'&&await getUser(req,env))return redirect('/app/');return html(authPage(),200,{'X-Inglisoar-View':'guest'});}
const key=path.slice(1);if(['manifest-v25.webmanifest','inglisoar-logo.webp','inglisoar-icon-192.png','inglisoar-icon-512.png','art/hero-reading-garden-v24.webp'].includes(key))return serveAsset(key,req);if(/^manifest-.*\.webmanifest$/.test(key))return serveAsset('manifest-v25.webmanifest',req);return deny(404);
}catch(e){console.error('Request failed:',e?.name||'Error');return html(page('Mohon coba lagi','<section class="panel"><h2>Terjadi gangguan sementara.</h2><p>Silakan coba kembali atau hubungi admin.</p><a href="/">Kembali ke halaman utama</a></section>'),500);}
}};
