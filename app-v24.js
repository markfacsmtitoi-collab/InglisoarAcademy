const app=document.getElementById('app'), totalWords=topics.reduce((n,t)=>n+t.items.length,0);
const KEY='voleta-learning-v1';
function load(){try{const a=JSON.parse(localStorage.getItem(KEY)||'null');if(a&&a.learned&&a.games&&a.quizzes)return a}catch(e){}return {learned:{},games:{},quizzes:{},stars:0}}
let progress=load(),page='home',topic=0,wordIndex=0,game=null,quiz=null,listen=null,gameMode='match',audio=null;
function save(){try{localStorage.setItem(KEY,JSON.stringify(progress))}catch(e){}document.getElementById('stars').textContent=progress.stars}
const shuffle=a=>{let b=[...a];for(let i=b.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[b[i],b[j]]=[b[j],b[i]]}return b};
const current=()=>topics[topic].items, allIds=()=>current().map((_,i)=>i), wordKey=i=>topic+'-'+i;
function award(key,kind,n=1){if(!progress[kind][key]){progress[kind][key]=true;progress.stars+=n;save()}}
let voiceBusy=false;
const bgMusic=new Audio('audio/playground-music-v23.mp3');bgMusic.loop=true;bgMusic.volume=.67;bgMusic.preload='auto';
let musicOn=true;try{musicOn=localStorage.getItem('inglisoar-music')!=='off'}catch(e){}
let musicPlaying=false;
function musicButton(){let b=document.getElementById('musicToggle');if(!b)return;b.setAttribute('aria-pressed',String(musicOn));const pending=musicOn&&!musicPlaying&&!voiceBusy&&page!=='videoPlayer';b.setAttribute('aria-label',pending?'Putar musik':musicOn?'Matikan musik':'Nyalakan musik');b.title=pending?'Ketuk untuk memutar musik':musicOn?'Matikan musik':'Nyalakan musik';b.innerHTML=musicOn?'♫':'♪';b.classList.toggle('muted',!musicOn)}
function syncMusic(){musicButton();if(!musicOn||voiceBusy||page==='videoPlayer'||document.hidden){bgMusic.pause();musicPlaying=false;musicButton();return}bgMusic.play().then(()=>{musicPlaying=!bgMusic.paused;musicButton()}).catch(()=>{musicPlaying=false;musicButton()})}
function toggleMusic(){if(musicOn&&!musicPlaying&&!voiceBusy&&page!=='videoPlayer'){syncMusic();return}musicOn=!musicOn;try{localStorage.setItem('inglisoar-music',musicOn?'on':'off')}catch(e){}syncMusic()}
function finishVoice(){voiceBusy=false;syncMusic()}
function stopAudio(){window.inglisoarMic?.stop();if(audio){audio.pause();audio.currentTime=0;audio=null}if('speechSynthesis' in window)window.speechSynthesis.cancel();voiceBusy=false;queueMicrotask(syncMusic)}
function speak(w,slow=false){if(/^([1-9]|10)$/.test(w))w=topics[0].items[Number(w)-1][0];const label=document.getElementById('audioStatus');stopAudio();voiceBusy=true;syncMusic();const key=w.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');const clip=new Audio('audio/'+key+'.mp3');clip.playbackRate=slow?.75:1;audio=clip;clip.addEventListener('playing',()=>{if(label)label.textContent='Listen and repeat!'});clip.addEventListener('ended',()=>{if(audio!==clip)return;audio=null;if(label)label.textContent='Tekan lagi untuk mengulang.';finishVoice()});if(label)label.textContent='Memutar suara…';clip.play().catch(()=>{if(audio!==clip)return;if('speechSynthesis' in window){const u=new SpeechSynthesisUtterance(w);u.lang='en-US';u.rate=slow?.64:.84;u.onend=()=>{if(audio!==clip)return;audio=null;if(label)label.textContent='Tekan lagi untuk mengulang.';finishVoice()};u.onerror=()=>{if(audio!==clip)return;audio=null;if(label)label.textContent='Suara belum tersedia. Coba lagi.';finishVoice()};speechSynthesis.speak(u)}else{if(label)label.textContent='Audio belum tersedia. Coba lagi.';audio=null;finishVoice()}})}
window.inglisoarMic = (function () {
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  let rec = null, activeStatusId = null, activeBtnId = null;

  const norm = s => String(s || '').toLowerCase().replace(/[^a-z0-9\s]/g, '').replace(/\s+/g, ' ').trim();
  const esc = s => String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

  function setUi(state, text) {
    const st = activeStatusId && document.getElementById(activeStatusId);
    const btn = activeBtnId && document.getElementById(activeBtnId);
    if (st && text) st.textContent = text;
    if (btn) {
      btn.setAttribute('aria-pressed', String(state === 'listening'));
      btn.textContent = state === 'listening' ? '⏹ Mendengarkan...' : '🎤 Ucapkan';
    }
  }

  function stop() {
    if (rec) { try { rec.stop(); } catch (_) {} rec = null; }
    setUi('idle');
  }

  function toggle(expected, statusId, btnId) {
    if (rec) { stop(); setUi('idle', 'Perekaman dihentikan.'); return; }
    activeStatusId = statusId;
    activeBtnId = btnId;
    if (!SR) {
      setUi('idle', 'Browser belum mendukung mikrofon otomatis. Pakai "Sudah diucapkan".');
      return;
    }
    if (typeof stopAudio === 'function') stopAudio();

    rec = new SR();
    rec.lang = 'en-US';
    rec.interimResults = false;
    rec.maxAlternatives = 1;

    setUi('listening', 'Mendengarkan... ucapkan "' + expected + '"');

    rec.onresult = (e) => {
      const heard = e.results?.[0]?.[0]?.transcript?.trim() || '';
      const target = norm(expected), got = norm(heard);
      const ok = Boolean(target) && (got === target || got.includes(target) || target.includes(got));
      setUi('idle', ok
        ? 'Cocok! Terdengar "' + heard + '".'
        : 'Terdengar "' + heard + '" — coba lagi atau klik "Sudah diucapkan".');
      rec = null;
    };

    rec.onerror = (e) => {
      const msg = e.error === 'not-allowed'
        ? 'Izin mikrofon ditolak. Pakai "Sudah diucapkan".'
        : e.error === 'no-speech'
          ? 'Suara belum terdengar. Coba lagi.'
          : 'Gagal merekam (' + e.error + ').';
      setUi('idle', msg);
      rec = null;
    };

    rec.onend = () => {
      if (rec) { setUi('idle'); rec = null; }
    };

    try { rec.start(); } catch (_) {
      setUi('idle', 'Mikrofon tidak bisa dimulai. Pakai "Sudah diucapkan".');
      rec = null;
    }
  }

  return { toggle, stop, esc };
})();
document.addEventListener('pointerdown',e=>{if(!e.target.closest('#musicToggle')&&!musicPlaying)syncMusic()},{capture:true});
document.addEventListener('keydown',e=>{if(!e.target.closest?.('#musicToggle')&&!musicPlaying)syncMusic()},{capture:true});
document.addEventListener('visibilitychange',syncMusic);
function visual(w){const v=w[2];if(v[0]==='@')return `<img class="wordArt" src="art/${v.slice(1)}.webp" alt="">`;if(v[0]==='#')return `<span class="colorSample" style="background:${v}"></span>`;if(v==='!table')return '<span class="tableDrawing"><i></i><b></b><b></b></span>';if(/^\d+$/.test(v))return `<span class="numberArt">${v}</span>`;return `<span class="emojiArt">${v}</span>`}
function wordSentence(w){const lower=w[0].toLowerCase();if(topics[topic].bonus)return 'I like '+lower+'.'; if(topic===0)return 'I can count: '+lower+'.';if(topic===1)return 'It is '+lower+'.';if(topic===5)return 'This is my '+lower+'.';if(topic===6)return 'Touch your '+lower+'.';if(topic===7)return ({'Stand up':'I stand up.','Sit down':'I sit down.','Eat':'I eat.','Sleep':'I sleep.','Run':'I run.','Wake up':'I wake up.','Brush teeth':'I brush my teeth.','Read':'I read a book.','Play':'I play.'})[w[0]];return 'This is '+(/^[aeiou]/.test(lower)?'an ':'a ')+lower+'.'}
function go(next){stopAudio();page=next;render();syncMusic();window.scrollTo({top:0,behavior:'instant'})}
function choose(mode,n){topic=n;wordIndex=0;gameMode='match';if(mode==='play')newGame();if(mode==='quiz')newQuiz();go(mode)}
function showCatalog(mode){go(mode+'Catalog')}
function title(t,s,back='home'){return `<div class="screenHead"><button class="back" onclick="go('${back}')" aria-label="Kembali">‹</button><div><h1>${t}</h1><p>${s}</p></div></div>`}
function meter(n,total){return `<div class="meter" role="progressbar" aria-valuemin="0" aria-valuemax="${total}" aria-valuenow="${n}"><i style="width:${n/total*100}%"></i></div>`}
function topicProgress(i){return topics[i].items.filter((_,j)=>progress.learned[i+'-'+j]).length}
function headerChapter(){return `<div class="chapterMini" style="background:${topics[topic].color}"><img src="art/${topics[topic].art}.webp" alt=""><div><b>${topics[topic].bonus?'Bonus':'Chapter '+(topic+1)} · ${topics[topic].name}</b><small>${topics[topic].id}</small></div></div>`}
function render(){const nav=page==='writing'||(page==='worksheet'&&ws?.practice)?'worksheets':page.startsWith('worksheet')?'worksheets':page.startsWith('video')?'learn':page.endsWith('Catalog')?page.replace('Catalog',''):page;document.querySelectorAll('[data-nav]').forEach(b=>{b.classList.toggle('active',b.dataset.nav===nav);b.setAttribute('aria-current',b.dataset.nav===nav?'page':'false')});if(page==='home')home();else if(page==='worksheets')wsCatalog();else if(page==='writing')writingCatalog();else if(page==='worksheet')wsView();else if(page==='videoCatalog')videoCatalog();else if(page==='videoChapter')videoChapterList();else if(page==='videoPlayer')videoPlayer();else if(page.endsWith('Catalog'))catalog(page.replace('Catalog',''));else if(page==='learn')learn();else if(page==='play')play();else if(page==='quiz')quizView();else if(page==='rewards')rewards();else if(page==='parents')parents();save()}
function home(){
 const learned=Object.keys(progress.learned).length;
 const cards=[
  ['learn',"Let's Learn",'Lihat gambar & dengarkan kosakata','home-book',"showCatalog('learn')",'Belajar'],
  ['play',"Let's Play",'Cocokkan gambar & dengarkan','home-puzzle',"showCatalog('play')",'Bermain'],
  ['quiz','Quiz Time','Jawab soal & kumpulkan bintang','home-trophy',"showCatalog('quiz')",'Mulai kuis'],
  ['write','Writing Fun','Tebalkan tulisan dengan jari','home-pencil',"go('writing')",'Menulis'],
  ['worksheet','Worksheets','Latihan dari e-book','pencil',"go('worksheets')",'Kerjakan'],
  ['video','Watch & Learn',videos.length+' video pembelajaran','home-video',"go('videoCatalog')",'Tonton']
 ];
 const themeNames={2:'Animal Friends',3:'Fresh Vegetables',4:'Yummy Fruits!'};
 const themeArt={2:'animal-lion',3:'veg-carrot',4:'watermelon-fruit',9:'orange-juice'};
 app.innerHTML=`
 <div class="homeLanding">
  <section class="homeHero">
   <div class="homeHeroText">
    
    <h1>Fun and Easy<br class="heroBreak"> <em>English Learning</em><br class="heroBreak"> for Kids!</h1>
    <p>Learn, Play, Speak &amp; Explore English!</p>
    <button class="homeStart" onclick="showCatalog('learn')"><span>Mulai belajar</span><span class="startIcon" aria-hidden="true">▶</span></button>
   </div>
   <div class="homeHeroScene"><img class="heroKids" src="art/hero-reading-garden-v24.webp" alt="Empat anak membaca buku dan belajar bersama di taman dengan pelangi, bunga, dan kupu-kupu"></div>
  </section>
  ${installBanner()}
  <section class="homeSection" aria-labelledby="activities-title">
   <div class="homeTitle"><h2 id="activities-title">Let's explore!</h2><p>Pilih kegiatan belajarmu</p></div>
   <div class="homeActionGrid">${cards.map(([type,name,desc,art,action,cta])=>`<button class="homeAction action-${type}" onclick="${action}"><div class="actionArt"><img src="art/${art}.webp" alt=""></div><div class="actionCopy"><h3>${name}</h3><p>${desc}</p><span class="actionCta">${cta}</span></div></button>`).join('')}</div>
  </section>
  <section class="homeSection" aria-labelledby="topics-title">
   <div class="homeTitle homeTitleRow"><div><h2 id="topics-title">Explore Topics</h2><p>9 chapter e-book + bonus minuman</p></div><button class="homeTextButton" onclick="showCatalog('learn')">Semua tema</button></div>
   <div class="homeTopics">${topics.map((t,i)=>`<button class="homeTopic" onclick="choose('learn',${i})" style="--topic:${t.color}"><span class="topicArt"><img src="art/${themeArt[i]||t.art}.webp" alt=""></span><span class="topicCopy"><small>${t.bonus?'Bonus':'Chapter '+(i+1)}</small><b>${themeNames[i]||t.name}</b><span>${t.items.length} kata</span></span></button>`).join('')}</div>
  </section>
  <button class="homeProgress" onclick="go('rewards')">
   <div class="rewardArt"><img src="art/home-star.webp" alt=""></div><div class="rewardCopy"><h2>My Learning Adventure</h2><p>${learned} dari ${totalWords} kosakata dipelajari</p>${meter(learned,totalWords)}</div><div class="rewardStars"><b>⭐ ${progress.stars}</b><span>Lihat progress</span></div>
  </button>
  <div class="parentCall homeParent"><div>👨‍👩‍👧 <b>Untuk orang tua &amp; guru</b><p>Panduan penggunaan dan informasi e-book.</p></div><button class="secondary" onclick="go('parents')">Buka panduan</button></div>
 </div>`
}
function chapterCard(t,i,mode){const n=topicProgress(i),score=progress.quizzes[i]||0;return `<button class="chapterCard" onclick="choose('${mode}',${i})"><div class="chapterPic" style="background:${t.color}"><img src="art/${t.art}.webp" alt=""></div><div class="chapterInfo"><small>${t.bonus?'Bonus lesson':'Chapter '+(i+1)}</small><b>${t.name}</b><span>${t.id}</span><div class="chapterStatus">${mode==='learn'?n+'/'+t.items.length+' kata':mode==='play'?(progress.games[i+'-match']||progress.games[i+'-listen']?'✓ Pernah dimainkan':'2 permainan'):score?'Skor terbaik '+score+'/5':'5 soal'}</div></div></button>`}
function catalog(mode){const names={learn:"Let's Learn",play:"Let's Play",quiz:"Quiz Time"};app.innerHTML=`<div class="catalog">${title(names[mode],'Pilih chapter e-book atau materi bonus')}${mode==='play'?'<p class="instruction">Pilih tema, lalu mainkan Matching Game atau Listen & Choose.</p>':''}${mode==='learn'?'<button class="videoBanner catalogVideo" onclick="go(\'videoCatalog\')"><span class="videoBannerIcon">▶</span><span><b>Watch &amp; Learn</b><small>Pilih dari '+videos.length+' video</small></span><span class="videoBannerAction">Tonton</span></button>':''}<div class="chapterGrid">${topics.map((t,i)=>chapterCard(t,i,mode)).join('')}</div></div>`}
function learn(){const w=current()[wordIndex],sentence=wordSentence(w);app.innerHTML=`<div class="screen">${title("Let's Learn","Look, listen and say!",'learnCatalog')}${headerChapter()}${topics[topic].bonus?'<div class="bonusNote">⭐ Materi bonus · Di luar e-book asli</div>':'<button class="chapterVideo" onclick="watchChapter(topic)"><span>▶</span><b>Tonton video chapter '+(topic+1)+'</b><span class="chapterVideoLabel">Watch &amp; Learn</span></button>'}<div class="panel"><div class="counter">Kata ${wordIndex+1} dari ${current().length}</div>${meter(wordIndex+1,current().length)}<div class="picture" role="img" aria-label="${w[1]}">${visual(w)}</div><p class="word">${w[0]}</p><p class="translation">${w[1]}</p>${phoneticsCard(w[0])}<div class="speechButtons"><button class="primary audioBtn" onclick="speak(current()[wordIndex][0])">🔊 Listen</button><button class="secondary audioBtn" onclick="speak(current()[wordIndex][0],true)">🐢 Slow</button></div><div id="audioStatus" class="audioLabel" role="status">Dengarkan dan ucapkan bersama.</div><button class="sentenceCard" onclick="speak(wordSentence(current()[wordIndex]))"><span>🔊</span> <span>${sentence}<small>Ucapkan kalimatnya</small></span></button><button class="secondary traceShortcut" onclick="writingStart(topic,wordIndex)">✍️ Tulis kata ini</button><div class="actions"><button class="secondary" ${wordIndex===0?'disabled':''} onclick="moveWord(-1)">Sebelumnya</button><button class="primary" onclick="moveWord(1)">${wordIndex===current().length-1?'Selesai':'Selanjutnya'}</button></div></div></div>`}
function moveWord(n){stopAudio();if(n>0)award(wordKey(wordIndex),'learned');if(wordIndex+n>=current().length){app.innerHTML=`<div class="screen">${title("Let's Learn","Chapter selesai",'learnCatalog')}<div class="panel result"><div class="resultIcon">🌟</div><h2>Great job!</h2><p>Kamu sudah membaca semua ${topics[topic].name}!</p><div class="actions"><button class="secondary" onclick="showCatalog('learn')">Chapter lain</button><button class="primary" onclick="choose('play',topic)">Let's Play</button></div><button class="secondary" onclick="choose('learn',topic)">Ulangi materi</button></div></div>`;return}wordIndex=Math.max(0,wordIndex+n);learn()}
function newGame(){const ids=shuffle(allIds()).slice(0,4);game={pics:shuffle(ids),words:shuffle(ids),selected:null,matched:new Set(),wrong:null,message:'Pilih gambar, lalu pilih kata yang cocok.',good:false,done:false}}
function gameSwitch(mode){stopAudio();gameMode=mode;if(mode==='match')newGame();else newListen();play()}
function gameHeader(){return `${title("Let's Play","Bermain sambil belajar",'playCatalog')}${headerChapter()}<div class="gameTabs"><button class="${gameMode==='match'?'active':''}" onclick="gameSwitch('match')">🧩 Matching</button><button class="${gameMode==='listen'?'active':''}" onclick="gameSwitch('listen')">🔊 Listen & Choose</button></div>`}
function play(){if(gameMode==='listen'){listenView();return}if(game.done){gameResult('Matching Game','Semua 4 pasangan berhasil dicocokkan.',4);return}const card=(i,type)=>{const match=game.matched.has(i),selected=game.selected===i&&type==='pic',wrong=game.wrong===i&&type==='word';return `<button class="matchCard ${type==='pic'?'pic':''} ${match?'matched':''} ${selected?'selected':''} ${wrong?'wrong':''}" ${match?'disabled':''} ${type==='pic'?'aria-label="'+current()[i][1]+'"':''} onclick="${type==='pic'?'pickPic':'pickWord'}(${i})">${type==='pic'?visual(current()[i]):current()[i][0]}${match?' <span class="tick">✓</span>':''}</button>`};app.innerHTML=`<div class="screen">${gameHeader()}<div class="panel"><div class="counter">${game.matched.size} / 4 pasangan</div>${meter(game.matched.size,4)}<h2 class="prompt">Match the pictures!</h2><div class="gameGrid"><div class="gameCol">${game.pics.map(i=>card(i,'pic')).join('')}</div><div class="gameCol">${game.words.map(i=>card(i,'word')).join('')}</div></div><p class="feedback ${game.good?'good':game.wrong!==null?'bad':''}" role="status">${game.message}</p><button class="secondary" onclick="newGame();play()">Mulai ulang</button></div></div>`}
function pickPic(i){if(game.matched.has(i))return;game.selected=i;game.wrong=null;game.good=false;game.message='Sekarang pilih kata bahasa Inggrisnya.';play()}
function pickWord(i){if(game.matched.has(i))return;if(game.selected===null){game.message='Pilih gambar terlebih dahulu.';play();return}if(game.selected===i){game.matched.add(i);game.selected=null;game.wrong=null;game.good=true;game.message='Great job! Cocok!';if(game.matched.size===4){game.done=true;award(topic+'-match','games',4)}}else{game.wrong=i;game.good=false;game.message='Try again! Coba kata yang lain.'}play()}
function gameResult(name,msg,score){app.innerHTML=`<div class="screen">${gameHeader()}<div class="panel result"><div class="resultIcon">🏅</div><h2>Well done!</h2><p>${msg}</p><div class="score">${score} / 4</div><p class="audioLabel">Bintang game diberikan satu kali saat semua jawaban benar.</p><div class="actions"><button class="secondary" onclick="gameSwitch(gameMode)">Main lagi</button><button class="primary" onclick="choose('quiz',topic)">Quiz Time</button></div></div></div>`}
function questionSet(n){return shuffle(allIds()).slice(0,n).map(i=>({id:i,options:shuffle([i,...shuffle(allIds().filter(j=>j!==i)).slice(0,2)])}))}
function newListen(){listen={questions:questionSet(4),i:0,chosen:null,score:0,done:false}}
function options(q,chosen,handler){return `<div class="choices">${q.options.map(i=>`<button aria-label="${current()[i][1]}" class="choice ${chosen!==null&&i===q.id?'correct':chosen!==null&&i===chosen?'incorrect':''}" ${chosen!==null?'disabled':''} onclick="${handler}(${i})">${visual(current()[i])}</button>`).join('')}</div>`}
function listenView(){if(listen.done){gameResult('Listen & Choose','Kamu menyelesaikan latihan listening!',listen.score);return}const q=listen.questions[listen.i],chosen=listen.chosen;app.innerHTML=`<div class="screen">${gameHeader()}<div class="panel"><div class="counter">Soal ${listen.i+1} / 4</div>${meter(listen.i+1,4)}<h2 class="prompt">Listen and choose!</h2><button class="primary audioBtn" onclick="speak(current()[listen.questions[listen.i].id][0])">🔊 Putar suara</button><p id="audioStatus" class="audioLabel" role="status">Dengarkan kata, lalu pilih gambar.</p>${options(q,chosen,'answerListen')}<p class="feedback ${chosen===q.id?'good':chosen!==null?'bad':''}" role="status">${chosen===null?'Tap the picture!':chosen===q.id?'Correct! Hebat!':'Good try! Jawabannya '+current()[q.id][0]+'.'}</p><button class="primary" ${chosen===null?'disabled':''} onclick="nextListen()">${listen.i===3?'Lihat hasil':'Selanjutnya'}</button></div></div>`}
function answerListen(i){if(listen.chosen!==null)return;listen.chosen=i;if(i===listen.questions[listen.i].id)listen.score++;listenView()}
function nextListen(){if(listen.chosen===null)return;if(listen.i===3){listen.done=true;if(listen.score===4)award(topic+'-listen','games',4)}else{listen.i++;listen.chosen=null}listenView()}
function newQuiz(){quiz={questions:questionSet(5),i:0,chosen:null,score:0,done:false,answers:[]}}
function quizView(){if(quiz.done){app.innerHTML=`<div class="screen">${title("Quiz Time","Hasil latihan",'quizCatalog')}${headerChapter()}<div class="panel result"><div class="resultIcon">${quiz.score===5?'🏆':'🌟'}</div><h2>${quiz.score===5?'Amazing!':'Well done!'}</h2><div class="score">${quiz.score} / 5 benar · ${quiz.score*20}%</div><p>Skor terbaik chapter ini: ${progress.quizzes[topic]||0}/5</p><div class="reviewList">${quiz.answers.map((a,i)=>`<div><span>${a.right?'✅':'💛'} ${i+1}. ${current()[a.id][0]}</span><span>${a.right?'Benar':'Jawaban: '+current()[a.id][1]}</span></div>`).join('')}</div><div class="actions"><button class="secondary" onclick="newQuiz();quizView()">Ulangi quiz</button><button class="primary" onclick="showCatalog('quiz')">Chapter lain</button></div></div></div>`;return}const q=quiz.questions[quiz.i],w=current()[q.id],chosen=quiz.chosen;app.innerHTML=`<div class="screen">${title("Quiz Time","Pilih gambar yang benar",'quizCatalog')}${headerChapter()}<div class="panel"><div class="counter">Soal ${quiz.i+1} dari 5 · Benar ${quiz.score}</div>${meter(quiz.i+1,5)}<h2 class="prompt">Find: ${w[0]}</h2><button class="secondary audioBtn" onclick="speak(current()[quiz.questions[quiz.i].id][0])">🔊 Listen</button><div id="audioStatus" class="audioLabel" role="status">Pilih gambar yang sesuai.</div>${options(q,chosen,'answerQuiz')}<p class="feedback ${chosen===q.id?'good':chosen!==null?'bad':''}" role="status">${chosen===null?'Tap the picture!':chosen===q.id?'Correct! Hebat!':'Good try! Jawabannya '+w[0]+'.'}</p><button class="primary" ${chosen===null?'disabled':''} onclick="nextQuiz()">${quiz.i===4?'Lihat hasil':'Soal berikutnya'}</button></div></div>`}
function answerQuiz(i){if(quiz.chosen!==null)return;quiz.chosen=i;const id=quiz.questions[quiz.i].id,right=i===id;if(right)quiz.score++;quiz.answers.push({id,right});quizView()}
function nextQuiz(){if(quiz.chosen===null)return;if(quiz.i===4){quiz.done=true;const prev=progress.quizzes[topic]||0;if(quiz.score>prev){progress.quizzes[topic]=quiz.score;progress.stars+=quiz.score-prev;save()}}else{quiz.i++;quiz.chosen=null}quizView()}
function showRewards(){go('rewards')}
function rewards(){app.innerHTML=`<div class="screen">${title('My Progress','Pencapaian pada perangkat ini')}<div class="panel"><div class="resultIcon">⭐</div><h2 class="word">${progress.stars} bintang</h2><p class="translation">${Object.keys(progress.learned).length} / ${totalWords} kosakata</p>${meter(Object.keys(progress.learned).length,totalWords)}<div class="progressList">${topics.map((t,i)=>`<div class="progressRow"><img src="art/${t.art}.webp" alt=""><div><b>${t.name}</b><small>${topicProgress(i)}/${t.items.length} kata · Quiz ${progress.quizzes[i]||0}/5 · Worksheet ${progress.worksheets?.[i]?'✓':'–'}</small>${meter(topicProgress(i),t.items.length)}</div></div>`).join('')}</div><p class="audioLabel">Progress disimpan di browser ini, tanpa akun atau data pribadi. Bisa hilang jika penyimpanan browser dihapus.</p><button class="secondary" onclick="go('parents')">Panduan orang tua</button></div></div>`}
function parents(){app.innerHTML=`<div class="screen">${title('Parents & Teachers','Panduan pendamping belajar')}<div class="panel parentPanel"><img class="parentArt" src="ebook-kids.webp" alt="Anak-anak sedang membaca dan menulis"><h2>Belajar 5–10 menit bersama</h2><ol><li>Pilih chapter yang sedang dipelajari di e-book.</li><li>Dengarkan kosakata, lalu ajak anak mengulang.</li><li>Mainkan matching atau listening game bersama anak.</li><li>Kerjakan quiz tanpa menekan anak. Rayakan setiap kemajuan.</li></ol><h3>Tentang aplikasi</h3><p>Versi awal pendamping e-book <i>Fun and Easy English Learning Activities for Kids</i>. Materi berupa adaptasi kosakata dari sembilan chapter, dengan Favorite Drinks sebagai materi bonus di luar e-book asli. Audio menggunakan file suara bahasa Inggris sintetis dan proses pengucapan tidak dinilai otomatis.</p><p>Progress tersimpan hanya di browser perangkat. Tidak ada akun anak atau pengumpulan nama dalam fitur belajar. Video YouTube adalah layanan pihak ketiga yang memerlukan internet. Pendampingan orang tua atau guru disarankan.</p><h3>E-book lengkap</h3><p>Worksheet interaktif tersedia di aplikasi. E-book lengkap juga menyediakan halaman cetak, flashcards, bingo, panduan, dan evaluasi.</p><a class="primary" href="https://lynk.id/voletaenglishcourse/pv8ymd28v381" target="_blank" rel="noopener noreferrer">Lihat e-book</a><hr><p>Voleta Shabrina · Sonia Ramadani · Hayatil Mufida</p></div></div>`}
// Activity sequence adapted from ebook printed pages 9–34; counts and letters from its answer key.
const wsSpecs=[
 {listen:['One','Three','Five','Two','Four','Six'],say:['One','Two','Three','Four','Five'],trace:['1','2','3','4','5','6','7','8','9','10'],fill:[['1  2  _  4  5','3'],['6  _  8  9  10','7']],count:[['●',3],['●',5]],draw:'Gambar balon, lalu hitung dan ucapkan: There are ___ balloons.'},
 {listen:['Red','Blue','Yellow','Green'],say:['Red','Blue','Yellow'],trace:['red','blue','yellow','green'],fill:[['R _ d','e'],['B l _ e','u'],['Y e l l _ w','o']],color:[['apple','Red'],['leaf','Green'],['sun','Yellow']],draw:'Gambar benda favoritmu. Warnai dan ucapkan: It is ___.'},
 {listen:['Cat','Dog','Fish','Cow'],say:['Cat','Dog','Fish','Cow'],trace:['cat','dog','cow','lion'],fill:[['C _ t','a'],['D _ g','o'],['F i _ h','s'],['L i _ n','o']],count:[['🐱',3],['🐟',4]],draw:'Gambar hewan favoritmu dan ucapkan: This is a ___.'},
 {listen:['Carrot','Tomato','Corn','Onion'],say:['Carrot','Tomato','Corn','Onion'],trace:['carrot','tomato','corn','onion'],fill:[['C _ r r o t','a'],['T o m _ t o','a'],['C o _ n','r'],['O n i _ n','o']],count:[['🥕',4],['🌽',2]],draw:'Gambar sayuran favoritmu dan ucapkan: This is a ___.'},
 {listen:['Apple','Banana','Grape','Mango'],say:['Apple','Banana','Grape','Mango'],trace:['apple','banana','mango','grape'],fill:[['A p p _ e','l'],['B a n a n _','a'],['M a n g _','o'],['G r a p _','e']],count:[['🍎',3],['🍌',2]],draw:'Gambar buah favoritmu dan ucapkan: This is a ___. It is ___.'},
 {listen:['Father','Mother','Baby','Sister'],say:['Father','Mother','Baby'],trace:['father','mother','baby','sister'],fill:[['F _ t h e r','a'],['M _ t h e r','o'],['B a _ y','b'],['S i s t _ r','e']],count:[['👩',2],['👶',3]],draw:'Gambar keluargamu dan ucapkan: This is my ___.'},
 {listen:['Nose','Ear','Head'],say:['Nose','Head','Hand'],trace:['eye','ear','nose','hand'],fill:[['E _ e','y'],['E a _','r'],['N o _ e','s'],['H a _ d','n']],count:[['●',2],['●',5]],draw:'Gambar wajah dan sebutkan bagian tubuh: This is my ___.'},
 {listen:['Stand up','Sit down','Eat','Sleep'],say:['Eat','Sleep','Run'],act:[['Run','I run.'],['Sit down','I sit.'],['Stand up','I stand.'],['Eat','I eat.']],draw:'Gambar satu aktivitas. Peragakan, ucapkan kalimatnya, lalu minta teman menebak.'},
 {listen:['Book','Pencil','Bag','Table'],say:['Book','Pencil','Bag'],trace:['book','pencil','bag'],count:[['✏️',3],['📘',2]],draw:'Gambar benda kelas favoritmu, lalu ucapkan: This is a ___.'},
 {listen:['Water','Milk','Orange juice','Strawberry smoothie','Chocolate milk'],say:['Water','Milk','Orange juice'],trace:['water','milk','juice'],fill:[['W _ t e r','a'],['M _ l k','i'],['J u _ c e','i']],count:[['🥛',3],['🧃',2]],draw:'Gambar minuman kesukaanmu, lalu ucapkan: I like ___.'}
];
let ws=null,wsPen='#173d79',wsHasInk=false,wsColor=null,wsTool='pen';
progress.worksheets=progress.worksheets||{};
const wsDone=i=>progress.worksheets[i]||null;
function wsCatalog(){app.innerHTML='<div class="catalog">'+title('Worksheets','9 chapter dari e-book + bonus minuman')+'<div class="wsIntro"><span>✏️</span><div><b>Listen, trace, count &amp; draw!</b><p>Gunakan jari atau mouse. Latihan bebas dikerjakan bersama pendamping.</p></div></div><button class="videoBanner writingBanner" onclick="go(\'writing\')"><span class="videoBannerIcon">✍️</span><span><b>Writing Fun</b><small>Langsung latihan menebalkan tulisan</small></span><span class="videoBannerAction">Menulis</span></button><div class="chapterGrid">'+topics.map((t,i)=>'<button class="chapterCard" onclick="wsStart('+i+')"><div class="chapterPic" style="background:'+t.color+'"><img src="art/'+t.art+'.webp" alt=""></div><div class="chapterInfo"><small>'+(t.bonus?'Bonus · Materi tambahan':'Chapter '+(i+1)+' · hal. '+(9+3*i)+'–'+(10+3*i))+'</small><b>'+t.name+'</b><span>'+t.id+'</span><div class="chapterStatus">'+(wsDone(i)?'✓ Selesai · '+wsDone(i).correct+'/'+wsDone(i).total+' benar':'Buka worksheet')+'</div></div></button>').join('')+'</div></div>'}
function writingCatalog(){app.innerHTML='<div class="catalog">'+title('Writing Fun','Tebalkan bayangan huruf dan angka')+'<div class="wsIntro"><span>✍️</span><div><b>Trace, write &amp; erase!</b><p>Pilih tema. Ikuti bayangan tulisan dengan jari atau mouse. Gunakan penghapus jika salah.</p></div></div><div class="chapterGrid">'+topics.map((t,i)=>'<button class="chapterCard" onclick="writingStart('+i+')"><div class="chapterPic" style="background:'+t.color+'"><img src="art/'+t.art+'.webp" alt=""></div><div class="chapterInfo"><small>'+(t.bonus?'Bonus':'Chapter '+(i+1))+'</small><b>'+t.name+'</b><span>'+t.id+'</span><div class="chapterStatus">'+(i===0?'20 latihan':t.items.length+' kata')+'</div></div></button>').join('')+'</div></div>'}
function writingStart(i,one){const words=one===undefined?(i===0?[...Array.from({length:10},(_,j)=>String(j+1)),...topics[i].items.map(w=>w[0].toLowerCase())]:topics[i].items.map(w=>w[0].toLowerCase())):[topics[i].items[one][0].toLowerCase()];ws={chapter:i,tasks:words.map(n=>({type:'trace',n})),index:0,checked:0,correct:0,marked:false,complete:false,practice:true,returnLearn:one!==undefined};go('worksheet')}
function wsItem(n){return topics[ws.chapter].items.find(w=>w[0]===n)||[n,n,n]}
function wsAudio(n){return ws.chapter===6?'Touch your '+n.toLowerCase():n}
function wsStart(i){let s=wsSpecs[i], tasks=[];
 s.listen.forEach(n=>tasks.push({type:'listen',n,opts:shuffle(s.listen)}));
 s.say.forEach(n=>tasks.push({type:'say',n}));
 // Read aloud uses all vocabulary available in the app for this chapter.
 const readLists={2:'Cat,Dog,Cow,Goat,Chicken,Duck,Bird,Fish,Elephant,Tiger,Lion,Horse,Rabbit,Monkey,Snake,Frog,Sheep,Deer,Zebra,Giraffe',3:'Carrot,Spinach,Cabbage,Tomato,Potato,Onion,Corn,Broccoli,Cucumber,Eggplant,Chili,Garlic,Lettuce,Pumpkin,Green bean,Pea,Mushroom,Sweet potato,Radish,Celery',4:'Apple,Banana,Orange,Mango,Watermelon,Pineapple,Papaya,Grape,Strawberry,Lemon,Lime,Coconut,Avocado,Guava,Dragon fruit,Rambutan,Durian,Cherry,Peach,Pear',8:'Book,Pencil,Bag,Table'};tasks.push({type:'read',words:readLists[i]?readLists[i].split(','):topics[i].items.map(w=>w[0])});
 (s.trace||[]).forEach(n=>tasks.push({type:'trace',n}));
 (s.fill||[]).forEach(([n,answer])=>{let pool=/^\d$/.test(answer)?['2','3','5','7','9']:['a','b','d','e','h','i','l','n','o','r','s','u','y'];tasks.push({type:'fill',n,answer,opts:shuffle([answer,...shuffle(pool.filter(x=>x!==answer)).slice(0,2)])})});
 (s.count||[]).forEach(([symbol,answer])=>tasks.push({type:'count',symbol,answer:String(answer),opts:shuffle([String(answer),...shuffle(['1','2','3','4','5','6'].filter(x=>x!==String(answer))).slice(0,2)])}));
 (s.color||[]).forEach(([n,answer])=>tasks.push({type:'color',n,answer,opts:shuffle(['Red','Blue','Yellow','Green'])}));
 (s.act||[]).forEach(([n,sentence])=>tasks.push({type:'act',n,sentence}));
 tasks.push({type:'draw',n:s.draw});
 ws={chapter:i,tasks,index:0,checked:0,correct:0,marked:false,complete:false};go('worksheet')}
function wsHead(){let t=topics[ws.chapter];if(ws.practice)return title('Writing Fun',t.name+' · Ikuti bayangan tulisan',ws.returnLearn?'learn':'writing');return title('Worksheets',(t.bonus?'Bonus · '+t.name:'Chapter '+(ws.chapter+1)+' · '+t.name+' · e-book hal. '+(9+3*ws.chapter)+'–'+(10+3*ws.chapter)),'worksheets') }
function wsView(){if(!ws){go('worksheets');return}if(ws.complete&&ws.practice){app.innerHTML='<div class="screen">'+wsHead()+'<div class="panel result"><div class="resultIcon">🌟</div><h2>Great writing!</h2><p>Kamu menyelesaikan '+ws.tasks.length+' latihan menulis. Periksa bersama pendamping ya!</p><div class="actions"><button class="secondary" onclick="writingStart('+ws.chapter+')">Latihan lagi</button><button class="primary" onclick="go(\'writing\')">Tema lain</button></div></div></div>';return}if(ws.complete){app.innerHTML='<div class="screen">'+wsHead()+'<div class="panel result"><div class="resultIcon">🌟</div><h2>Great job!</h2><p>Worksheet '+topics[ws.chapter].name+' selesai.</p><div class="score">'+ws.correct+' / '+ws.checked+' benar</div><p>Skor hanya untuk listening, melengkapi, menghitung dan mewarnai. Latihan bebas dicatat sebagai selesai tanpa penilaian otomatis.</p><div class="actions"><button class="secondary" onclick="wsStart('+ws.chapter+')">Ulangi</button><button class="primary" onclick="go(\'worksheets\')">Chapter lain</button></div></div></div>';return}
 const q=ws.tasks[ws.index], labels={listen:['Listen and circle','Dengarkan suara dan pilih gambar yang benar.'],say:['Look and say','Lihat gambar, dengarkan, lalu ucapkan.'],read:['Read aloud','Baca kata dengan suara keras. Ketuk untuk mendengar.'],trace:['Trace the words','Tebalkan tulisan dengan jari atau mouse.'],fill:['Fill in the missing '+(ws.chapter===0?'number':'letter'),'Lengkapi bagian yang kosong.'],count:['Count and write','Hitung benda lalu pilih angkanya.'],color:['Color the picture','Pilih warna yang tepat untuk gambar.'],act:['Act and say','Peragakan kegiatan dan ucapkan kalimatnya.'],draw:['Draw and say',q.n]};
 ws.marked=false;wsHasInk=false;wsColor=null;let inner='';
 if(q.type==='listen'){inner='<button class="primary audioBtn" onclick="speak(wsAudio(ws.tasks[ws.index].n))">🔊 Putar suara</button><p id="audioStatus" class="audioLabel">Dengarkan lalu pilih.</p><div class="wsChoices">'+q.opts.map((n,i)=>'<button class="wsChoice wsPic" aria-label="'+wsItem(n)[1]+'" onclick="wsAnswer('+i+',this)">'+visual(wsItem(n))+'</button>').join('')+'</div>'}
 else if(q.type==='fill'||q.type==='count'){inner=(q.type==='fill'?'<div class="wsMissing">'+q.n+'</div>':'<div class="wsCount">'+Array(Number(q.answer)).fill('<span>'+q.symbol+'</span>').join('')+'</div>')+'<div class="wsChoices">'+q.opts.map((n,i)=>'<button class="wsChoice" onclick="wsAnswer('+i+',this)">'+n.toUpperCase()+'</button>').join('')+'</div>'}
 else if(q.type==='say'||q.type==='act'){const sentence=q.sentence||(ws.chapter===9?'I like '+q.n.toLowerCase()+'.':ws.chapter===0?q.n:ws.chapter===1?'It is '+q.n.toLowerCase()+'.':ws.chapter===5?'This is my '+q.n.toLowerCase()+'.':ws.chapter===6?'Touch your '+q.n.toLowerCase():ws.chapter===7?'I '+q.n.toLowerCase()+'.':'This is '+(/^[aeiou]/i.test(q.n)?'an ':'a ')+q.n.toLowerCase()+'.');inner='<div class="wsBigVisual">'+visual(wsItem(q.n))+'</div><div class="wsSentence">'+sentence+'</div><button class="secondary" onclick="speak('+JSON.stringify(sentence).replace(/"/g,'&quot;')+')">🔊 Dengarkan</button><p class="audioLabel">Ucapkan sendiri dengan bantuan pendamping.</p>';const micTarget=q.type==='act'?(sentence||q.n||''):(q.n||'');const micSafe=window.inglisoarMic.esc(micTarget).replace(/'/g,'&#39;');inner+='<div class="speechButtons"><button type="button" class="secondary audioBtn" id="wsMicBtn" aria-pressed="false" onclick="window.inglisoarMic.toggle(\''+micSafe+'\',\'wsMicStatus\',\'wsMicBtn\')">🎤 Ucapkan</button></div><p id="wsMicStatus" class="audioLabel" role="status">Ucapkan sendiri dengan bantuan pendamping.</p>';}
 else if(q.type==='read'){inner='<div class="wsRead">'+q.words.map((n,i)=>'<button onclick="speak(ws.tasks[ws.index].words['+i+'])">🔊 '+n+'</button>').join('')+'</div>'}
 else if(q.type==='trace'||q.type==='draw'){const h=q.type==='trace'?240:380;inner=(q.type==='trace'?'<div class="tracePrompt"><button class="secondary" onclick="speak(ws.tasks[ws.index].n,true)">🔊 Listen to the word</button></div>':'')+'<div class="wsCanvasBox traceBoard"><canvas id="wsGuide" width="720" height="'+h+'" aria-hidden="true"></canvas><canvas id="wsCanvas" width="720" height="'+h+'" aria-label="'+(q.type==='trace'?'Area menebalkan tulisan':'Area menggambar')+'"></canvas></div><div class="wsTools" role="group" aria-label="Alat menulis"><button class="traceTool selected" id="tracePen" onclick="wsSelectTool(\'pen\')" aria-pressed="true">✏️ Pena</button><button class="traceTool" id="traceEraser" onclick="wsSelectTool(\'erase\')" aria-pressed="false">▱ Penghapus</button><button class="traceTool" onclick="wsClear()">↻ Hapus semua</button></div><div class="wsTools wsPalette">'+['#173d79','#e33d47','#50aa57','#f7a820','#8c60c9'].map(c=>'<button class="wsSwatch '+(c===wsPen?'selected':'')+'" aria-label="Warna pena '+c+'" style="--pen:'+c+'" onclick="wsSetPen(\''+c+'\',this)"></button>').join('')+'</div><p class="audioLabel">Penghapus hanya menghapus tulisanmu, bayangannya tetap ada. Selesaikan bersama pendamping.</p>'}
 else if(q.type==='color'){inner='<div class="wsCanvasBox wsColorBox"><canvas id="wsColorCanvas" width="420" height="250" aria-label="Gambar '+q.n+'"></canvas></div><div class="wsChoices">'+q.opts.map((n,i)=>'<button class="wsChoice wsColorChoice" onclick="wsAnswer('+i+',this)"><span style="background:'+wsItem(n)[2]+'"></span>'+n+'</button>').join('')+'</div>'}
 const graded=['listen','fill','count','color'].includes(q.type);
 app.innerHTML='<div class="screen">'+wsHead()+'<div class="panel wsPanel"><div class="counter">Aktivitas '+(ws.index+1)+' / '+ws.tasks.length+'</div>'+meter(ws.index+1,ws.tasks.length)+'<h2 class="prompt">'+labels[q.type][0]+'</h2><p class="wsInstruction">'+labels[q.type][1]+'</p>'+inner+'<p class="feedback" id="wsFeedback" role="status"></p><button id="wsNext" class="primary" '+(graded||q.type==='trace'||q.type==='draw'?'disabled':'')+' onclick="wsNext()">'+(graded?'Selanjutnya':q.type==='say'||q.type==='act'||q.type==='read'?'Sudah diucapkan':'Selesai')+'</button></div></div>';
 if(q.type==='trace'||q.type==='draw')wsCanvasInit();
 if(q.type==='color')wsPaintColor('#fff');
}
function wsAnswer(i,btn){if(ws.marked)return;let q=ws.tasks[ws.index],chosen=q.opts[i],correct=chosen===(q.type==='listen'?q.n:q.answer);ws.marked=true;ws.checked++;if(correct)ws.correct++;
 let f=document.getElementById('wsFeedback');f.className='feedback '+(correct?'good':'bad');f.textContent=correct?'Great job! Benar!':'Good try! Jawaban yang benar: '+(q.type==='listen'?q.n:q.answer.toUpperCase());document.querySelectorAll('.wsChoice').forEach((el,j)=>{el.disabled=true;if(q.opts[j]===(q.type==='listen'?q.n:q.answer))el.classList.add('wsCorrect');else if(j===i)el.classList.add('wsWrong')});if(q.type==='color')wsPaintColor(wsItem(chosen)[2]);document.getElementById('wsNext').disabled=false}
function wsNext(){window.inglisoarMic?.stop();const q=ws.tasks[ws.index];if(['listen','fill','count','color'].includes(q.type)&&!ws.marked)return;if(['trace','draw'].includes(q.type)&&!wsHasInk)return;stopAudio();if(ws.index+1===ws.tasks.length){ws.complete=true;let old=wsDone(ws.chapter);if(!ws.practice&&(!old||ws.correct>old.correct)){if(!old)progress.stars+=3;progress.worksheets[ws.chapter]={correct:ws.correct,total:ws.checked};save()}}else ws.index++;wsView();syncMusic();window.scrollTo({top:0,behavior:'instant'})}
function wsSelectTool(tool){wsTool=tool;for(const [id,selected] of [['tracePen',tool==='pen'],['traceEraser',tool==='erase']]){const el=document.getElementById(id);if(el){el.classList.toggle('selected',selected);el.setAttribute('aria-pressed',String(selected))}}let c=document.getElementById('wsCanvas');if(c)c.classList.toggle('eraserActive',tool==='erase')}
function wsSetPen(c,btn){wsPen=c;document.querySelectorAll('.wsSwatch').forEach(el=>el.classList.toggle('selected',el===btn));wsSelectTool('pen')}
function wsGuideDraw(){const c=document.getElementById('wsGuide'),ctx=c.getContext('2d'),q=ws.tasks[ws.index];ctx.clearRect(0,0,c.width,c.height);ctx.fillStyle='#fff';ctx.fillRect(0,0,c.width,c.height);if(q.type!=='trace')return;ctx.font='bold 132px Arial';let size=Math.min(132,132*630/ctx.measureText(q.n).width);ctx.font='bold '+size+'px Arial';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle='#dce2eb';ctx.fillText(q.n,360,115);ctx.strokeStyle='#b7c5d8';ctx.lineWidth=2;ctx.setLineDash([5,5]);ctx.strokeText(q.n,360,115);ctx.strokeStyle='#d6e2ef';ctx.beginPath();ctx.moveTo(22,194);ctx.lineTo(698,194);ctx.stroke();ctx.setLineDash([])}
function wsClear(){const c=document.getElementById('wsCanvas');if(!c)return;c.getContext('2d').clearRect(0,0,c.width,c.height);wsHasInk=false;document.getElementById('wsNext').disabled=true}
function wsUpdateInk(){const c=document.getElementById('wsCanvas'),d=c.getContext('2d').getImageData(0,0,c.width,c.height).data;wsHasInk=false;for(let i=3;i<d.length;i+=4)if(d[i]){wsHasInk=true;break}document.getElementById('wsNext').disabled=!wsHasInk}
function wsCanvasInit(){const c=document.getElementById('wsCanvas'),ctx=c.getContext('2d',{willReadFrequently:true});wsGuideDraw();wsClear();wsSelectTool('pen');let drawing=false,last=null;function pos(e){let r=c.getBoundingClientRect();return [(e.clientX-r.left)*c.width/r.width,(e.clientY-r.top)*c.height/r.height]}function segment(from,to){ctx.globalCompositeOperation=wsTool==='erase'?'destination-out':'source-over';ctx.lineCap='round';ctx.lineJoin='round';ctx.lineWidth=wsTool==='erase'?39:10;ctx.strokeStyle=wsPen;ctx.fillStyle=wsPen;ctx.beginPath();ctx.moveTo(...from);ctx.lineTo(...to);ctx.stroke();ctx.beginPath();ctx.arc(to[0],to[1],ctx.lineWidth/2,0,Math.PI*2);ctx.fill();ctx.globalCompositeOperation='source-over'}
c.addEventListener('pointerdown',e=>{e.preventDefault();c.setPointerCapture(e.pointerId);drawing=true;last=pos(e);segment(last,last);if(wsTool==='pen'){wsHasInk=true;document.getElementById('wsNext').disabled=false}});c.addEventListener('pointermove',e=>{if(!drawing)return;let p=pos(e);segment(last,p);last=p});for(let n of ['pointerup','pointercancel','lostpointercapture'])c.addEventListener(n,()=>{if(drawing){drawing=false;wsUpdateInk()}})}
function wsPaintColor(color){let c=document.getElementById('wsColorCanvas'),ctx=c.getContext('2d'),q=ws.tasks[ws.index];ctx.clearRect(0,0,420,250);ctx.lineWidth=5;ctx.strokeStyle='#173d79';ctx.fillStyle=color;ctx.beginPath();if(q.n==='apple'){ctx.moveTo(210,78);ctx.bezierCurveTo(95,20,80,150,146,210);ctx.bezierCurveTo(170,231,193,217,210,211);ctx.bezierCurveTo(230,217,255,231,277,209);ctx.bezierCurveTo(340,143,325,20,210,78);ctx.closePath();ctx.fill();ctx.stroke();ctx.beginPath();ctx.moveTo(210,78);ctx.quadraticCurveTo(200,45,224,23);ctx.stroke()}else if(q.n==='leaf'){ctx.moveTo(97,192);ctx.quadraticCurveTo(100,38,320,38);ctx.quadraticCurveTo(306,213,97,192);ctx.closePath();ctx.fill();ctx.stroke();ctx.beginPath();ctx.moveTo(77,214);ctx.lineTo(277,65);ctx.stroke()}else{ctx.arc(210,125,66,0,Math.PI*2);ctx.fill();ctx.stroke();for(let i=0;i<12;i++){let a=i*Math.PI/6;ctx.beginPath();ctx.moveTo(210+82*Math.cos(a),125+82*Math.sin(a));ctx.lineTo(210+108*Math.cos(a),125+108*Math.sin(a));ctx.stroke()}}}

render();syncMusic();
window.inglisoarAuth = {
  getSession() {
    try {
      return JSON.parse(localStorage.getItem('inglisoar-session') || 'null');
    } catch (_) {
      return null;
    }
  },
  requireLogin() {
    const s = this.getSession();
    if (!s || !s.role) {
      window.location.replace('./login.html');
      return null;
    }
    return s;
  },
  logout() {
    window.inglisoarMic?.stop?.();
    try {
      if (typeof stopAudio === 'function') stopAudio();
    } catch (_) {}
    localStorage.removeItem('inglisoar-session');
    window.location.replace('./login.html');
  },
  renderBadge(containerId = 'userSessionBar') {
    const s = this.getSession();
    const el = document.getElementById(containerId);
    if (!s || !el) return;
    const roleLabel =
      s.role === 'guru' ? '👩‍🏫 Guru' :
      s.role === 'siswa' ? `👦 Siswa${s.kelas ? ' · ' + s.kelas : ''}` :
      '👤 Member';
    el.innerHTML = `
      <span class="session-pill">${roleLabel}: <strong>${s.name || 'Pengguna'}</strong></span>
      <button type="button" class="logout-btn" onclick="window.inglisoarAuth.logout()">Keluar</button>
    `;
  }
};

function initInglisoarAuth() {
  if (window.inglisoarAuth.requireLogin()) {
    window.inglisoarAuth.renderBadge();
  }
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initInglisoarAuth);
} else {
  initInglisoarAuth();
}