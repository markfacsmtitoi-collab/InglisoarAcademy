import {DatabaseSync} from 'node:sqlite';import assert from 'node:assert/strict';import fs from 'node:fs';
import worker from '../dist/server/index.js';
const sqlite=new DatabaseSync(':memory:');sqlite.exec(fs.readFileSync('drizzle/0000_accounts.sql','utf8'));
class Statement{constructor(sql,args=[]){this.sql=sql;this.args=args}bind(...args){return new Statement(this.sql,args)}async first(){return sqlite.prepare(this.sql).get(...this.args)||null}async all(){return {results:sqlite.prepare(this.sql).all(...this.args)}}async run(){return {meta:{changes:sqlite.prepare(this.sql).run(...this.args).changes}}}}
const env={DB:{prepare:sql=>new Statement(sql),async batch(stmts){sqlite.exec('BEGIN');try{const results=[];for(const stmt of stmts)results.push(await stmt.run());sqlite.exec('COMMIT');return results}catch(e){sqlite.exec('ROLLBACK');throw e}}},ADMIN_EMAIL:'owner@example.test',PASSWORD_PEPPER:'local-test-secret-not-production',PAYMENT_ACCOUNT:'000000000000',PAYMENT_HOLDER:'Test Holder'};
const origin='https://local.test',admin={'oai-authenticated-user-id':'test-id','oai-authenticated-user-email':'owner@example.test'};
async function call(path,opts={}){const hdr={...opts.headers};if(opts.data){hdr.Origin=opts.origin??origin;hdr['Content-Type']='application/x-www-form-urlencoded'}return worker.fetch(new Request(origin+path,{method:opts.data?'POST':'GET',headers:hdr,body:opts.data?new URLSearchParams(opts.data):undefined}),env)}
let r=await call('/');assert.equal(r.status,200);let landing=await r.text();assert.match(landing,/Coba gratis/);assert.ok(!landing.includes('name="email"'));assert.ok(!landing.includes('name="password"'));assert.match(landing,/Beli E-book \+ Premium · Rp65.000/);
r=await call('/buy');assert.equal(r.status,200);let checkout=await r.text();assert.match(checkout,/Rp65.000/);assert.match(checkout,/SeaBank/);assert.match(checkout,/000000000000/);assert.match(checkout,/Test Holder/);assert.match(checkout,/WhatsApp/);assert.match(checkout,/E-book lengkap 60 halaman/);
r=await call('/app/');assert.equal(r.status,303);
r=await call('/app/ebook');assert.equal(r.status,303);
r=await call('/app/reader/english-kids.pdf');assert.equal(r.status,401);
r=await call('/demo/reader/english-kids.pdf');assert.equal(r.status,404);
r=await call('/app/content-v16.js');assert.equal(r.status,401);
r=await call('/demo/content-v16.js');assert.equal(r.status,404);
r=await call('/demo/demo-content.js');assert.equal(r.status,200);assert.match(await r.text(),/Numbers/);
r=await call('/admin',{headers:{...admin,'oai-authenticated-user-email':'unknown@example.test'}});assert.equal(r.status,403);
r=await call('/api/admin/code',{data:{x:'1'}});assert.equal(r.status,403);
r=await call('/api/admin/code',{headers:admin,data:{x:'1'}});assert.equal(r.status,200);let code=(await r.text()).match(/<code>(ING(?:-[A-F0-9]{4}){8})<\/code>/)[1];
const reg={name:'Sample Parent',code};
r=await call('/api/access',{data:{...reg,code:'ING-1234'}});assert.equal(r.status,400);
r=await call('/api/access',{data:reg});assert.equal(r.status,303);const cookie=r.headers.get('set-cookie').split(';')[0];
assert.equal(sqlite.prepare('SELECT COUNT(*) count FROM users').get().count,1);
assert.equal(sqlite.prepare('SELECT password_hash FROM users').get().password_hash,'disabled-no-password');
r=await call('/api/access',{data:{...reg,name:'Someone Else'}});assert.equal(r.status,401);
r=await call('/api/access',{data:{...reg,name:' sample  parent '}});assert.equal(r.status,303);const cookie2=r.headers.get('set-cookie').split(';')[0];
assert.equal(sqlite.prepare('SELECT COUNT(*) count FROM users').get().count,1);
r=await call('/app/content-v16.js',{headers:{cookie}});assert.equal(r.status,200);assert.match(await r.text(),/Colors/);
r=await call('/app/',{headers:{cookie}});assert.equal(r.status,200);assert.match(await r.text(),/window.learningAccount/);
r=await call('/app/ebook',{headers:{cookie}});assert.equal(r.status,200);let reader=await r.text();assert.match(reader,/60 halaman/);assert.match(reader,/Unduh PDF/);
r=await call('/app/reader/english-kids.pdf',{headers:{cookie}});assert.equal(r.status,200);assert.equal(r.headers.get('content-type'),'application/pdf');assert.equal(Buffer.from(await r.arrayBuffer()).subarray(0,5).toString(),'%PDF-');
r=await call('/app/reader/english-kids.pdf',{headers:{cookie,Range:'bytes=0-199'}});assert.equal(r.status,206);assert.equal((await r.arrayBuffer()).byteLength,200);
r=await call('/app/reader/reader.mjs',{headers:{cookie}});assert.equal(r.status,200);assert.match(r.headers.get('content-type'),/javascript/);
r=await call('/admin',{headers:admin});let dash=await r.text();assert.match(dash,/Sample Parent/);assert.ok(!dash.includes('internal:'));assert.ok(!dash.includes('<th>Email</th>'));
r=await call('/api/logout',{headers:{cookie},data:{x:'1'}});assert.equal(r.status,303);
r=await call('/app/content-v16.js',{headers:{cookie}});assert.equal(r.status,401);
const u=sqlite.prepare('SELECT id FROM users').get();
r=await call('/api/admin/toggle',{headers:admin,data:{id:u.id}});assert.equal(r.status,200);
r=await call('/app/content-v16.js',{headers:{cookie:cookie2}});assert.equal(r.status,401);
r=await call('/api/access',{data:reg});assert.equal(r.status,401);
r=await call('/api/admin/toggle',{headers:admin,data:{id:u.id}});assert.equal(r.status,200);
r=await call('/api/access',{data:reg});assert.equal(r.status,303);const cookie3=r.headers.get('set-cookie').split(';')[0];
r=await call('/api/admin/reset-code',{headers:admin,data:{id:u.id}});assert.equal(r.status,200);let newCode=(await r.text()).match(/<code>(ING(?:-[A-F0-9]{4}){8})<\/code>/)[1];
r=await call('/app/content-v16.js',{headers:{cookie:cookie3}});assert.equal(r.status,401);
r=await call('/api/access',{data:reg});assert.equal(r.status,401);
r=await call('/api/access',{data:{name:'Wrong Person',code:newCode}});assert.equal(r.status,401);
r=await call('/api/access',{data:{name:reg.name,code:newCode}});assert.equal(r.status,303);
console.log('PASS: no email/password, checkout, demo protection, unique access code, returning buyer, admin access, disable and replacement.');
const seed='local-test-batch-not-production';const seedDate=Date.now();env.ACTIVATION_BATCH_SEED=JSON.stringify({key:seed,count:500,created:seedDate,expires:seedDate+365*86400000});
const before=sqlite.prepare('SELECT COUNT(*) n FROM activation_codes').get().n;
r=await call('/');assert.equal(r.status,200);assert.equal(sqlite.prepare('SELECT COUNT(*) n FROM activation_codes').get().n,before+500);
r=await call('/');assert.equal(r.status,200);assert.equal(sqlite.prepare('SELECT COUNT(*) n FROM activation_codes').get().n,before+500);
const {createHmac}=await import('node:crypto');const testBatchCode='ING-'+createHmac('sha256',seed).update('inglisoar-batch-v32:500').digest('hex').slice(0,32).toUpperCase().match(/.{4}/g).join('-');
r=await call('/api/access',{data:{name:'Seed Test Buyer',code:testBatchCode}});assert.equal(r.status,303);
console.log('PASS: 500 seed codes, idempotent provisioning, successful redemption.');
// A pre-existing unused code with a past legacy expiry is still valid under the new rules.
const {createHash}=await import('node:crypto');const seedCode1='ING-'+createHmac('sha256',seed).update('inglisoar-batch-v32:1').digest('hex').slice(0,32).toUpperCase().match(/.{4}/g).join('-');
const hash1=createHash('sha256').update(seedCode1).digest('hex');sqlite.prepare('UPDATE activation_codes SET expires_at=1 WHERE code_hash=?').run(hash1);
r=await call('/admin');assert.equal(r.status,200);assert.ok(!(await r.text()).includes(seedCode1));
r=await call('/admin',{headers:{...admin,'oai-authenticated-user-email':'intruder@example.test'}});assert.equal(r.status,403);assert.ok(!(await r.text()).includes(seedCode1));
r=await call('/admin',{headers:admin});assert.equal(r.status,200);const adminCodes=await r.text();assert.ok(adminCodes.includes('data-copy-code="'+seedCode1+'"'));assert.ok(!adminCodes.includes('data-copy-code="'+testBatchCode+'"'));assert.match(adminCodes,/navigator.clipboard.writeText/);
r=await call('/');assert.ok(!(await r.text()).includes(seedCode1));
r=await call('/api/access',{data:{name:'Old Code Buyer',code:seedCode1}});assert.equal(r.status,303);
r=await call('/admin',{headers:admin});assert.ok(!(await r.text()).includes('data-copy-code="'+seedCode1+'"'));
console.log('PASS: owner-only copy buttons, unclaimed codes do not expire, consumed codes not shown for copying.');

