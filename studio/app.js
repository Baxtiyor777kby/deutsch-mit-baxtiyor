import {icon} from './icons.js';
import {levels,decks,phrases,grammar,berlin,exam,talks,writes,sentencePractice} from './content.js';
import {dayKey,dayOffset,streak,shuffle,norm,scoreLevel,stateFor} from './state.js';
const $=q=>document.querySelector(q);
const markUrl=new URL('./mark.svg',import.meta.url).href;
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const today=()=>dayKey();
const validLevel=v=>levels.includes(v)?v:'B1';
const tabs=[['home','grid','Studiya'],['practice','layers','Mashqlar'],['translate','translate','Tarjimon'],['profile','profile','Profil']];
const modules=[['speak','mic','Sprechen','Suhbat va talaffuz','sage'],['write','pen','Schreiben','Xat va fikr yozish','lilac'],['grammar','puzzle','Grammatik','Qoidalarni mashq qilish','peach'],['words','book','Wortschatz','So‘z va iboralar','blue']];
const weekday=['Du','Se','Ch','Pa','Ju','Sh','Ya'],month=['yanvar','fevral','mart','aprel','may','iyun','iyul','avgust','sentabr','oktabr','noyabr','dekabr'],weekLong=['Yakshanba','Dushanba','Seshanba','Chorshanba','Payshanba','Juma','Shanba'];
const timeDate=()=>{const d=new Date();return weekLong[d.getDay()]+' · '+d.getDate()+'-'+month[d.getMonth()];};
let tg=window.Telegram?.WebApp, profile=stateFor(tg?.initDataUnsafe?.user?.id),s=profile.data,route='',parts=[],quiz=null,words=null,talk=null,phraseIndex=0,voice=null,listenEpoch=0,recAudio=null,recStream=null,mediaRecorder=null,audioClip=null,toastTimer;
let writingFeedback='',translation=null,direction='auto',translatorText='',writeKey='',examRun=null,transBusy=false,writeBusy=false,speakBusy=false;
const allWords=[...Object.values(decks).flat()];
const allPhrase=()=>phrases[s.level][(new Date().getDate()-1+phraseIndex)%phrases[s.level].length];
function announce(t){$('#announcer').textContent=t;}
function toast(t){$('#toast').textContent=t;$('#toast').className='show';clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('#toast').className='',3300);}
function save(){if(!profile.save())toast('Brauzer xotirasi band. Natija faqat shu ochiq oynada saqlanadi.');}
function award(type,xp){s.days[today()]=(s.days[today()]||0)+xp;s.counts[type]=(s.counts[type]||0)+1;save();}
function saved(w){return s.saved.some(x=>norm(x.de)===norm(w.de)&&norm(x.uz)===norm(w.uz));}
function toggleSave(w){if(!w)return;const exists=saved(w);s.saved=exists?s.saved.filter(x=>!(norm(x.de)===norm(w.de)&&norm(x.uz)===norm(w.uz))):[...s.saved,{de:w.de,uz:w.uz,example:w.example||''}];save();render();toast(exists?'Lug‘at daftaringizdan olindi.':'Lug‘at daftaringizga saqlandi.');}
function say(text,file=''){if(!text)return;stopSound();if(file){const player=new Audio(file);audioClip=player;const fallback=()=>{if(audioClip===player)say(text);};player.addEventListener('error',fallback,{once:true});player.play().catch(fallback);return;}
if(!('speechSynthesis'in window)){toast('Qurilmada ovozli o‘qish mavjud emas. Matnni ekranda o‘qishingiz mumkin.');return;}
voice=new SpeechSynthesisUtterance(text);voice.lang='de-DE';voice.rate=.88;const v=speechSynthesis.getVoices().find(v=>v.lang.startsWith('de'));if(v)voice.voice=v;voice.onerror=e=>{if(!['interrupted','canceled'].includes(e.error))toast('Ovozli o‘qish uchun qurilmada nemischa ovozni yoqing.');};speechSynthesis.speak(voice);}
function stopSound(){window.speechSynthesis?.cancel();if(audioClip){audioClip.pause();audioClip=null;}}
const go=p=>{if(location.hash.slice(1)===p){resetRoute();return;}location.hash=p;};
const navKey=()=>route==='home'?'home':['profile','saved'].includes(route)?'profile':route==='translate'?'translate':'practice';
const navHtml=()=>tabs.map(([r,i,t])=>'<a class="navitem '+(r===navKey()?'on':'')+'" '+(r===navKey()?'aria-current="page"':'')+' href="#'+r+'">'+icon(i,17)+t+'</a>').join('');
const btn=(a,t,i='',soft=false)=>'<button type="button" class="btn '+(soft?'soft':'')+'" data-act="'+a+'">'+(i?icon(i,16):'')+t+'</button>';
const textBtn=(a,t,i='')=>'<button type="button" class="textbtn" data-act="'+a+'">'+(i?icon(i,15):'')+t+'</button>';
const ib=(a,i,t)=>'<button type="button" class="iconbtn" data-act="'+a+'" aria-label="'+esc(t)+'" title="'+esc(t)+'">'+icon(i,17)+'</button>';
const saveBtn=w=>ib('saveword','bookmark',saved(w)?'Saqlangan so‘zni olib tashlash':'So‘zni saqlash').replace('class="iconbtn"','class="iconbtn" aria-pressed="'+saved(w)+'"');
function chooseLevel(){return '<label class="levelpick"><span class="roundlevel">'+s.level+'</span><span class="levelword">Darajam</span>'+icon('down',15)+'<select aria-label="Mashq darajasi" id="level">'+levels.map(l=>'<option '+(l===s.level?'selected':'')+'>'+l+'</option>').join('')+'</select></label>';}
function header(){document.documentElement.dataset.theme=s.theme;
const name=tg?.initDataUnsafe?.user?.first_name;
$('#top').innerHTML='<div class="wrap topbar"><a class="brand" href="#home" aria-label="Deutsch mit Baxtiyor, bosh sahifa"><img src="'+markUrl+'" alt=""><span><strong>Deutschstudio</strong><small>Mit Baxtiyor</small></span></a><nav class="navset" aria-label="Asosiy menyu">'+navHtml()+'</nav><div class="actions">'+ib('theme',s.theme==='dark'?'sun':'moon',s.theme==='dark'?'Kunduzgi ko‘rinish':'Tungi ko‘rinish')+'<a href="#profile" class="circle avatar" aria-label="Profilni ochish">'+(name?esc([...name][0].toUpperCase()):icon('profile',18))+'</a></div></div>';$('#mobile').innerHTML=navHtml();
if(tg?.BackButton){if(route==='home')tg.BackButton.hide();else tg.BackButton.show();}}
const tile=(r,i,t,sub,color)=>'<a href="#'+r+'" class="tile"><span class="tileicon '+color+'">'+icon(i,25)+'</span><span><strong>'+t+'</strong><small>'+sub+'</small></span><span class="chev">'+icon('chevron',15)+'</span></a>';
const row=(r,i,t,sub,color='sage')=>'<a href="#'+r+'" class="actionrow"><span class="tileicon '+color+'">'+icon(i)+'</span><span><strong>'+t+'</strong><small>'+sub+'</small></span>'+icon('chevron',16)+'</a>';
function goalPanel(){const xp=s.days[today()]||0,pct=Math.min(100,Math.round(xp/s.goal*100)),n=(new Date().getDay()+6)%7;
return '<section class="panel"><div class="panelhead"><h2>Kunlik maqsad</h2>'+icon('target',21)+'</div><div class="goal"><div class="ring" style="--progress:'+pct+'%"><b>'+pct+'%</b></div><div><strong>'+xp+' / '+s.goal+' XP</strong><small>'+(pct===100?'Bugungi maqsad bajarildi':(s.goal-xp)+' XP qoldi')+'</small></div></div><div class="week">'+weekday.map((name,i)=>{let d=dayOffset(i-n);return '<span class="'+(i===n?'today ':'')+(s.days[dayKey(d)]?'earned':'')+'" aria-label="'+weekLong[d.getDay()]+', '+(s.days[dayKey(d)]||0)+' XP">'+name+'<i>'+(s.days[dayKey(d)]?icon('check',14):d.getDate())+'</i></span>';}).join('')+'</div></section>';}
function phrasePanel(){const w=allPhrase();return '<section class="panel phrase"><div class="spread"><span class="overline">'+icon('book',15)+' Kun iborasi</span>'+saveBtn(w)+'</div><blockquote lang="de">'+esc(w.de)+'</blockquote><p>'+esc(w.uz)+'</p><p class="example" lang="de">'+esc(w.example)+'</p><div class="phrase-actions">'+textBtn('phrase-audio','Tinglash','audio')+textBtn('phrase-next','Keyingi ibora','repeat')+'</div></section>';}
function examLinks(){return '<div class="examgrid">'+['B1','B2'].map(l=>'<a href="#exam/'+l+'" class="examlink"><span>'+l+'</span><div><b>telc Deutsch '+l+'</b><small>5 ta ko‘nikma</small></div>'+icon('chevron',15)+'</a>').join('')+'</div>';}
function home(){return '<div class="intro"><div><div class="eyeline">'+icon('calendar',14)+timeDate()+'</div><h1>O‘quv studiyasi</h1><p>Bugun nemis tilida nimani mashq qilamiz?</p></div>'+chooseLevel()+'</div><div class="layout"><div class="stack"><section class="hero"><div class="photo"></div><div class="herotext"><div class="eyeline">'+icon('headphones',15)+' Kun mashg‘uloti</div><h2 lang="de">Ein Tag in Berlin</h2><p>Berlinda yo‘l topish va uchrashuvni rejalash uchun uchta qisqa mashq.</p><div class="herocontrols">'+btn('daily','Mashqni boshlash','play')+'<span class="meta"><span>'+icon('clock',14)+'3 daqiqa</span></span></div></div><span class="pin">'+icon('pin',12)+' BERLIN</span></section><section><div class="sectiontitle"><h2>Mashq maydoni</h2><a class="textbtn" href="#practice">Barcha mashqlar '+icon('chevron',14)+'</a></div><div class="tiles">'+modules.map(m=>tile(...m)).join('')+'</div></section><section><div class="sectiontitle"><h2>Imtihonga tayyorgarlik</h2></div>'+examLinks()+'</section></div><aside class="stack aside">'+goalPanel()+phrasePanel()+'</aside></div><div class="foot"><span><span class="flagmark"></span> Deutsch mit Baxtiyor</span><a href="https://t.me/telc_mit_baxtiyor" target="_blank" rel="noopener">Telegram kanali</a></div>';}
function page(title,desc,body,back='practice'){return '<div class="pagearea"><div class="pagehead"><button class="backbtn" data-go="'+back+'">'+icon('back',16)+'Orqaga</button><div class="spread"><h1>'+title+'</h1></div>'+(desc?'<p>'+desc+'</p>':'')+'</div>'+body+'</div>';}
function practice(){return page('Mashqlar','Darajangizga mos mashg‘ulotni tanlang.','<div class="box"><div class="sectiontitle"><h2>Til ko‘nikmalari</h2>'+chooseLevel()+'</div><div class="tiles">'+modules.map(m=>tile(...m)).join('')+'</div></div><div class="box flow"><h2>Sinov va tayyorgarlik</h2>'+row('placement','quiz','Darajani aniqlash','A1–B2 · 30 savol · taxminiy natija','butter')+examLinks()+'<a class="textbtn" href="'+production+'/klassik.html">Avvalgi mashqlar to‘plami</a></div>','home');}
function initQuiz(kind,l=s.level){const raw=kind==='placement'?levels.flatMap(k=>grammar[k]):kind==='daily'?berlin[l]:kind==='examQuiz'?exam[l]:shuffle(grammar[l]);
quiz={kind,level:l,rows:raw.map(q=>({...q,choices:shuffle(q.choices)})),index:0,answers:[],chosen:null,done:false,xp:0};}
function quizView(){const kind=route,l=validLevel(parts[1]||s.level);if(!quiz||quiz.kind!==kind||quiz.level!==l)initQuiz(kind,l);const q=quiz;const titles={daily:'Ein Tag in Berlin',grammar:'Grammatik',placement:'Darajani aniqlash',examQuiz:'telc Deutsch '+l};
if(q.done){let right=q.answers.filter(Boolean).length;let score=right+' / '+q.rows.length;let text=kind==='placement'?'Tavsiya etilgan daraja <b>'+scoreLevel(right)+'</b>. Bu qisqa test grammatika va lug‘atni tekshiradi.':kind==='examQuiz'?'O‘qish, grammatika va tinglash qismi yakunlandi. Yozish bilan davom eting.':'Mashg‘ulot yakunlandi. Profilingizga '+q.xp+' XP qo‘shildi.';
return page(titles[kind],'','<div class="box result"><span class="tileicon sage">'+icon('check',25)+'</span><h2>'+score+' to‘g‘ri</h2><p>'+text+'</p>'+ (kind==='examQuiz'?btn('exam-write','Schreiben’ga o‘tish','pen'):kind==='placement'?btn('apply-test','Darajani qo‘llash','check'):btn('again','Yana mashq qilish','repeat'))+'</div>'+q.rows.map((r,i)=>q.answers[i]?'':'<div class="box"><b>'+esc(r.prompt)+'</b><p>'+esc(r.answer)+'</p><p class="muted">'+esc(r.note)+'</p></div>').join(''),kind==='daily'?'home':'practice');}
const item=q.rows[q.index];return page(titles[kind],kind==='placement'?'Har bir savolga bitta javob belgilang.':l+' · '+(item.type||'Qisqa mashq'),'<section class="box"><div class="spread"><span class="pill">'+(item.type||'Savol')+'</span><b>'+ (q.index+1)+' / '+q.rows.length+'</b></div><div class="progress"><i style="width:'+((q.index+1)/q.rows.length*100)+'%"></i></div>'+(item.passage?'<div class="reading" lang="de">'+esc(item.passage)+'</div>':'')+(item.audio?btn('listen-question','Xabarni eshitish','headphones',true)+'<details><summary>Tinglash matni</summary><p lang="de">'+esc(item.audio)+'</p></details>':'')+'<h2 class="question">'+esc(item.prompt)+'</h2>'+item.choices.map((a,i)=>'<button class="choice '+(q.chosen!==null?(a===item.answer?'good':a===q.chosen?'bad':''):'')+'" data-option="'+i+'" '+(q.chosen!==null?'disabled':'')+'><b>'+String.fromCharCode(65+i)+'</b>'+esc(a)+'</button>').join('')+(q.chosen!==null?'<div class="feedback '+(item.answer===q.chosen?'good':'bad')+'"><b>'+(item.answer===q.chosen?'To‘g‘ri!':'To‘g‘ri javob — '+esc(item.answer))+'</b><br>'+esc(item.note)+'</div><div class="space"></div>'+btn('next',''+(q.index+1===q.rows.length?'Natijani ko‘rish':'Keyingi savol')):'')+'</section>',kind==='daily'?'home':kind==='examQuiz'?'exam/'+l:'practice');}
function answerQuiz(i){if(!quiz||quiz.done||quiz.chosen!==null)return;const item=quiz.rows[quiz.index];if(item.choices[i]===undefined)return;quiz.chosen=item.choices[i];quiz.answers.push(quiz.chosen===item.answer);render();announce(quiz.chosen===item.answer?'To‘g‘ri':'To‘g‘ri javob '+item.answer);}
function advance(){if(!quiz||quiz.done||quiz.chosen===null)return;if(quiz.index+1<quiz.rows.length){quiz.index++;quiz.chosen=null;}else{quiz.done=true;quiz.xp=5+quiz.answers.filter(Boolean).length*3;if(quiz.kind==='placement')s.lastTest={right:quiz.answers.filter(Boolean).length,total:quiz.rows.length,date:today()};if(quiz.kind==='examQuiz'&&examRun)examRun.score=quiz.answers.filter(Boolean).length;award(quiz.kind,quiz.xp);}render();}
const production='https://deutsch-mit-baxtiyor.vercel.app';
const apiBase=location.hostname.endsWith('.vercel.app')?'':production;
async function postApi(path,body){
 const r=await fetch(apiBase+'/api/'+path,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body),signal:AbortSignal.timeout(55000)});
 if(!r.ok)throw Error();const d=await r.json();if(d.error)throw Error();return d;
}
function initWords(){
 const key=parts[1]==='lesson'?'lesson':parts[1]==='saved'?'saved':s.level;
 words={key,list:key==='saved'?[...s.saved]:decks[key],index:0,tab:'cards',flip:false,choices:[],response:null,done:false,correct:0};wordOptions();
}
function wordOptions(){if(!words.list.length)return;const w=words.list[words.index];const pool=shuffle([...new Set(allWords.map(x=>x.de))].filter(de=>de!==w.de));words.choices=shuffle([w.de,...pool.slice(0,2)]);}
const bookUrls=['https://telc-imtihon-a1.netlify.app','https://telc-mit-baxtiyor-a2.netlify.app','https://telc-mit-baxtiyor.netlify.app'];
function shelf(){return '<section class="box flow"><h2>Lug‘at to‘plamlari</h2>'+row('words/lesson','book','Momente B1.1 · Lektion 8','Kartochka, tarjima testi va gap to‘ldirish','blue')+row('words/'+s.level,'layers',s.level+' · Kundalik lug‘at','So‘zlar va misol gaplar','sage')+row('words/saved','bookmark','Shaxsiy lug‘atim',s.saved.length+' ta saqlangan so‘z','butter')+'<details><summary>Momente A1, A2 va B1 darslari</summary><div class="flow examintro">'+bookUrls.map((url,i)=>'<a class="actionrow" href="'+url+'" target="_blank" rel="noopener"><b>Momente '+levels[i]+'</b> · Lektion 1–24 '+icon('book',16)+'</a>').join('')+'</div></details></section>';}
function wordsView(){
 if(!words)initWords();const w=words;if(!w.list.length)return page('Wortschatz','Shaxsiy lug‘at','<div class="box"><p>Kun iborasi, kartochka yoki tarjima yonidagi xatcho‘pni bossangiz, so‘z shu yerga tushadi.</p></div>'+shelf());
 const item=w.list[w.index],len=w.tab==='gap'?sentencePractice.length:w.list.length;
 const title=w.key==='lesson'?'Momente B1.1 · Lektion 8':w.key==='saved'?'Shaxsiy lug‘atim':w.key+' · Kundalik lug‘at';
 const tabs='<div class="segmented">'+[['cards','Kartochkalar'],['test','Tarjimani top'],...(w.key==='lesson'?[['gap','Gapni to‘ldir']]:[])].map(([k,n])=>'<button aria-pressed="'+(w.tab===k)+'" class="'+(w.tab===k?'on':'')+'" data-wtab="'+k+'">'+n+'</button>').join('')+'</div>';
 let body='';const next=btn('word-next',w.index===len-1?'Yakunlash':'Keyingi mashq');
 if(w.done)body='<div class="result"><h2>Mashq yakunlandi</h2><p>'+(w.tab==='cards'?len+' ta kartochkani ko‘rib chiqdingiz.':w.correct+' / '+len+' ta to‘g‘ri javob.')+'</p>'+btn('word-again','Takrorlash','repeat')+'</div>';
 else if(w.tab==='cards')body='<button class="flash" data-act="flip"><small>'+(w.flip?'DEUTSCH':'O‘ZBEKCHA')+'</small><strong>'+esc(w.flip?item.de:item.uz)+'</strong><small>'+icon('repeat',15)+' Aylantirish</small></button>'+(w.flip?'<div class="reading" lang="de">'+esc(item.example||item.de)+'</div>':'')+'<div class="spread"><div class="line">'+ib('word-audio','audio','Nemischa tinglash')+saveBtn(item)+'</div>'+next+'</div>';
 else if(w.tab==='test')body='<h2 class="question">'+esc(item.uz)+'</h2>'+w.choices.map((v,i)=>'<button class="choice '+(w.response!==null?(v===item.de?'good':i===w.response?'bad':''):'')+'" data-word-option="'+i+'" '+(w.response!==null?'disabled':'')+'>'+esc(v)+'</button>').join('')+(w.response!==null?'<div class="feedback">'+esc(item.de)+' — '+esc(item.uz)+'</div><div class="space"></div>'+next:'');
 else {const gap=sentencePractice[w.index];body='<h2 class="question" lang="de">'+esc(gap.de)+'</h2><p class="muted">'+esc(gap.uz)+'</p><label for="gap" class="formlabel">Yetishmayotgan so‘z</label><input class="field" id="gap" maxlength="90" autocomplete="off" '+(w.response!==null?'disabled value="'+esc(w.response)+'"':'')+'><div class="space"></div>'+(w.response===null?btn('check-gap','Tekshirish','check'):'<div class="feedback '+(gap.a.map(norm).includes(norm(w.response))?'good':'bad')+'">Javob — '+esc(gap.a[0])+'</div><div class="space"></div>'+next);}
 return page('Wortschatz',title,'<section class="box"><div class="spread"><h2>'+title+'</h2><span class="pill">'+(w.index+1)+' / '+len+'</span></div>'+tabs+body+'</section>'+shelf());
}
function wordAdvance(){if(!words||words.done)return;const len=words.tab==='gap'?sentencePractice.length:words.list.length;if(words.index+1===len){words.done=true;award('words',10+words.correct);}else{words.index++;words.response=null;words.flip=false;if(words.tab!=='gap')wordOptions();}render();}
function examHome(){const l=parts[1]==='B2'?'B2':'B1';return page('telc Deutsch '+l,'Imtihon ko‘nikmalari uchun qisqa sinov.','<div class="box flow"><span class="pill">Mini sinov · '+l+'</span><h2>Beshta ko‘nikmani mashq qiling</h2><p>Avval matn, grammatika va tinglash bo‘yicha uchta savolga javob bering. Keyin xat yozing va suhbat mashqini bajaring.</p><div class="line">'+btn('start-exam','Mini sinovni boshlash','play')+'<a class="btn soft" href="'+production+'/'+l.toLowerCase()+'-studio.html">To‘liq imtihon studiyasi</a></div></div>');}
const levelHere=()=>validLevel(parts[1]||s.level);
function writing(){
 const l=levelHere(),task=writes[l];writeKey='write-'+l+(parts[2]==='exam'?'-exam':'');const value=s.drafts[writeKey]||'',count=value.trim()?value.trim().split(/\s+/).length:0;
 return page('Schreiben',l+' · '+task.title,'<div class="box"><div class="overline">Yozma topshiriq</div><h2>'+task.title+'</h2><p>'+task.brief+'</p><ul>'+task.points.map(p=>'<li>'+p+'</li>').join('')+'</ul><label for="writing" class="formlabel">Nemischa javobingiz</label><textarea class="textarea" id="writing" maxlength="4000" placeholder="Javobingizni shu yerga yozing…">'+esc(value)+'</textarea><div class="spread"><span class="note" id="wordcount">'+count+' ta so‘z</span><span class="note">Qoralama saqlanadi</span></div><div class="space"></div><div class="line">'+btn('write-ai',writeBusy?'Tekshirilmoqda…':'AI bilan tekshirish','pen')+btn('write-review','Namuna bilan solishtirish','book',true)+'</div>'+(writingFeedback?'<div class="feedback">'+esc(writingFeedback)+'</div>':'')+(parts[2]==='exam'&&examRun?.written?'<div class="space"></div>'+btn('exam-speak','Sprechen’ga o‘tish','mic'):'')+'</div>',parts[2]==='exam'?'exam/'+l:'practice');
}
function markWriting(text){const key=writeKey+':reviewed';if(s.drafts[key]!==text){s.drafts[key]=text;award('write',12);}if(parts[2]==='exam'&&examRun)examRun.written=true;}
async function checkWriting(withAI){
 const text=($('#writing')?.value||'').trim(),l=levelHere(),task=writes[l],epoch=listenEpoch;
 if(text.split(/\s+/).length<4){toast('Kamida to‘rtta so‘zdan iborat javob yozing.');return;}
 if(!withAI){writingFeedback='Namuna\n'+task.sample+'\n\nXatingizni yuqoridagi bandlar bilan tekshiring.';markWriting(text);render();return;}
 if(writeBusy)return;writeBusy=true;render();
 try{const d=await postApi('schreiben',{text,level:l,examType:'telc',taskTitle:task.title,taskPrompt:task.brief+' '+task.points.join('. ')});if(epoch!==listenEpoch||s.drafts[writeKey]?.trim()!==text)return;if(!d.improved_text)throw Error();writingFeedback=[d.score,d.overall_feedback,d.task_fulfillment,...(Array.isArray(d.mistakes)?d.mistakes.slice(0,5).map(m=>m.wrong+' → '+m.correct+' · '+m.explanation):[]),'Tahrirlangan matn\n'+d.improved_text].filter(Boolean).join('\n\n');markWriting(text);}
 catch{if(epoch===listenEpoch)writingFeedback='AI javobi kelmadi. Qoralamangiz saqlandi. Qayta urinishingiz yoki namuna bilan solishtirishingiz mumkin.';}
 finally{if(epoch===listenEpoch){writeBusy=false;render();}}
}
function getTalk(){const l=levelHere();if(!talk)talk={l,topic:talks[l],turn:0,chat:[],mode:'guided',draft:'',done:false,aiError:''};return talk;}
function speaking(){
 const t=getTalk(),examMode=parts[2]==='exam',p=t.topic[t.turn+1]||'';
 if(t.done)return page('Sprechen',t.l+' · '+t.topic[0],'<div class="box result"><span class="tileicon sage">'+icon('check')+'</span><h2>'+(examMode?'Mini sinov tugadi':'Suhbat yakunlandi')+'</h2><p>'+(examMode?'Tanlovli savollar bo‘yicha '+(examRun?.score??0)+' / 3. Yozish va gapirish alohida mashq qilindi.':'Javoblaringizni mashq qildingiz.')+'</p>'+btn('speaking-again','Yangi suhbat','chat')+'</div>',examMode?'exam/'+t.l:'practice');
 const hist=t.chat.map((m,i)=>'<div class="chatbubble '+(m.role==='user'?'mine':'')+'">'+esc(m.text)+(m.de?' <button class="textbtn" data-act="reply-'+i+'">'+icon('audio',16)+' Tinglash</button>':'')+'</div>').join('');
 return page('Sprechen',t.l+' · '+t.topic[0],'<div class="box">'+(!examMode?'<div class="segmented"><button class="'+(t.mode==='guided'?'on':'')+'" data-talk-mode="guided">Savol-javob</button><button class="'+(t.mode==='ai'?'on':'')+'" data-talk-mode="ai">AI suhbatdosh</button></div>':'')+hist+(t.mode==='guided'||!t.chat.length?'<div class="reading"><div class="overline">'+(t.mode==='guided'?'Savol '+(t.turn+1)+' / 3':'Suhbat mavzusi')+'</div><b lang="de">'+esc(p)+'</b> '+ib('talk-listen','audio','Savolni tinglash')+'</div>':'')+'<label for="talktext" class="formlabel">Javobingiz</label><textarea id="talktext" class="textarea" maxlength="1800" placeholder="Nemischa javob yozing yoki ovozingizni yozib oling…">'+esc(t.draft)+'</textarea><div class="space"></div><div class="line">'+btn('record',mediaRecorder?.state==='recording'?'Yozuvni to‘xtatish':'Ovoz yozish','mic',true)+btn('talk-send',speakBusy?'Javob kutilmoqda…':'Javobni yuborish','send')+'</div>'+(recAudio?'<div class="space"></div><audio controls src="'+recAudio.url+'"></audio>':'')+(t.aiError?'<div class="feedback">'+esc(t.aiError)+'</div>':'')+'</div>',examMode?'exam/'+t.l:'practice');
}
function discardAudio(){if(recAudio)URL.revokeObjectURL(recAudio.url);recAudio=null;}
function stopRecorder(){if(mediaRecorder?.state==='recording')mediaRecorder.stop();recStream?.getTracks().forEach(tr=>tr.stop());recStream=null;}
let micPending=false;
async function record(){
 if(mediaRecorder?.state==='recording'){stopRecorder();return;}if(micPending||speakBusy)return;micPending=true;const epoch=listenEpoch;
 try{const stream=await navigator.mediaDevices.getUserMedia({audio:true});if(epoch!==listenEpoch){stream.getTracks().forEach(tr=>tr.stop());return;}
 recStream=stream;stopSound();discardAudio();const recorder=new MediaRecorder(stream);mediaRecorder=recorder;const chunks=[];let timer;
 recorder.ondataavailable=e=>{if(e.data.size)chunks.push(e.data);};
 recorder.onstop=()=>{clearTimeout(timer);stream.getTracks().forEach(tr=>tr.stop());if(epoch!==listenEpoch||mediaRecorder!==recorder)return;
 mediaRecorder=null;const blob=new Blob(chunks,{type:recorder.mimeType||'audio/webm'});if(blob.size>3000000){toast('Yozuv juda katta. Qisqaroq javob yozing.');}else if(blob.size)recAudio={url:URL.createObjectURL(blob),blob};render();};
 recorder.start();timer=setTimeout(()=>{if(recorder.state==='recording')recorder.stop();},45000);render();}
 catch{if(epoch===listenEpoch){stopRecorder();toast('Mikrofon uchun ruxsat bering yoki javobingizni yozing.');}}finally{micPending=false;}
}
const toBase64=blob=>new Promise((ok,bad)=>{const reader=new FileReader();reader.onload=()=>ok(reader.result.split(',')[1]);reader.onerror=bad;reader.readAsDataURL(blob);});
async function sendTalk(){
 const t=getTalk(),text=t.draft.trim(),epoch=listenEpoch;if(speakBusy)return;if(mediaRecorder?.state==='recording'){toast('Avval ovoz yozishni to‘xtating.');return;}if(!text&&!recAudio){toast('Ovoz yozing yoki javob kiriting.');return;}
 if(t.mode==='guided'){t.chat.push({role:'assistant',text:t.topic[t.turn+1]},{role:'user',text:text||'Ovozli javob mashq qilindi.'});t.turn++;t.draft='';discardAudio();if(t.turn===3){t.done=true;award('speak',15);if(parts[2]==='exam'&&examRun)award('exam',10);}render();return;}
 speakBusy=true;t.aiError='';render();
 try{const b={mode:'chat',text,level:t.l,history:[{role:'ai',text:t.topic[1]},...t.chat].slice(-8)};if(recAudio){b.audioBase64=await toBase64(recAudio.blob);b.audioMime=recAudio.blob.type.split(';')[0];}
 const d=await postApi('sprechen',b);if(epoch!==listenEpoch)return;if(!d.de_reply&&!d.uz_reply)throw Error();t.chat.push({role:'user',text:text||d.recognized_speech||'Ovozli javob'},{role:'ai',text:[d.de_reply,d.uz_reply,...(Array.isArray(d.mistakes)?d.mistakes.slice(0,3).map(m=>m.correct+' — '+m.explanation):[])].filter(Boolean).join('\n'),de:d.de_reply});t.draft='';discardAudio();award('speak',5);}
 catch{if(epoch===listenEpoch)t.aiError='AI bilan bog‘lanib bo‘lmadi. Javobingiz shu yerda. Qayta urinib ko‘ring.';}finally{if(epoch===listenEpoch){speakBusy=false;render();}}
}
function resolveLocal(text,dir){
 const query=norm(text);for(const w of allWords){
 const de=[norm(w.de),norm(w.de).replace(/^(der|die|das) /,'')];
 const uz=[norm(w.uz),...w.uz.split(/[;,/]/).map(norm)];
 if(dir!=='uz-de'&&de.includes(query))return {...w,out:w.uz};
 if(dir!=='de-uz'&&uz.includes(query))return {...w,out:w.de};
 }return null;
}
function translator(){let d=translation;return page('Tarjimon','Nemischa va o‘zbekcha so‘z yoki gaplarni tarjima qiling.','<div class="box"><div class="segmented">'+[['auto','Avto'],['de-uz','DE → UZ'],['uz-de','UZ → DE']].map(([k,n])=>'<button class="'+(direction===k?'on':'')+'" data-dir="'+k+'">'+n+'</button>').join('')+'</div><label class="formlabel" for="trtext">Matn</label><textarea id="trtext" class="textarea" maxlength="2200" placeholder="Masalan, unterwegs sein">'+esc(translatorText)+'</textarea><div class="line examintro">'+['ä','ö','ü','ß'].map(c=>'<button class="btn soft" data-letter="'+c+'">'+c+'</button>').join('')+'</div><div class="spread">'+btn('translate',transBusy?'Tarjima qilinmoqda…':'Tarjima qilish','translate')+textBtn('clear-trans','Tozalash')+'</div></div>'+(d?d.error?'<div role="status" class="feedback">'+esc(d.error)+'</div>':'<div class="box"><div class="spread"><span class="overline">'+(d.local?'Lug‘atdan':'AI tarjimasi')+'</span>'+saveBtn(d)+'</div><h2 class="wordout">'+esc(d.out)+'</h2>'+(d.example?'<div class="reading" lang="de">'+esc(d.example)+'</div>':'')+(d.note?'<p class="muted">'+esc(d.note)+'</p>':'')+textBtn('trans-audio','Nemischasini tinglash','audio')+'</div>':''),'home');}
let trRequest=0;
async function translate(){const text=translatorText.trim();if(!text){toast('Tarjima qilish uchun matn kiriting.');return;}const found=resolveLocal(text,direction);if(found){translation={...found,local:true};render();return;}
 if(transBusy)return;const epoch=listenEpoch,request=++trRequest;transBusy=true;translation=null;render();
 try{const d=await postApi('translate',{text,direction});if(epoch!==listenEpoch||request!==trRequest)return;if(!d.translation)throw Error();const fromDe=direction==='de-uz'||direction==='auto'&&d.detected_lang==='de';
 translation={de:fromDe?text:d.translation,uz:fromDe?d.translation:text,out:d.translation,example:d.example_de,note:d.grammar_note};}
 catch{if(epoch===listenEpoch&&request===trRequest)translation={error:'Bu matn ichki lug‘atda topilmadi. AI xizmatidan ham javob kelmadi. Qayta urinib ko‘ring.'};}
 finally{if(epoch===listenEpoch&&request===trRequest){transBusy=false;render();}}}
