import * as pdfjs from './pdf.min.mjs';
pdfjs.GlobalWorkerOptions.workerSrc='/app/reader/pdf.worker.min.mjs';
const $=id=>document.getElementById(id), num=$('pageNum'),total=$('totalPages'),prev=$('prevPage'),next=$('nextPage'),zoomIn=$('zoomIn'),zoomOut=$('zoomOut'),status=$('readerStatus'),canvas=$('pdfPage'),links=$('pageLinks'),holder=$('pageHolder'),viewport=$('readingViewport');
let pdf,current=1,zoom=1,renderTask=null,generation=0;
function controls(){prev.disabled=!pdf||current<=1;next.disabled=!pdf||current>=pdf.numPages;zoomIn.disabled=!pdf||zoom>=2.5;zoomOut.disabled=!pdf||zoom<=1;num.disabled=!pdf;num.value=current;total.textContent=pdf?pdf.numPages:60;}
async function render(){
 if(!pdf)return;let ticket=++generation;
 if(renderTask)renderTask.cancel();
 status.textContent='Memuat halaman '+current+'…';controls();
 try{
 const p=await pdf.getPage(current);if(ticket!==generation)return;
 const initial=p.getViewport({scale:1});const displayScale=Math.min(Math.max(100,viewport.clientWidth-20),820)/initial.width*zoom;
 const view=p.getViewport({scale:displayScale});
 const ratio=Math.min(window.devicePixelRatio||1,2,2200/view.width,3000/view.height);
 canvas.width=Math.ceil(view.width*ratio);canvas.height=Math.ceil(view.height*ratio);canvas.style.width=view.width+'px';canvas.style.height=view.height+'px';holder.style.width=view.width+'px';holder.style.height=view.height+'px';links.replaceChildren();
 renderTask=p.render({canvas,canvasContext:canvas.getContext('2d'),viewport:view,transform:[ratio,0,0,ratio,0,0]});await renderTask.promise;
 if(ticket!==generation)return;
 const annotations=await p.getAnnotations({intent:'display'});
 if(ticket!==generation)return;
 for(const a of annotations){if(!a.rect||!a.url)continue;let url;try{url=new URL(a.url)}catch{continue}if(!['https:','http:'].includes(url.protocol))continue;
 const [x1,y1,x2,y2]=view.convertToViewportRectangle(a.rect);const anchor=document.createElement('a');anchor.href=url.href;anchor.target='_blank';anchor.rel='noopener noreferrer';anchor.title='Buka tautan e-book';anchor.setAttribute('aria-label','Buka tautan e-book');Object.assign(anchor.style,{left:Math.min(x1,x2)+'px',top:Math.min(y1,y2)+'px',width:Math.abs(x2-x1)+'px',height:Math.abs(y2-y1)+'px'});links.append(anchor);
 }
 status.textContent='Halaman '+current+' dari '+pdf.numPages+' · '+Math.round(zoom*100)+'%';
 }catch(e){if(e?.name!=='RenderingCancelledException'&&ticket===generation)status.textContent='Halaman tidak dapat dimuat. Silakan pilih Buka PDF atau Unduh PDF.'}
}
function go(n){if(!pdf)return;current=Math.min(pdf.numPages,Math.max(1,Math.round(Number(n)||1)));viewport.scrollTop=0;render();}
prev.onclick=()=>go(current-1);next.onclick=()=>go(current+1);num.onchange=()=>go(num.value);
zoomIn.onclick=()=>{zoom=Math.min(2.5,zoom+.25);render()};zoomOut.onclick=()=>{zoom=Math.max(1,zoom-.25);render()};
$('jumpChapter').onchange=e=>{if(e.target.value){go(e.target.value);e.target.value='';}};
let timer;window.addEventListener('resize',()=>{clearTimeout(timer);timer=setTimeout(render,160)});
controls();
pdfjs.getDocument({url:'/app/reader/english-kids.pdf',isEvalSupported:false,useWasm:false,stopAtErrors:false}).promise.then(d=>{pdf=d;controls();render();}).catch(()=>{status.textContent='Penampil PDF tidak dapat dimuat. Gunakan Buka PDF atau Unduh PDF.'});