// Reproduce actual Android browser POST with Origin: null and same-origin Fetch Metadata.
const androidHeaders={'Sec-Fetch-Site':'same-origin','Sec-Fetch-Mode':'navigate','Sec-Fetch-Dest':'document'};
r=await call('/api/access',{origin:'null',headers:androidHeaders,data:{name:reg.name,code:newCode}});assert.equal(r.status,303);
r=await call('/api/access',{origin:'null',headers:{...androidHeaders,'Sec-Fetch-Site':'cross-site'},data:{name:reg.name,code:newCode}});assert.equal(r.status,403);assert.match(await r.text(),/Permintaan masuk tidak dapat diverifikasi/);
r=await call('/api/access',{origin:'https://different.test',headers:androidHeaders,data:{name:reg.name,code:newCode}});assert.equal(r.status,403);
r=await call('/api/access',{origin:'null',data:{name:reg.name,code:newCode}});assert.equal(r.status,403);
r=await call('/api/admin/code',{origin:'null',headers:androidHeaders,data:{x:'1'}});assert.equal(r.status,403);
r=await call('/admin',{headers:admin});const colored=await r.text();assert.match(colored,/data-status="used"/);assert.match(colored,/class="code-status status-used">Sudah digunakan/);assert.match(colored,/class="code-status status-available">Tersedia/);
r=await call('/');assert.equal(r.headers.get('Referrer-Policy'),'same-origin');
console.log('PASS: Android opaque-Origin same-origin login succeeds; cross-origin and non-admin denied; used code red and available green.');