function legacyData(){try{if(s.legacyImported||localStorage.getItem('lernstudio.legacy-owner'))return null;return JSON.parse(localStorage.getItem('dmb_state_v2'));}catch{return null;}}
function migrate(){const old=legacyData();if(!old)return;const todayXp=old.lastDate===new Date().toISOString().slice(0,10)?Math.max(0,Number(old.dailyXp)||0):0;
 s.legacyXp=Math.max(0,(Number(old.xp)||0)-todayXp);s.days[today()]=(s.days[today()]||0)+todayXp;
 for(const w of Array.isArray(old.savedWords)?old.savedWords:[]){if(typeof w?.de==='string'&&typeof w?.uz==='string'&&!saved(w))s.saved.push({de:w.de,uz:w.uz,example:''});}
 for(const [fresh,prev] of [['speak','sprechenDone'],['write','schreibenDone']])s.counts[fresh]=(s.counts[fresh]||0)+Math.max(0,Number(old[prev])||0);
 s.legacyTest=String(old.lastTestResult||'');s.legacyStreak={date:old.lastDate,count:Math.max(0,Number(old.streak)||0)};s.level=validLevel(old.level);s.theme=old.theme==='dark'?'dark':'light';s.legacyImported=true;save();try{localStorage.setItem('lernstudio.legacy-owner',String(tg?.initDataUnsafe?.user?.id||'guest'));}catch{}render();toast('Avvalgi profilingizdan natijalar olindi.');}
