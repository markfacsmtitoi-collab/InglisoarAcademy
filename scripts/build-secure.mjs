import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import {gzipSync} from 'node:zlib';
const dir='learning-source';
const read=(name)=>fs.readFileSync(path.join(dir,name),'utf8');
const assets={};
function add(name, data=fs.readFileSync(path.join(dir,name))){assets[name]=Buffer.from(data).toString('base64')}
for(const filename of ['content-v16.js','videos-v20.js','video-ui-v20.js','pronunciation-v21.js','install-v22.js','offline-ui.js','app-v28.js','inglisoar-logo.webp','ebook-kids.webp','inglisoar-icon-192.png','inglisoar-icon-512.png'])add(filename);
for(const sub of ['art','audio','reader']) for(const f of fs.readdirSync(path.join(dir,sub))) {if(sub==='audio' && ['playful-music-v17.mp3','playful-music-v18.mp3','welcome-music.mp3'].includes(f))continue;add(sub+'/'+f);}
const sandbox=vm.createContext({});
const topics=vm.runInContext(read('content-v16.js')+'\ntopics',sandbox);
const videos=vm.runInContext(read('videos-v20.js')+'\nvideos',sandbox);
const demoTopics=topics.slice(0,1), demoVideos=videos.filter(v=>v.chapter===1);
add('demo-content.js','const topics='+JSON.stringify(demoTopics)+';');
let pronunciation=read('pronunciation-v21.js');
const demoPron=pronunciation.replace(/Object\.fromEntries\(`[\s\S]*?`\.trim\(\)\.split\('\\n'\)\.map\(line=>line\.split\('\|'\)\)\)/, 'Object.fromEntries('+JSON.stringify(pronunciation.split('\n').slice(2,12).map(l=>l.split('|')))+')');
add('demo-pronunciation.js',demoPron);
add('demo-videos.js','const videos='+JSON.stringify(demoVideos)+';');
let html=read('index.html').replace('>V2.8</span>','>V3.7</span>').replace('href="manifest-v25.webmanifest"','href="/manifest-v25.webmanifest"').replace('href="inglisoar-icon-192.png"','href="/inglisoar-icon-192.png"').replace('<script>if("serviceWorker" in navigator)navigator.serviceWorker.register("sw-v28.js").catch(()=>{});</script>','').replace('<script src="app-v28.js">','<script src="offline-ui.js"></script><script src="app-v28.js">');
html=html.replace('<main id="app"></main>','<div id="accessBar" style="max-width:1080px;margin:12px auto 0;padding:0 18px;display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">ACCESS_BAR</div><main id="app"></main>');
const demoBar='<span style="background:#fff4c6;padding:8px 12px;border-radius:14px;font-weight:800">Demo gratis · Numbers</span><a href="/" class="secondary">Buka Premium</a>';
const premiumBar='<span style="background:#dff4dc;padding:8px 12px;border-radius:14px;font-weight:800">Premium aktif</span><a href="/app/ebook" class="secondary" style="text-decoration:none;font-weight:800">📖 Baca E-book</a><form method="POST" action="/api/logout" style="margin:0"><button class="secondary" type="submit">Keluar</button></form>';
add('premium-index.html',html.replace('ACCESS_BAR',premiumBar));
add('demo-index.html',html.replace('ACCESS_BAR',demoBar).replace('src="content-v16.js"','src="demo-content.js"').replace('src="videos-v20.js"','src="demo-videos.js"').replace('src="app-v28.js"','src="demo-app.js"').replace('src="pronunciation-v21.js"','src="demo-pronunciation.js"'));
let demoJS=read('app-v28.js').replace('Pilih chapter e-book atau materi bonus','Coba tema Numbers gratis').replace('Materi berupa adaptasi kosakata dari sembilan chapter, dengan Favorite Drinks sebagai materi bonus di luar e-book asli.','Demo ini menyediakan tema Numbers; materi lain tersedia dalam akun Premium.').replace('Worksheet interaktif tersedia di aplikasi.','Worksheet Numbers interaktif tersedia di demo.').replace("const KEY='voleta-learning-v1';","const KEY='voleta-demo-v1';").replace('9 chapter e-book + bonus minuman','1 chapter gratis · Numbers').replace('9 chapter dari e-book + bonus minuman','1 chapter gratis · Numbers');
// Strip worksheet specs for non-demo topics rather than sending them to anonymous visitors.
const begin=demoJS.indexOf('const wsSpecs=['), end=demoJS.indexOf('];',begin)+2;
if(begin<0||end<2)throw Error('Worksheet specs not found');
const wsText=demoJS.slice(begin,end);
// The specs refer to only literal data.
const specs=vm.runInNewContext(wsText+'\nwsSpecs');
demoJS=demoJS.slice(0,begin)+'const wsSpecs='+JSON.stringify(specs.slice(0,1))+';'+demoJS.slice(end);
add('demo-app.js',demoJS);
let premiumJS=read('app-v28.js').replace("const KEY='voleta-learning-v1';","const KEY='inglisoar-learning-'+(window.learningAccount||'premium');")
  .replace('<section class="homeSection" aria-labelledby="activities-title">','<section class="homeSection" aria-labelledby="ebook-title"><a href="/app/ebook" style="display:flex;gap:16px;align-items:center;text-decoration:none;background:#fff5d2;border:2px solid #f4d778;border-radius:22px;padding:18px;color:#173454;box-shadow:0 4px 0 #ebcc67"><img src="/app/reader/cover.webp" alt="Cover e-book" style="width:76px;height:108px;border-radius:9px;object-fit:cover;box-shadow:0 4px 11px #986d2233"><span style="flex:1"><h2 id="ebook-title" style="font-size:clamp(18px,3vw,25px);margin:0">E-book lengkap</h2><span style="display:block;margin:6px 0">Fun and Easy English Learning Activities for Kids · 60 halaman</span><b>Baca sekarang</b></span></a></section><section class="homeSection" aria-labelledby="activities-title">')
  .replace('href="https://lynk.id/voletaenglishcourse/pv8ymd28v381" target="_blank" rel="noopener noreferrer">Lihat e-book','href="/app/ebook">Baca e-book lengkap');
add('app-v28.js',premiumJS);
const manifest={name:'Inglisoar Academy',short_name:'Inglisoar',description:'Learn, Play, Speak & Explore English!',start_url:'/',scope:'/',display:'standalone',background_color:'#c8ecfb',theme_color:'#c8ecfb',icons:[{src:'/inglisoar-icon-192.png',sizes:'192x192',type:'image/png',purpose:'any'},{src:'/inglisoar-icon-512.png',sizes:'512x512',type:'image/png',purpose:'any'}],id:'/'};
add('manifest-v25.webmanifest',JSON.stringify(manifest));
add('offline-sw.js',fs.readFileSync('worker/offline-sw.js'));
const server=fs.readFileSync('worker/index.js','utf8');
const profile=fs.readFileSync('worker/pages.js','utf8');
const prefix='';
const built=prefix+'const ASSETS='+JSON.stringify(assets)+';\n'+profile+'\n'+server;
fs.rmSync('dist',{recursive:true,force:true});
fs.mkdirSync('dist/server',{recursive:true});fs.mkdirSync('dist/.openai',{recursive:true});fs.cpSync('drizzle','dist/drizzle',{recursive:true});fs.copyFileSync('.openai/hosting.json','dist/.openai/hosting.json');
fs.writeFileSync('dist/server/index.js',built);
console.log('Worker bytes:',Buffer.byteLength(built),'gzip bytes:',gzipSync(built).length,'assets:',Object.keys(assets).length);