// Offline packages must contain the actual complete client assets and respect account scope.
r=await call('/app/offline-manifest.json');assert.equal(r.status,401);
const demoManifest=await(await call('/demo/offline-manifest.json')).json();
assert.equal(demoManifest.mode,'demo');assert.ok(demoManifest.files.includes('/demo/demo-app.js'));assert.ok(demoManifest.files.includes('/demo/audio/one.mp3'));
assert.ok(!demoManifest.files.some(p=>p.startsWith('/app/')||p.includes('english-kids.pdf')));
r=await call('/api/access',{data:{name:'Old Code Buyer',code:seedCode1}});assert.equal(r.status,303);let offlineCookie=r.headers.get('set-cookie').split(';')[0];
const pm=await(await call('/app/offline-manifest.json',{headers:{cookie:offlineCookie}})).json();
assert.equal(pm.mode,'premium');assert.ok(pm.expiresAt>Date.now()&&pm.expiresAt<=Date.now()+7*86400000);assert.ok(pm.files.includes('/app/reader/english-kids.pdf'));
assert.ok(!pm.files.some(p=>p.startsWith('/admin')||p.startsWith('/api/')));
for(const [manifest,headers] of [[demoManifest,{}],[pm,{cookie:offlineCookie}]])for(const p of manifest.files){const res=await call(p,{headers});assert.equal(res.status,200,p);if(p.startsWith('/app/'))assert.equal(res.headers.get('X-Inglisoar-Account'),pm.account,p);}
const appHtml=await(await call('/app/',{headers:{cookie:offlineCookie}})).text();assert.match(appHtml,/src="offline-ui.js"/);
const sw=await(await call('/sw-auth-v30.js')).text();assert.match(sw,/PREPARE_OFFLINE/);assert.match(await(await call('/demo/demo-app.js')).text(),/offlineBanner\(\)/);
console.log('PASS: demo and premium packages contain all required assets; premium downloads require valid buyer session.');