function activeStreak(){let n=streak(s.days),old=s.legacyStreak;if(!old?.date)return n;const end=s.days[today()]?0:-1;for(let x=end;x>=end-n;x--){if(dayKey(dayOffset(x))===old.date)return Math.max(n,end-x+old.count);}return n;}
function profileView(){const user=tg?.initDataUnsafe?.user,stats=s.counts,total=Object.values(s.days).reduce((a,b)=>a+b,0)+(s.legacyXp||0),previous=legacyData();
 return page('Profil',user?[user.first_name,user.last_name].filter(Boolean).map(esc).join(' '):'Shu qurilmadagi o‘quvchi profili','<div class="box"><div class="spread"><h2>Natijalarim</h2>'+chooseLevel()+'</div><div class="statgrid"><div><b>'+total+'</b><small>Jami XP</small></div><div><b>'+activeStreak()+'</b><small>Kunlik seriya</small></div><div><b>'+s.saved.length+'</b><small>Lug‘atdagi so‘z</small></div></div><p>Gapirish mashqlari · '+(stats.speak||0)+'<br>Yozma mashqlar · '+(stats.write||0)+'<br>Oxirgi daraja testi · '+(s.lastTest?s.lastTest.right+'/30 · '+scoreLevel(s.lastTest.right):esc(s.legacyTest||'Hali topshirilmagan'))+'</p><label class="formlabel" for="goal">Kunlik XP maqsadi</label><select id="goal" class="field">'+[25,50,75,100].map(v=>'<option '+(v===s.goal?'selected':'')+' value="'+v+'">'+v+' XP</option>').join('')+'</select></div>'+(previous?'<div class="box"><h2>Avvalgi profilingiz</h2><p>Bu qurilmada avvalgi studiyadan '+esc(previous.xp||0)+' XP topildi. Bu natijalar sizniki bo‘lsa, yangi profilingizga qo‘shing.</p><div class="space"></div>'+btn('migrate','Natijalarni ko‘chirish','layers')+'</div>':'')+'<section class="box"><div class="spread"><h2>Shaxsiy lug‘atim</h2>'+(s.saved.length?'<a href="#words/saved" class="textbtn">Takrorlash</a>':'')+'</div>'+(s.saved.length?s.saved.map((w,i)=>'<div class="spread savedrow"><div><b>'+esc(w.de)+'</b><p class="muted">'+esc(w.uz)+'</p></div><div class="line">'+ib('hear-'+i,'audio','Tinglash')+ib('remove-'+i,'close','So‘zni olib tashlash')+'</div></div>').join(''):'<p class="muted">So‘z yoki ibora yonidagi xatcho‘pni bossangiz, u shu yerda saqlanadi.</p>')+'</section><details><summary>Ilova haqida</summary><p class="note">Mashqlar mustaqil tayyorgarlik uchun. Berlin surati — <a href="https://unsplash.com/photos/THOwskUysZs" target="_blank" rel="noopener">Lukasz Czeladzinski / Unsplash</a>.</p></details>','home');}
