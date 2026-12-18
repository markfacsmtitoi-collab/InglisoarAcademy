// Broad American English IPA, with dot-separated syllables and illustrative phrase stress.
const pronunciationData = Object.fromEntries(`
One|wʌn
Two|tuː
Three|θriː
Four|fɔr
Five|faɪv
Six|sɪks
Seven|ˈsɛv.ən
Eight|eɪt
Nine|naɪn
Ten|tɛn
Red|rɛd
Blue|bluː
Yellow|ˈjɛl.oʊ
Green|ɡriːn
Black|blæk
White|waɪt
Orange|ˈɔr.ɪndʒ
Pink|pɪŋk
Purple|ˈpɝ.pəl
Brown|braʊn
Cat|kæt
Dog|dɔɡ
Fish|fɪʃ
Cow|kaʊ
Bird|bɝd
Duck|dʌk
Rabbit|ˈræb.ɪt
Chicken|ˈtʃɪk.ən
Horse|hɔrs
Lion|ˈlaɪ.ən
Tiger|ˈtaɪ.ɡɚ
Elephant|ˈɛl.ə.fənt
Monkey|ˈmʌŋ.ki
Goat|ɡoʊt
Sheep|ʃiːp
Deer|dɪr
Zebra|ˈziː.brə
Giraffe|dʒə.ˈræf
Snake|sneɪk
Frog|frɔɡ
Carrot|ˈkær.ət
Tomato|tə.ˈmeɪ.toʊ
Corn|kɔrn
Onion|ˈʌn.jən
Potato|pə.ˈteɪ.toʊ
Broccoli|ˈbrɑ.kə.li
Cucumber|ˈkjuː.kʌm.bɚ
Eggplant|ˈɛɡ.ˌplænt
Chili|ˈtʃɪl.i
Garlic|ˈɡɑr.lɪk
Mushroom|ˈmʌʃ.ruːm
Pea|piː
Sweet potato|ˌswiːt pə.ˈteɪ.toʊ
Spinach|ˈspɪn.ɪtʃ
Cabbage|ˈkæb.ɪdʒ
Lettuce|ˈlɛt.ɪs
Pumpkin|ˈpʌmp.kɪn
Green bean|ˈɡriːn ˌbiːn
Radish|ˈræd.ɪʃ
Celery|ˈsɛl.ɚ.i
Apple|ˈæp.əl
Banana|bə.ˈnæ.nə
Grape|ɡreɪp
Mango|ˈmæŋ.ɡoʊ
Pineapple|ˈpaɪn.ˌæp.əl
Watermelon|ˈwɔ.tɚ.ˌmɛl.ən
Strawberry|ˈstrɔ.ˌbɛr.i
Lemon|ˈlɛm.ən
Coconut|ˈkoʊ.kə.ˌnʌt
Avocado|ˌæv.ə.ˈkɑ.doʊ
Cherry|ˈtʃɛr.i
Peach|piːtʃ
Pear|pɛr
Papaya|pə.ˈpaɪ.ə
Lime|laɪm
Guava|ˈɡwɑ.və
Dragon fruit|ˈdræɡ.ən ˌfruːt
Rambutan|ræm.ˈbuː.tən
Durian|ˈdʊr.i.ən
Father|ˈfɑ.ðɚ
Mother|ˈmʌ.ðɚ
Baby|ˈbeɪ.bi
Sister|ˈsɪs.tɚ
Brother|ˈbrʌ.ðɚ
Grandfather|ˈɡrænd.ˌfɑ.ðɚ
Grandmother|ˈɡrænd.ˌmʌ.ðɚ
Head|hɛd
Eye|aɪ
Ear|ɪr
Nose|noʊz
Mouth|maʊθ
Hand|hænd
Foot|fʊt
Arm|ɑrm
Leg|lɛɡ
Stand up|ˌstænd ˈʌp
Sit down|ˌsɪt ˈdaʊn
Eat|iːt
Sleep|sliːp
Run|rʌn
Wake up|ˌweɪk ˈʌp
Brush teeth|ˌbrʌʃ ˈtiːθ
Read|riːd
Play|pleɪ
Book|bʊk
Pencil|ˈpɛn.səl
Bag|bæɡ
Table|ˈteɪ.bəl
Chair|tʃɛr
Water|ˈwɔ.tɚ
Milk|mɪlk
Orange juice|ˈɔr.ɪndʒ ˌdʒuːs
Strawberry smoothie|ˈstrɔ.ˌbɛr.i ˌsmuː.ði
Chocolate milk|ˈtʃɑk.lət ˌmɪlk
`.trim().split('\n').map(line=>line.split('|')));
function phoneticsCard(word){
  const ipa=pronunciationData[word]; if(!ipa)return '';
  const syllables=ipa.split(/[. ]+/);
  const first=ipa.replace(/[ˈˌ]/g,'').match(/^(tʃ|dʒ|aɪ|aʊ|eɪ|oʊ|ɔɪ|iː|uː|.)/u)[0];
  const sounds=['θ','ð','ʃ','tʃ','dʒ','æ','ŋ','ɹ','r','ə','ɝ','ɚ','ʊ','ʌ','iː','uː'];
  const descriptions={'θ':'Ujung lidah di antara gigi; hembuskan udara tanpa suara, seperti three.','ð':'Ujung lidah di antara gigi; gunakan suara, seperti mother.','ʃ':'Bunyikan seperti sh pada sheep.','tʃ':'Bunyikan seperti ch pada chicken.','dʒ':'Bunyikan seperti j pada juice.','æ':'Buka mulut lebar untuk bunyi a seperti cat.','ŋ':'Bunyikan ng seperti sebelum bunyi k dalam pink.','ɹ':'Bunyi r bahasa Inggris, tanpa getaran lidah.','r':'Bunyi r bahasa Inggris, tanpa getaran lidah.','ə':'Vokal ringan dan pendek seperti akhir banana.','ɝ':'Bunyi vokal dengan r, seperti bird.','ɚ':'Bunyi vokal ringan dengan r, seperti akhir tiger.','ʊ':'Bunyi u pendek seperti book.','ʌ':'Bunyi vokal pendek seperti cup.','iː':'Bunyikan ee seperti sheep.','uː':'Bunyikan oo seperti blue.'};
  const focus=sounds.find(x=>ipa.includes(x));
  return `<section class="pronunciation" aria-label="Phonetics and phonology"><div class="pronTop"><div><small>PHONETICS · IPA (US)</small><strong class="ipaText" lang="en">/${ipa.replace(/\.(?=[ˈˌ])/g,'')}/</strong></div></div><div class="phonology"><small>PHONOLOGY · Suku kata dan tekanan</small><div class="syllables">${syllables.map(s=>`<span class="syllable ${s.startsWith('ˈ')||syllables.length===1?'stressed':''}" lang="en">${s.replace(/[ˈˌ]/g,'')}</span>`).join('')}</div><div class="phonFacts"><span>👏 ${syllables.length} suku kata</span><span>Bunyi awal <b>/${first}/</b></span></div><p>${syllables.length>1?'Ucapkan bagian biru lebih jelas.':'Ucapkan dalam satu ketukan.'}</p>${focus?`<details class="soundTip"><summary>💡 Latihan bunyi /${focus}/</summary><p>${descriptions[focus]}</p></details>`:''}</div></section>`;
}