// Execute the real service worker against the real server with an in-memory Cache API and switchable network.
const {default:vm}=await import('node:vm');
const cacheMap=new Map();
const cacheKey=x=>typeof x==='string'?x:x instanceof URL?x.href:x.url;
const caches={async open(name){if(!cacheMap.has(name))cacheMap.set(name,new Map());const m=cacheMap.get(name);return {async match(k){return m.get(cacheKey(k))?.clone()},async put(k,res){m.set(cacheKey(k),res.clone())},async delete(k){return m.delete(cacheKey(k))}}},async keys(){return [...cacheMap.keys()]},async has(n){return cacheMap.has(n)},async delete(n){return cacheMap.delete(n)}};
let online=true,clientCookie=offlineCookie,clock=Date.now();const listeners={};class TestDate extends Date{static now(){return clock}}
const ctx=vm.createContext({URL,Request,Response,Headers,Uint8Array,ArrayBuffer,Math,Date:TestDate,console,caches,fetch:async(input,options={})=>{
 if(!online)throw new TypeError('Offline');const req=typeof input==='string'||input instanceof URL?new Request(input,{...options,headers:clientCookie?{cookie:clientCookie}:{}}):input;
 const hdr=new Headers(req.headers);if(clientCookie)hdr.set('cookie',clientCookie);
 const res=await worker.fetch(new Request(req.url,{method:req.method,headers:hdr}),env);
 if(options.redirect==='error'&&res.status>=300&&res.status<400)throw new TypeError('Redirect');
 return res;
},self:{location:{origin},addEventListener:(event,fn)=>listeners[event]=fn,skipWaiting:async()=>{},clients:{claim:async()=>{}}}});
vm.runInContext(sw,ctx);
const msg=async(type,path)=>{let promise;const messages=[];listeners.message({source:{url:origin+path},data:{type},ports:[{postMessage:x=>messages.push(x)}],waitUntil:p=>promise=p});await promise;return messages.at(-1)};
const swFetch=async(path,{mode='navigate',range,method='GET'}={})=>{let promise;const headers=new Headers(range?{Range:range}:{});const underlying=new Request(origin+path,{method,headers});const req=new Proxy(underlying,{get(t,k){if(k==='mode')return mode;const v=Reflect.get(t,k,t);return typeof v==='function'?v.bind(t):v}});listeners.fetch({request:req,respondWith:p=>promise=p});return await promise};
assert.equal((await msg('PREPARE_OFFLINE','/demo/')).type,'ready');
assert.equal((await msg('PREPARE_OFFLINE','/app/')).type,'ready');
online=false;
r=await swFetch('/');assert.equal(r.headers.get('Location'),origin+'/app/');
r=await swFetch('/app/');assert.equal(r.status,200);assert.match(await r.text(),/V3.7/);
r=await swFetch('/app/content-v16.js',{mode:'cors'});assert.equal(r.status,200);assert.match(await r.text(),/Colors/);
r=await swFetch('/demo/demo-content.js',{mode:'cors'});assert.equal(r.status,200);assert.ok(!(await r.text()).includes('Colors'));
r=await swFetch('/app/audio/one.mp3',{mode:'cors',range:'bytes=0-19'});assert.equal(r.status,206);assert.equal((await r.arrayBuffer()).byteLength,20);
r=await swFetch('/app/reader/english-kids.pdf',{mode:'cors',range:'bytes=0-4'});assert.equal(r.status,206);assert.equal(await r.text(),'%PDF-');
r=await swFetch('/app/ebook');assert.equal(r.status,200);assert.match(await r.text(),/reader.mjs/);
r=await swFetch('/admin');assert.equal(r.status,503);
r=await swFetch('/api/access',{method:'POST'});assert.equal(r.status,503);
r=await swFetch('/app/content-v16.js',{mode:'cors'});assert.equal(r.status,503);
r=await swFetch('/');assert.equal(r.headers.get('Location'),origin+'/demo/');
online=true;assert.equal((await msg('PREPARE_OFFLINE','/app/')).type,'ready');
online=false;clock=pm.expiresAt+86400000;
r=await swFetch('/app/');assert.equal(r.status,503);
r=await swFetch('/demo/');assert.equal(r.status,200);
clock=Date.now();online=true;assert.equal((await msg('PREPARE_OFFLINE','/app/')).type,'ready');
// Revoking the session online immediately invalidates cached access.
const buyer=sqlite.prepare('SELECT id FROM users WHERE name=?').get('Old Code Buyer');sqlite.prepare('UPDATE users SET active=0 WHERE id=?').run(buyer.id);
r=await swFetch('/app/content-v16.js',{mode:'cors'});assert.equal(r.status,401);
online=false;r=await swFetch('/app/');assert.equal(r.status,503);
console.log('PASS: actual offline SW caches packages, launches from root, plays ranged audio, reads PDF, separates demo, clears on auth, expires and revokes Premium.');