const views={home,practice,translate:translator,profile:profileView,words:wordsView,exam:examHome,write:writing,speak:speaking,grammar:quizView,placement:quizView,daily:quizView,examQuiz:quizView};
function render(){s.level=validLevel(s.level);header();$('#main').innerHTML=(views[route]||home)();document.title=($('#main h1')?.textContent||'Studiya')+' · Deutsch mit Baxtiyor';}
function resetRoute(){listenEpoch++;stopRecorder();mediaRecorder=null;discardAudio();stopSound();quiz=null;words=null;talk=null;writingFeedback='';transBusy=writeBusy=speakBusy=false;
 const fragment=location.hash.slice(1);
 const entry=new URLSearchParams(location.search).get('exam');
 parts=(!fragment||fragment.startsWith('tgWebApp'))&&['B1','B2'].includes(entry)?['exam',entry]:fragment.split('/');route=Object.hasOwn(views,parts[0])?parts[0]:'home';
 if(route==='examQuiz'&&!['B1','B2'].includes(parts[1])){go('exam/B1');return;}
 if(route==='examQuiz'&&!examRun)examRun={level:levelHere(),score:0,written:false};
 if((route==='write'||route==='speak')&&parts[2]==='exam'&&!examRun){go('exam/'+levelHere());return;}
 render();window.scrollTo(0,0);$('#main').focus({preventScroll:true});}
function goBack(){const b=$('.backbtn');go(b?.dataset.go||'home');}
function resetWordTab(tab){initWords();words.tab=tab;render();}
function act(a){
 if(a.startsWith('reply-')){say(talk?.chat[Number(a.slice(6))]?.de);return;}
 if(a.startsWith('hear-')){say(s.saved[Number(a.slice(5))]?.de);return;}if(a.startsWith('remove-')){toggleSave(s.saved[Number(a.slice(7))]);return;}
 switch(a){
 case 'daily':go('daily/'+s.level);break;
 case 'theme':s.theme=s.theme==='dark'?'light':'dark';save();render();break;
 case 'phrase-next':phraseIndex++;render();break;
 case 'phrase-audio':say(allPhrase().example);break;
 case 'saveword':toggleSave(route==='home'?allPhrase():route==='words'?words.list[words.index]:translation);break;
 case 'next':advance();break; case 'again':resetRoute();break;
 case 'apply-test':s.level=scoreLevel(quiz.answers.filter(Boolean).length);save();go('practice');break;
 case 'start-exam':examRun={level:levelHere(),score:0,written:false};go('examQuiz/'+levelHere());break;
 case 'exam-write':go('write/'+levelHere()+'/exam');break;case 'exam-speak':go('speak/'+levelHere()+'/exam');break;
 case 'listen-question':{const tx=quiz.rows[quiz.index].audio;say(tx,apiBase+'/api/tts?lang=de&text='+encodeURIComponent(tx));break;}
 case 'flip':words.flip=!words.flip;render();break;case 'word-again':resetWordTab(words.tab);break;
 case 'word-next':wordAdvance();break;case 'word-audio':say(words.list[words.index].de);break;
 case 'check-gap':{let input=$('#gap')?.value.trim();if(!input){toast('Javobingizni kiriting.');return;}if(words.response!==null)return;words.response=input;if(sentencePractice[words.index].a.map(norm).includes(norm(input)))words.correct++;render();break;}
 case 'write-review':checkWriting(false);break;case 'write-ai':checkWriting(true);break;
 case 'talk-listen':say(talk.topic[talk.turn+1]);break;case 'talk-send':sendTalk();break;case 'record':record();break;case 'speaking-again':go('speak/'+levelHere());break;
 case 'translate':translate();break;case 'trans-audio':say(translation?.de);break;
 case 'clear-trans':trRequest++;transBusy=false;translatorText='';translation=null;render();$('#trtext').focus();break;
 case 'migrate':migrate();break;
 }}
document.addEventListener('click',e=>{
 if(e.target.closest('.skip')){e.preventDefault();$('#main').focus();return;}
 const el=e.target.closest('button');if(!el||el.disabled)return;
 const d=el.dataset;if(d.go){go(d.go);return;}if(d.act){act(d.act);return;}
 if(d.option!==undefined){answerQuiz(Number(d.option));return;}
 if(d.wtab){resetWordTab(d.wtab);return;}
 if(d.wordOption!==undefined&&words.response===null){words.response=Number(d.wordOption);if(words.choices[words.response]===words.list[words.index].de)words.correct++;render();return;}
 if(d.dir){trRequest++;transBusy=false;direction=d.dir;translation=null;render();return;}
 if(d.letter){const f=$('#trtext');f.setRangeText(d.letter,f.selectionStart,f.selectionEnd,'end');translatorText=f.value;f.focus();return;}
 if(d.talkMode&&d.talkMode!==talk.mode){listenEpoch++;stopRecorder();mediaRecorder=null;discardAudio();speakBusy=false;talk=null;getTalk().mode=d.talkMode;render();}
});
document.addEventListener('input',e=>{if(e.target.id==='trtext'){translatorText=e.target.value;if(transBusy){trRequest++;transBusy=false;const button=document.querySelector('[data-act="translate"]');if(button)button.textContent='Tarjima qilish';}}if(e.target.id==='talktext'&&talk)talk.draft=e.target.value;if(e.target.id==='writing'){s.drafts[writeKey]=e.target.value;const val=e.target.value.trim();$('#wordcount').textContent=(val?val.split(/\s+/).length:0)+' ta so‘z';save();}});
document.addEventListener('change',e=>{if(e.target.id==='goal'){s.goal=Number(e.target.value);save();render();}if(e.target.id==='level'){s.level=validLevel(e.target.value);save();phraseIndex=0;render();}});
document.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.id==='gap')act('check-gap');});
window.addEventListener('hashchange',resetRoute);
window.addEventListener('pagehide',()=>{listenEpoch++;stopRecorder();stopSound();});
function attachTelegram(){const app=window.Telegram?.WebApp;if(!app)return;tg=app;const newProfile=stateFor(tg.initDataUnsafe?.user?.id);profile=newProfile;s=profile.data;tg.ready();tg.expand();tg.BackButton?.onClick(goBack);render();}
resetRoute();
if(window.Telegram?.WebApp)attachTelegram();else if(/tgWebApp/.test(location.hash+location.search)||window.TelegramWebviewProxy||window.external?.notify){
 const script=document.createElement('script');script.src='https://telegram.org/js/telegram-web-app.js';script.onload=attachTelegram;document.head.append(script);
}
