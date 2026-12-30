import { topics } from './speaking-topics.js';
import { remainingSeconds, speakingParts, sprintSeconds } from './flight.js';
import { findNouns, isNounQuery, dailyNoun, nounCount } from './artikel.js';
import { makeRecorder, prepareAudio } from './recorder.js';
import { videoLessons } from './studio-video.js';
import { dueCards, gradeCard, reviewDay } from './review.js';
import {icon} from './icons.js';
import {levels,decks,phrases,grammar,berlin,exam,writes} from './content.js?v=4';
import {dayKey,dayOffset,streak,shuffle,norm,scoreLevel,stateFor} from './state.js?v=4';
const $=q=>document.querySelector(q);
const markUrl=new URL('./mark.svg?v=4',import.meta.url).href;
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const today=()=>dayKey();
const validLevel=v=>levels.includes(v)?v:'B1';
const tabs = [
  ['home','grid','Studiya'], ['practice','layers','Mashqlar'], ['words','book','Lug‘at'],
  ['translate','translate','Tarjimon'], ['profile','profile','Profil'],
];
const modules = [
  ['words','Wortschatz','Lug‘at'], ['write','Schreiben','Yozish'],
  ['grammar','Grammatik','Grammatika'], ['artikel','Artikel','Ot va artikl'],
];
const weekday=['Du','Se','Ch','Pa','Ju','Sh','Ya'],month=['yanvar','fevral','mart','aprel','may','iyun','iyul','avgust','sentabr','oktabr','noyabr','dekabr'],weekLong=['Yakshanba','Dushanba','Seshanba','Chorshanba','Payshanba','Juma','Shanba'];
const timeDate=()=>{const d=new Date();return weekLong[d.getDay()]+' · '+d.getDate()+'-'+month[d.getMonth()];};
let tg=window.Telegram?.WebApp, profile=stateFor(tg?.initDataUnsafe?.user?.id),s=profile.data,route='',parts=[],quiz=null,words=null,talk=null,phraseIndex=0,voice=null,listenEpoch=0,audioClip=null,toastTimer;
let writingFeedback='',translation=null,direction='auto',translatorText='',writeKey='',examRun=null,transBusy=false,writeBusy=false,speakBusy=false;
const allWords=[...Object.values(decks).flat()];
const allPhrase=()=>phrases[s.level][(new Date().getDate()-1+phraseIndex)%phrases[s.level].length];
function announce(t){$('#announcer').textContent=t;}
function toast(t){$('#toast').textContent=t;$('#toast').className='show';clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('#toast').className='',3300);}
function save(){if(!profile.save())toast('Brauzer xotirasi band. Natija faqat shu ochiq oynada saqlanadi.');}
function award(type,xp){s.days[today()]=(s.days[today()]||0)+xp;s.counts[type]=(s.counts[type]||0)+1;save();}
function saved(w){return s.saved.some(x=>norm(x.de)===norm(w.de)&&norm(x.uz)===norm(w.uz));}
function toggleSave(word) {
  if (!word) return;
  const exists = saved(word);
  if (exists) {
    s.saved = s.saved.filter(entry => norm(entry.de) !== norm(word.de) || norm(entry.uz) !== norm(word.uz));
    if (route === 'words' && words?.key === 'saved') {
      words.list.splice(words.index, 1);
      words.index = Math.max(0, Math.min(words.index, words.list.length - 1));
      words.flip = false;
    }
  } else {
    s.saved.push({ de: word.de, uz: word.uz, example: word.example || '' });
  }
  const persisted = profile.save();
  render();
  toast(!persisted ? 'Xotira band. O‘zgarish faqat shu oynada saqlanadi.'
    : exists ? 'Shaxsiy lug‘atdan olib tashlandi.' : 'Shaxsiy lug‘atga saqlandi.');
}
function say(text,file=''){if(!text)return;stopSound();if(file){const player=new Audio(file);audioClip=player;const fallback=()=>{if(audioClip===player)say(text);};player.addEventListener('error',fallback,{once:true});player.play().catch(fallback);return;}
if(!('speechSynthesis'in window)){toast('Qurilmada ovozli o‘qish mavjud emas. Matnni ekranda o‘qishingiz mumkin.');return;}
voice=new SpeechSynthesisUtterance(text);voice.lang='de-DE';voice.rate=.88;const v=speechSynthesis.getVoices().find(v=>v.lang.startsWith('de'));if(v)voice.voice=v;voice.onerror=e=>{if(!['interrupted','canceled'].includes(e.error))toast('Ovozli o‘qish uchun qurilmada nemischa ovozni yoqing.');};speechSynthesis.speak(voice);}
function stopSound(){window.speechSynthesis?.cancel();if(audioClip){audioClip.pause();audioClip=null;}}
const go=p=>{if(location.hash.slice(1)===p){resetRoute();return;}location.hash=p;};
function navKey() {
  if (route === 'review') return 'profile';
  if (route === 'artikel') return 'words';
  return tabs.some(([key]) => route === key) ? route : 'practice';
}
const navHtml=()=>tabs.map(([r,i,t])=>'<a class="navitem '+(r===navKey()?'on':'')+'" '+(r===navKey()?'aria-current="page"':'')+' href="#'+r+'">'+icon(i,17)+t+'</a>').join('');
const btn=(a,t,i='',soft=false)=>'<button type="button" class="btn '+(soft?'soft':'')+'" data-act="'+a+'">'+(i?icon(i,16):'')+t+'</button>';
const textBtn=(a,t,i='')=>'<button type="button" class="textbtn" data-act="'+a+'">'+(i?icon(i,15):'')+t+'</button>';
const ib=(a,i,t)=>'<button type="button" class="iconbtn" data-act="'+a+'" aria-label="'+esc(t)+'" title="'+esc(t)+'">'+icon(i,17)+'</button>';
const saveBtn=w=>ib('saveword','bookmark',saved(w)?'Saqlangan so‘zni olib tashlash':'So‘zni saqlash').replace('class="iconbtn"','class="iconbtn" aria-pressed="'+saved(w)+'"');
function chooseLevel(){return '<label class="levelpick"><span class="roundlevel">'+s.level+'</span><span class="levelword">Darajam</span>'+icon('down',15)+'<select aria-label="Mashq darajasi" id="level">'+levels.map(l=>'<option '+(l===s.level?'selected':'')+'>'+l+'</option>').join('')+'</select></label>';}
function header() {
  document.documentElement.dataset.theme = s.theme;
  const dark = s.theme === 'dark';
  const color = dark ? '#0a0b14' : '#f5f6fe';
  const firstName = tg?.initDataUnsafe?.user?.first_name;
  const avatar = firstName ? esc([...firstName][0].toUpperCase()) : icon('profile', 19);
  $('#top').innerHTML = `
    <div class="wrap topbar">
      <a class="brand" href="#home" aria-label="Deutsch mit Baxtiyor, bosh sahifa">
        <img src="${markUrl}" alt=""><span><strong>Deutschstudio</strong><small>Mit Baxtiyor</small></span>
      </a>
      <nav class="navset" aria-label="Asosiy menyu">${navHtml()}</nav>
      <div class="actions">
        ${ib('theme', dark ? 'sun' : 'moon', dark ? 'Kunduzgi ko‘rinish' : 'Tungi ko‘rinish')}
        <a href="#profile" class="circle avatar" aria-label="Profilni ochish">${avatar}</a>
      </div>
    </div>`;
  $('#mobile').innerHTML = navHtml();
  document.querySelector('meta[name=theme-color]').content = color;
  if (tg?.BackButton) {
    if (route === 'home') tg.BackButton.hide();
    else tg.BackButton.show();
  }
  if (tg?.isVersionAtLeast?.('6.9') && tg.headerColor !== color) tg.setHeaderColor?.(color);
}

const row = (route, symbol, title, subtitle, color = 'sage') => `
  <a class="actionrow" href="#${route}">
    <span class="tileicon ${color}">${icon(symbol)}</span>
    <span><strong>${title}</strong><small>${subtitle}</small></span>
    ${icon('chevron',16)}
  </a>`;

function skillTiles() {
  return '<div class="skill-grid">' + modules.map(([link, title, subtitle]) => `
    <a class="skill skill-${link}" href="#${link}">
      <span class="skill-art" aria-hidden="true"></span>
      <span><strong lang="de">${title}</strong><small>${subtitle}</small></span>
    </a>`).join('') + '</div>';
}

function goalPanel() {
  const xp = s.days[today()] || 0;
  const pct = Math.min(100, Math.round(xp/s.goal*100));
  const weekdayIndex = (new Date().getDay() + 6) % 7;
  const week = weekday.map((label, index) => {
    const date = dayOffset(index - weekdayIndex);
    const points = s.days[dayKey(date)] || 0;
    return `<span class="${index === weekdayIndex ? 'today' : ''} ${points ? 'earned' : ''}" aria-label="${weekLong[date.getDay()]}, ${points} XP">
      ${label}<i>${points ? icon('check',14) : date.getDate()}</i></span>`;
  }).join('');
  return `<section class="panel goal-panel">
    <div class="panelhead"><h2>Kunlik maqsad</h2>${icon('target',22)}</div>
    <div class="goal">
      <div class="ring" style="--progress:${pct}%"><b>${pct}%</b></div>
      <div><strong>${xp} / ${s.goal} XP</strong>
        <small>${pct === 100 ? 'Bugungi maqsad bajarildi' : (s.goal - xp) + ' XP qoldi'}</small></div>
    </div>
    <div class="week">${week}</div>
  </section>`;
}

function phrasePanel() {
  const word = allPhrase();
  return `<section class="panel phrase">
    <div class="spread"><span class="overline">${icon('book',16)} Kun iborasi</span>${saveBtn(word)}</div>
    <blockquote lang="de">${esc(word.de)}</blockquote>
    <p>${esc(word.uz)}</p><p class="example" lang="de">${esc(word.example)}</p>
    <div class="phrase-actions">
      ${textBtn('phrase-audio','Tinglash','audio')}${textBtn('phrase-next','Keyingi ibora','repeat')}
    </div>
  </section>`;
}

function examLinks() {
  return '<div class="examgrid">' + ['B1','B2'].map(level => `
    <a href="#exam/${level}" class="examlink">
      <span>${level}</span><div><b>telc Deutsch ${level}</b><small>Mini sinov va mashqlar</small></div>
      ${icon('chevron',16)}
    </a>`).join('') + '</div>';
}

function voiceHero() {
  return `<section class="voice-hero">
    <div class="soundline"><span class="signal" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></span> AI suhbatdosh</div>
    <h2 lang="de">Sprechen</h2>
    <p>Nemischa gapiring, o‘zbekcha izoh oling.</p>
    <a href="#speak" class="btn speak-start">${icon('mic',18)} Suhbatni boshlash</a>
  </section>`;
}

function home() {
  const xp = s.days[today()] || 0;
  const progress = Math.min(100, 100 * xp / s.goal);
  const givenName = tg?.initDataUnsafe?.user?.first_name?.trim();
  const greeting = givenName ? 'Hallo, ' + esc(givenName) + '!' : 'Willkommen!';
  return `<div class="welcome">
      <div><h1>${greeting}</h1><span class="day">${timeDate()}</span></div>
      <div class="daily-summary">
        <a href="#profile" aria-label="Kunlik maqsad, ${xp} / ${s.goal} XP">
          <span class="tiny-goal" style="--progress:${progress}%">${icon('bolt',15)}</span>
          ${xp} / ${s.goal} XP
        </a>
        ${chooseLevel()}
      </div>
    </div>
    <div class="layout">
      <div class="stack">
        ${voiceHero()}
        <section>
          <div class="sectiontitle"><h2>Mashqlar</h2><a href="#practice" class="textbtn">Barchasi ${icon('chevron',14)}</a></div>
          ${skillTiles()}
        </section>
        <section>
          <div class="sectiontitle"><h2>Imtihonga tayyorgarlik</h2></div>
          ${examLinks()}
          <div class="studio-tools">
            ${row('sprint','clock','B1 Sprechen Sprint','3 qism · 60 soniyadan','peach')}
            ${row('review','repeat','Takrorlash','Suhbatda saqlangan gaplar','lilac')}
          </div>
        </section>
      </div>
      <aside class="stack aside">
        ${goalPanel()}${phrasePanel()}
        <a href="#daily/${s.level}" class="berlin"><span>Ein Tag in Berlin</span><small>Kun mashqi · 3 savol</small></a>
      </aside>
    </div>
    <div class="foot"><span>Deutsch mit Baxtiyor</span><a href="https://t.me/telc_mit_baxtiyor" target="_blank" rel="noopener">Telegram kanali</a></div>`;
}

let sectionOrigin = '';
function page(title, description, content, back = 'practice') {
  if (sectionOrigin && !back.startsWith('exam/')) back = sectionOrigin;
  return `<div class="pagearea">
    <div class="pagehead">
      <button class="backbtn" data-go="${back}" aria-label="Orqaga">${icon('back',19)}</button>
      <div><h1>${title}</h1>${description ? '<p>' + description + '</p>' : ''}</div>
    </div>
    ${content}
  </div>`;
}

function practice() {
  const lessons = bookUrls.map((url, index) =>
    `<a class="actionrow" href="${url}" target="_blank" rel="noopener">${icon('book')} Momente ${levels[index]}</a>`
  ).join('');
  return page('Mashqlar', '', `
    <section class="practice-block">
      <div class="sectiontitle"><h2>Til ko‘nikmalari</h2>${chooseLevel()}</div>
      ${skillTiles()}
      <div class="studio-tools">
        ${row('speak','mic','Sprechen','Erkin suhbat va ovoz tahlili')}
        ${row('daily/' + s.level,'pin','Ein Tag in Berlin','Kun mashqi · 3 savol','blue')}
      </div>
    </section>
    <section class="practice-block flow">
      <h2>Sinov va tayyorgarlik</h2>
      ${examLinks()}
      ${row('placement','quiz','Darajani aniqlash','A1–B2 · 30 savol','butter')}
      ${row('sprint','clock','B1 Sprechen Sprint','3 qism · 60 soniyadan','peach')}
      ${row('speak/'+s.level+'/training','mic','Imtihon savollari','Javob tahlili va Redemittel','sage')}
      ${row('review','repeat','Takrorlash','Saqlangan gaplarni mashq qiling','lilac')}
      ${videoLessons.length ? row('videos','video','Videodarslar','Darsni tanlang') : ''}
    </section>
    <details class="box"><summary>Qo‘shimcha darslar</summary>
      <div class="flow examintro">${lessons}<a class="textbtn" href="${production}/klassik.html">Avvalgi mashqlar to‘plami</a></div>
    </details>`, 'home');
}

function initQuiz(kind,l=s.level){const raw=kind==='placement'?levels.flatMap(k=>grammar[k]):kind==='daily'?berlin[l]:kind==='examQuiz'?exam[l]:shuffle(grammar[l]);
quiz={kind,level:l,rows:raw.map(q=>({...q,choices:shuffle(q.choices)})),index:0,answers:[],chosen:null,done:false,xp:0};}
function quizView(){const kind=route,l=validLevel(parts[1]||s.level);if(!quiz||quiz.kind!==kind||quiz.level!==l)initQuiz(kind,l);const q=quiz;const titles={daily:'Ein Tag in Berlin',grammar:'Grammatik',placement:'Darajani aniqlash',examQuiz:'telc Deutsch '+l};
if(q.done){let right=q.answers.filter(Boolean).length;let score=right+' / '+q.rows.length;let text=kind==='placement'?'Tavsiya etilgan daraja <b>'+scoreLevel(right)+'</b>. Bu qisqa test grammatika va lug‘atni tekshiradi.':kind==='examQuiz'?'O‘qish, grammatika va tinglash qismi yakunlandi. Yozish bilan davom eting.':'Mashg‘ulot yakunlandi. Profilingizga '+q.xp+' XP qo‘shildi.';
return page(titles[kind],'','<div class="box result"><span class="tileicon sage">'+icon('check',25)+'</span><h2>'+score+' to‘g‘ri</h2><p>'+text+'</p>'+ (kind==='examQuiz'?btn('exam-write','Schreiben’ga o‘tish','pen'):kind==='placement'?btn('apply-test','Darajani qo‘llash','check'):btn('again','Yana mashq qilish','repeat'))+'</div>'+q.rows.map((r,i)=>q.answers[i]?'':'<div class="box"><b>'+esc(r.prompt)+'</b><p>'+esc(r.answer)+'</p><p class="muted">'+esc(r.note)+'</p></div>').join(''),kind==='daily'?'home':'practice');}
const item=q.rows[q.index];return page(titles[kind],kind==='placement'?'Har bir savolga bitta javob belgilang.':l+' · '+(item.type||'Qisqa mashq'),'<section class="box"><div class="spread"><span class="pill">'+(item.type||'Savol')+'</span><b>'+ (q.index+1)+' / '+q.rows.length+'</b></div><div class="progress"><i style="width:'+((q.index+1)/q.rows.length*100)+'%"></i></div>'+(item.passage?'<div class="reading" lang="de">'+esc(item.passage)+'</div>':'')+(item.audio?btn('listen-question','Xabarni eshitish','headphones',true)+'<details><summary>Tinglash matni</summary><p lang="de">'+esc(item.audio)+'</p></details>':'')+'<h2 class="question">'+esc(item.prompt)+'</h2>'+item.choices.map((a,i)=>'<button class="choice '+(q.chosen!==null?(a===item.answer?'good':a===q.chosen?'bad':''):'')+'" data-option="'+i+'" '+(q.chosen!==null?'disabled':'')+'><b>'+String.fromCharCode(65+i)+'</b>'+esc(a)+'</button>').join('')+(q.chosen!==null?'<div class="feedback '+(item.answer===q.chosen?'good':'bad')+'"><b>'+(item.answer===q.chosen?'To‘g‘ri!':'To‘g‘ri javob — '+esc(item.answer))+'</b><br>'+esc(item.note)+'</div><div class="space"></div>'+btn('next',''+(q.index+1===q.rows.length?'Natijani ko‘rish':'Keyingi savol')):'')+'</section>',kind==='daily'?'home':kind==='examQuiz'?'exam/'+l:'practice');}
function answerQuiz(i){if(!quiz||quiz.done||quiz.chosen!==null)return;const item=quiz.rows[quiz.index];if(item.choices[i]===undefined)return;quiz.chosen=item.choices[i];quiz.answers.push(quiz.chosen===item.answer);render();announce(quiz.chosen===item.answer?'To‘g‘ri':'To‘g‘ri javob '+item.answer);}
function advance(){if(!quiz||quiz.done||quiz.chosen===null)return;if(quiz.index+1<quiz.rows.length){quiz.index++;quiz.chosen=null;}else{quiz.done=true;quiz.xp=5+quiz.answers.filter(Boolean).length*3;if(quiz.kind==='placement')s.lastTest={right:quiz.answers.filter(Boolean).length,total:quiz.rows.length,date:today()};if(quiz.kind==='examQuiz'&&examRun)examRun.score=quiz.answers.filter(Boolean).length;award(quiz.kind,quiz.xp);}render();}
const production='https://deutsch-mit-baxtiyor.vercel.app';
const apiBase = location.hostname.endsWith('.chatgpt.site') ? production : '';
function sayGerman(text){if(text)say(text,apiBase+'/api/tts?lang=de&text='+encodeURIComponent(text));}
async function postApi(path,body){
 const r=await fetch(apiBase+'/api/'+path,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body),signal:AbortSignal.timeout(55000)});
 if(!r.ok)throw Error();const d=await r.json();if(d.error)throw Error();return d;
}
const bookUrls = ['https://telc-imtihon-a1.netlify.app','https://telc-mit-baxtiyor-a2.netlify.app','https://telc-mit-baxtiyor.netlify.app'];

function initWords(tab = 'cards', retry = null) {
  const key = parts[1] === 'saved' ? 'saved' : levels.includes(parts[1]) ? parts[1] : s.level;
  const source = key === 'saved' ? s.saved : decks[key];
  words = {
    key, list: retry || [...source], tab, index: 0, flip: false,
    choices: [], response: null, done: false, missed: [], retry: !!retry,
  };
  wordOptions();
}

function wordOptions() {
  if (!words.list.length || words.tab !== 'test') return;
  const current = words.list[words.index];
  const invalid = new Set(words.list.filter(w => norm(current.uz) === norm(w.uz)).map(w => norm(w.de)));
  const choices = [current.de];
  // Prefer same-level distractors. A personal deck can contain only one word.
  for (const word of [...shuffle(words.list), ...shuffle(decks[words.key] || decks[s.level])]) {
    const key = norm(word.de);
    if (invalid.has(key) || norm(current.uz) === norm(word.uz)) continue;
    choices.push(word.de);
    invalid.add(key);
    if (choices.length === 3) break;
  }
  words.choices = shuffle(choices);
}

function wordResult() {
  const { list, missed, tab } = words;
  const summary = tab === 'cards' ? list.length + ' ta kartochkani ko‘rib chiqdingiz.'
    : (list.length - missed.length) + ' / ' + list.length + ' ta to‘g‘ri javob';
  const action = tab === 'cards' ? btn('word-test','Testni boshlash','quiz')
    : missed.length ? btn('word-retry','Xatolarni takrorlash','repeat') : '';
  return `<div class="box result">
    <span class="tileicon sage">${icon('check',25)}</span>
    <h2>Mashq yakunlandi</h2><p>${summary}</p>
    <div class="line">${action}${btn('word-again','Boshidan boshlash','repeat',true)}</div>
  </div>`;
}

function wordCard(item, next) {
  const flip = words.flip;
  return `<button class="vocab-card ${flip ? 'german' : ''}" data-act="flip" aria-pressed="${flip}">
    <span class="card-language">${flip ? 'Deutsch' : 'O‘zbekcha'}</span>
    <strong lang="${flip ? 'de' : 'uz'}">${esc(flip ? item.de : item.uz)}</strong>
    ${flip && item.example ? '<span class="card-example" lang="de">' + esc(item.example) + '</span>' : ''}
    <span class="flip-hint">${icon('repeat',16)} ${flip ? 'O‘zbekchasini ko‘rish' : 'Nemischasini ko‘rish'}</span>
  </button>
  <div class="card-controls">
    ${ib('word-audio','audio','Nemischa tinglash')}${saveBtn(item)}${next}
  </div>`;
}

function wordTest(item, next) {
  const answered = words.response !== null;
  const correct = words.choices[words.response] === item.de;
  const options = words.choices.map((option, index) => {
    const status = !answered ? '' : option === item.de ? 'good' : index === words.response ? 'bad' : '';
    return `<button class="choice ${status}" data-word-option="${index}" ${answered ? 'disabled' : ''}>
      <b>${String.fromCharCode(65 + index)}</b><span lang="de">${esc(option)}</span></button>`;
  }).join('');
  return `<div class="word-test">
    <h2 class="question">${esc(item.uz)}</h2>${options}
    ${answered ? `<div role="status" class="feedback ${correct ? 'good' : 'bad'}">
      <strong>${correct ? 'To‘g‘ri!' : 'To‘g‘ri javob — ' + esc(item.de)}</strong>
      ${item.example ? '<p lang="de">' + esc(item.example) + '</p>' : ''}
    </div><div class="card-controls">${ib('word-audio','audio','Nemischa tinglash')}${next}</div>` : ''}
  </div>`;
}

function wordsView() {
  if (!words) initWords();
  const { key, list, index, tab } = words;
  const savedOnly = key === 'saved';
  const level = savedOnly ? s.level : key;
  const switcher = `<nav class="deck-links" aria-label="Lug‘at to‘plami">
    <a href="#words/${level}" ${savedOnly ? '' : 'aria-current="page"'}>${icon('book',17)} ${level} · Kundalik</a>
    <a href="#words/saved" ${savedOnly ? 'aria-current="page"' : ''}>${icon('bookmark',16)} Shaxsiy <b>${s.saved.length}</b></a>
  </nav>`;
  let body;
  if (!list.length) {
    body = `<div class="box result"><span class="skill-art skill-words"></span>
      <h2>Shaxsiy lug‘atingiz bo‘sh</h2>
      <p>Kartochka yoki tarjima yonidagi xatcho‘pni bosib, so‘z saqlang.</p>
      <a href="#words" class="btn">Kundalik lug‘atni ochish</a></div>`;
  } else if (words.done) {
    body = wordResult();
  } else {
    const next = btn('word-next',index === list.length - 1 ? 'Yakunlash' : 'Keyingisi');
    const progress = (index + 1) / list.length * 100;
    body = `<section class="deck">
      <div class="spread">
        <div class="word-tabs">${[['cards','Kartochka'],['test','Test']].map(([id,label]) =>
          `<button data-wtab="${id}" aria-pressed="${id === tab}">${label}</button>`).join('')}</div>
        <span class="deck-index">${index + 1} / ${list.length}</span>
      </div>
      <div class="progress"><i style="width:${progress}%"></i></div>
      ${tab === 'cards' ? wordCard(list[index],next) : wordTest(list[index],next)}
    </section>`;
  }
  return page('Wortschatz','',switcher + body,'home');
}

function wordAdvance() {
  if (!words || words.done || (words.tab === 'test' && words.response === null)) return;
  stopSound();
  if (words.index + 1 === words.list.length) {
    words.done = true;
    const correct = words.tab === 'test' ? words.list.length - words.missed.length : 0;
    award('words', (words.retry ? 0 : 10) + correct);
  } else {
    words.index++;
    words.response = null;
    words.flip = false;
    wordOptions();
  }
  render();
}

function examHome(){const l=parts[1]==='B2'?'B2':'B1';return page('telc Deutsch '+l,'Imtihon ko‘nikmalari uchun qisqa sinov.','<div class="box flow"><span class="pill">Mini sinov · '+l+'</span><h2>Beshta ko‘nikmani mashq qiling</h2><p>Avval matn, grammatika va tinglash bo‘yicha uchta savolga javob bering. Keyin xat yozing va suhbat mashqini bajaring.</p><div class="line">'+btn('start-exam','Mini sinovni boshlash','play')+'<a class="btn soft" href="#speak/'+l+'/training">Sprechen mashqi</a><a class="btn soft" href="'+production+'/'+l.toLowerCase()+'-studio.html">To‘liq imtihon studiyasi</a></div></div>');}
const levelHere=()=>validLevel(parts[1]||s.level);
function writing(){
 const l=levelHere(),task=writes[l];writeKey='write-'+l+(parts[2]==='exam'?'-exam':'');const value=s.drafts[writeKey]||'',count=value.trim()?value.trim().split(/\s+/).length:0;
 return page('Schreiben',l+' · '+task.title,'<div class="box"><div class="overline">Yozma topshiriq</div><h2>'+task.title+'</h2><p>'+task.brief+'</p><ul>'+task.points.map(p=>'<li>'+p+'</li>').join('')+'</ul><label for="writing" class="formlabel">Nemischa javobingiz</label><textarea class="textarea" id="writing" maxlength="4000" placeholder="Javobingizni shu yerga yozing…">'+esc(value)+'</textarea><div class="spread"><span class="note" id="wordcount">'+count+' ta so‘z</span><span class="note">Qoralama saqlanadi</span></div><div class="space"></div><div class="line">'+btn('write-ai',writeBusy?'Tekshirilmoqda…':'AI bilan tekshirish','pen')+btn('write-review','Namuna bilan solishtirish','book',true)+'</div>'+(writingFeedback?'<div id="writing-feedback" class="feedback">'+esc(writingFeedback)+'</div>':'')+(parts[2]==='exam'&&examRun?.written?'<div class="space"></div>'+btn('exam-speak','Sprechen’ga o‘tish','mic'):'')+'</div>',parts[2]==='exam'?'exam/'+l:'practice');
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
const languageLabels = { auto: 'Avtomatik', de: 'Nemischa', uz: 'O‘zbekcha', ru: 'Ruscha', mixed: 'Aralash', other: 'Boshqa til' };
const verdictLabels = { correct: 'To‘g‘ri ifodaladingiz', improve: 'Tuzatish tavsiya etiladi', translation: 'Nemischada shunday aytiladi', question: 'Savolingizga javob', unclear: 'Ovoz aniq eshitilmadi' };
let speakRequest = null;
let draftAudio = null;
let recorderState = 'idle';
let recordSeconds = 0;
const speechDrafts = new Map();
const draftKey = t => [t.level, t.mode, t.examFlow, t.topic, t.turn].join('/');
function rememberSpeechDraft(t, text) {
  t.draft = text;
  if (text) speechDrafts.set(draftKey(t), text);
  else speechDrafts.delete(draftKey(t));
}

function getTalk() {
  if (!talk) {
    const level = levelHere();
    const examFlow = parts[2] === 'exam';
    const mode = examFlow || parts[2] === 'training' ? 'exam' : 'chat';
    talk = { level, examFlow, mode, language: 'auto', topic: 0, turn: 0, draft: '', history: [], result: null, tip: false, done: false, error: '' };
    talk.draft = speechDrafts.get(draftKey(talk)) || '';
  }
  return talk;
}
function currentTopic(t) { return topics[t.level][t.topic]; }
function currentPrompt(t) { return currentTopic(t).prompts[t.turn]; }

function releaseDraftAudio() {
  if (draftAudio) URL.revokeObjectURL(draftAudio.url);
  draftAudio = null;
}
function setDraftAudio(blob, filename = '') {
  releaseDraftAudio();
  draftAudio = { blob, filename, url: URL.createObjectURL(blob) };
  getTalk().error = '';
}
const recorder = makeRecorder({
  onClip: setDraftAudio,
  onError(message) { getTalk().error = message; if (route === 'speak') render(); },
  onStatus(state, elapsed = 0) {
    const changed = recorderState !== state;
    recorderState = state;
    recordSeconds = elapsed;
    if (route !== 'speak') return;
    if (changed) render();
    else if ($('#mic-duration')) $('#mic-duration').textContent = '0:' + String(elapsed).padStart(2, '0');
  },
});
function clearSpeakingAudio() {
  recorder.cancel();
  recorderState = 'idle';
  releaseDraftAudio();
}
function resetSpeaking() {
  speakRequest?.abort();
  speakRequest = null;
  speakBusy = false;
  clearSpeakingAudio();
  talk = null;
}

function phraseList(phrases) {
  return '<ul class="speech-phrases">' + phrases.map(phrase =>
    '<li><b lang="de">' + esc(phrase.phrase ?? phrase.de) + '</b><span>' +
    esc(phrase.meaning ?? phrase.uz) + '</span></li>').join('') + '</ul>';
}
function germanExample(label, text, action) {
  if (!text) return '';
  return '<div class="speech-example"><div class="spread"><strong>' + label + '</strong>' +
    ib(action, 'audio', label + 'ni tinglash') + '</div><p lang="de">' + esc(text) + '</p></div>';
}
function analysisCard(t) {
  const r = t.result;
  if (!r || speakBusy || t.error) return '';
  const label = verdictLabels[r.verdict] || 'AI tahlili';
  const heard = r.recognized_speech;
  const errors = r.mistakes?.length
    ? '<h3>Nimani tuzatish kerak?</h3><ul class="speech-phrases">' + r.mistakes.slice(0, 4).map(row => '<li><span lang="de"><s>' + esc(row.wrong) + '</s> → <b>' + esc(row.correct) + '</b></span><span>' + esc(row.explanation) + '</span></li>').join('') + '</ul>'
    : '';
  const examNotes = t.mode === 'exam' ? [
    ['Yaxshi ishlagan joyi', r.strength], ['Keyingi gapda sinab ko‘ring', r.next_step],
  ].map(([heading, value]) => value ? '<div class="speech-transcript"><strong>' + heading +
    '</strong><p>' + esc(value) + '</p></div>' : '').join('') : '';
  const phrases = r.useful_phrases?.length ? r.useful_phrases.slice(0, 4) : t.mode === 'exam' ? currentPrompt(t).phrases : [];
  const unsure = r.verdict === 'unclear';
  return '<section class="box speech-result" id="speech-feedback" tabindex="-1" aria-label="Sprechen tahlili">' +
    '<div class="spread"><span class="pill">' + esc(label) + '</span>' +
    (languageLabels[r.detected_language] ? '<span class="note">' + esc(languageLabels[r.detected_language]) + '</span>' : '') + '</div>' +
    (heard ? '<div class="speech-transcript"><strong>' + (r.wasAudio ? 'AI eshitgan matn' : 'Siz yozdingiz') + '</strong><p>' + esc(heard) + '</p></div>' : '') +
    '<p class="speech-explanation">' + esc(r.uz_reply) + '</p>' + examNotes + errors +
    germanExample('Sizning fikringiz nemischada', r.corrected_de, 'talk-hear-corrected') +
    germanExample('Suhbatdoshning javobi', r.de_reply && t.mode === 'chat' ? r.de_reply : '', 'talk-hear-reply') +
    germanExample('Namuna javob', r.sample_answer && r.sample_answer !== r.de_reply && !unsure ? r.sample_answer : '', 'talk-hear-sample') +
    (r.pronunciation_tip && r.wasAudio ? '<p class="muted">' + esc(r.pronunciation_tip) + '</p>' : '') +
    (phrases.length && !unsure ? '<h3>Redemittel</h3>' + phraseList(phrases) : '') +
    '<div class="line speech-actions">' +
    (r.corrected_de && heard && norm(r.corrected_de) !== norm(heard) ? btn('talk-save-review', hasCurrentReview(t) ? 'Takrorlashga saqlandi' : 'Takrorlashga qo‘shish', 'bookmark', true) : '') +
    (t.mode === 'exam' && !unsure && !t.done ? btn('talk-next', t.turn + 1 < currentTopic(t).prompts.length ? 'Keyingi savol' : 'Mashqni yakunlash', 'check') : '') +
    (t.mode === 'chat' && !unsure ? btn('talk-continue', 'Suhbatni davom ettirish', 'chat', true) : '') + '</div></section>';
}

function talkHistory(t) {
  const previous = t.history.slice(0, t.result && !speakBusy && !t.error ? -2 : undefined).slice(-8);
  return previous.length ? '<details class="box"><summary>Oldingi suhbat</summary>' + previous.map(m =>
    '<div class="chatbubble ' + (m.role === 'user' ? 'mine' : '') + '">' + esc(m.text) + '</div>').join('') + '</details>' : '';
}
function speaking() {
  const t = getTalk();
  const topic = currentTopic(t);
  const prompt = currentPrompt(t);
  const back = t.examFlow ? 'exam/' + t.level : t.mode === 'chat' ? 'home' : 'practice';
  if (t.done) {
    return page('Sprechen', t.level + ' · ' + topic.title,
      '<div class="box result"><span class="tileicon sage">' + icon('check', 26) + '</span><h2>Mashq yakunlandi</h2>' +
      '<p>' + (t.examFlow ? 'Mini sinovdagi tanlovli savollar · ' + (examRun?.score ?? 0) + ' / 3. ' : '') +
      'Gapirish bo‘yicha ' + topic.prompts.length + ' ta javob tahlil qilindi.</p>' +
      btn('talk-new', 'Yangi mashq', 'repeat') + '</div>' + analysisCard(t), back);
  }
  const examMode = t.mode === 'exam';
  const modeLock = speakBusy || recorderState !== 'idle' ? ' disabled' : '';
  const selector = t.examFlow ? '' : '<div class="speech-modes" aria-label="Mashq turi">' +
    '<button aria-pressed="' + !examMode + '" data-talk-mode="chat"' + modeLock + '>' + icon('chat', 21) + '<span><b>Erkin suhbat</b></span></button>' +
    '<button aria-pressed="' + examMode + '" data-talk-mode="exam"' + modeLock + '>' + icon('quiz', 21) + '<span><b>Imtihon savollari</b></span></button></div>';
  const topicSelection = examMode && !t.examFlow ? '<label class="formlabel" for="speech-topic">Mavzu</label><select id="speech-topic" class="field"' +
    (speakBusy || recorderState !== 'idle' ? ' disabled' : '') + '>' +
    topics[t.level].map((item, index) => '<option value="' + index + '"' + (index === t.topic ? ' selected' : '') +
    '>' + esc(item.title) + '</option>').join('') + '</select>' : '';
  const promptBox = examMode ? '<div class="speech-prompt"><div class="spread"><div class="overline">Savol ' + (t.turn + 1) +
    ' / ' + topic.prompts.length + '</div>' + ib('talk-listen', 'audio', 'Savolni tinglash') + '</div>' +
    '<h2 lang="de">' + esc(prompt.de) + '</h2><p>' + esc(prompt.uz) + '</p>' +
    '<details' + (t.tip ? ' open' : '') + ' id="speech-hint"><summary>Redemittel va namuna javob</summary>' +
    phraseList(prompt.phrases) + germanExample('Namuna javob', prompt.model, 'talk-hear-model') + '</details></div>'
    : '<div class="conversation-intro"><h2>Bugun nima haqida gaplashamiz?</h2></div>';
  const working = recorderState === 'waiting' || recorderState === 'finishing';
  const recording = recorderState === 'recording';
  const micLabel = recording ? 'Yozuvni to‘xtatish' : recorderState === 'waiting' ? 'Mikrofonni bekor qilish'
    : working ? 'Yozuv tayyorlanmoqda…' : 'Ovoz yozish';
  const canSend = !speakBusy && !working && !recording;
  const transcriptHint = examMode ? 'Fikringizni nemischa ayting. O‘zbekcha yoki ruscha javob uchun AI nemischa variant beradi.'
    : 'Masalan, «Vaqtingiz bormi?» nemischada qanday aytiladi?';
  const displayedDraft = draftAudio ? '<audio controls preload="metadata" aria-label="Ovozli javobingiz" src="' +
    esc(draftAudio.url) + '"></audio>' + ib('talk-remove-audio', 'close', 'Yozuvni olib tashlash') : '';

  return page('Sprechen', t.level + ' · AI suhbatdosh', selector + '<section class="box speech-shell">' +
    topicSelection + promptBox + '<div class="spread speech-input-head"><label for="talktext" class="formlabel">Matn yoki ovoz</label>' +
    '<label class="speech-lang">Ovoz tili <select id="speech-language"' + (speakBusy ? ' disabled' : '') + '>' +
    ['auto', 'de', 'uz', 'ru'].map(l => '<option value="' + l + '"' + (t.language === l ? ' selected' : '') + '>' +
    languageLabels[l] + '</option>').join('') + '</select></label></div>' +
    '<textarea id="talktext" class="textarea speech-input" maxlength="1800" placeholder="' + esc(transcriptHint) + '"' +
    (speakBusy ? ' readonly' : '') + '>' + esc(t.draft) + '</textarea>' +
    (displayedDraft ? '<div class="recording-preview">' + displayedDraft + '</div>' : '') +
    '<div class="line speech-actions"><button class="btn soft mike' + (recording ? ' recording' : '') +
    '" data-act="record"' + (speakBusy || recorderState === 'finishing' ? ' disabled' : '') + '>' + icon('mic', 17) + micLabel +
    (recording ? ' <span id="mic-duration">0:' + String(recordSeconds).padStart(2, '0') + '</span>' : '') + '</button>' +
    '<label class="upload-audio">' + icon('upload', 16) + '<span>Audio fayl</span><input type="file" id="speech-upload" accept="audio/*,.webm,.ogg,.m4a,.wav,.mp3"' +
    (!canSend ? ' disabled' : '') + '></label><button class="btn" data-act="talk-send"' + (!canSend ? ' disabled' : '') +
    '>' + icon('send', 17) + (examMode ? (draftAudio ? 'Ovozni tahlil qilish' : 'Javobni tahlil qilish') : (draftAudio ? 'Ovozni yuborish' : 'Yuborish')) + '</button>' +
    (draftAudio && t.draft.trim() ? '<button class="btn soft" data-act="talk-send-text"' + (!canSend ? ' disabled' : '') + '>Matnni yuborish</button>' : '') + '</div>' +
    '<p class="note">' + (draftAudio ? 'Audio va matnni alohida yuborishingiz mumkin.' : 'Nemischa, o‘zbekcha yoki ruscha. Ovoz yozuvi 35 soniyagacha.') + '</p>' +
    (speakBusy ? '<div class="speech-status" role="status"><span><i class="spinner"></i> ' + (draftAudio ? 'Ovoz tahlil qilinmoqda…' : 'Javob tayyorlanmoqda…') + '</span>' +
      textBtn('talk-cancel', 'Bekor qilish', 'close') + '</div>' : '') +
    (t.error ? '<div class="feedback bad" role="alert">' + esc(t.error) + '</div>' : '') + '</section>' + analysisCard(t) + talkHistory(t), back);
}

function setTalkMode(mode, topic = 0) {
  if (!['chat', 'exam'].includes(mode) || speakBusy || recorderState !== 'idle') return;
  const language = talk?.language || 'auto';
  resetSpeaking();
  const session = getTalk();
  session.mode = mode;
  session.language = language;
  session.topic = topics[session.level][topic] ? topic : 0;
  session.draft = speechDrafts.get(draftKey(session)) || '';
  render();
}
async function record() {
  if (speakBusy) return;
  if (recorderState === 'recording') { recorder.stop(); return; }
  if (recorderState === 'waiting') { clearSpeakingAudio();render();return; }
  if (recorderState !== 'idle') return;
  stopSound();
  await recorder.start();
}
function selectSpeechUpload(input) {
  const file = input.files?.[0];
  if (!file || speakBusy || recorderState !== 'idle') return;
  if (file.size > 3000000 || file.size < 100) {
    getTalk().error = 'Hajmi 3 MB gacha bo‘lgan qisqa audio faylni tanlang.';
    render();
    return;
  }
  setDraftAudio(file, file.name);
  render();
}
async function requestSpeech(payload, controller) {
  const timeout = setTimeout(() => controller.abort('timeout'), 28500);
  try {
    const response = await fetch(apiBase + '/api/sprechen', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      signal: controller.signal,
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok || !data.uz_reply) throw new Error((response.status === 413 ? 'Audio juda katta. Qisqaroq yozuv yuboring.' : data.error) || 'AI’dan javob olinmadi. Qayta urinib ko‘ring.');
    return data;
  } finally { clearTimeout(timeout); }
}
async function sendTalk(useAudio = true) {
  const t = getTalk();
  if (speakBusy || recorderState !== 'idle') return;
  const clip = useAudio ? draftAudio : null;
  const input = t.draft.trim();
  if (!input && !clip) {
    toast('Savol yozing yoki ovoz yozib oling.');
    $('#talktext')?.focus();
    return;
  }
  const controller = new AbortController();
  speakRequest = controller;
  speakBusy = true;
  stopSound();
  t.error = '';
  render();
  const payload = { mode: t.mode, level: t.level, text: clip ? '' : input, language: t.language };
  if (t.mode === 'exam') {
    payload.examType = 'telc';
    payload.taskTitle = currentTopic(t).title;
    payload.taskPrompt = currentPrompt(t).de;
  } else payload.history = t.history.slice(-6);
  try {
    if (clip) {
      try { Object.assign(payload, await prepareAudio(clip.blob, clip.filename)); }
      catch (error) {
        throw new Error(error instanceof RangeError
          ? '45 soniyadan qisqaroq ovoz yuboring.'
          : 'Audio formati o‘qilmadi. WAV, MP3 yoki M4A faylini tanlang yoki qayta ovoz yozing.');
      }
    }
    if (speakRequest !== controller) return;
    const result = await requestSpeech(payload, controller);
    if (speakRequest !== controller) return;
    t.result = { ...result, wasAudio: !!clip };
    if (result.verdict !== 'unclear') {
      if (clip) releaseDraftAudio();
      else rememberSpeechDraft(t, '');
      if (t.mode === 'chat') {
        t.history = [...t.history, { role: 'user', text: result.recognized_speech },
          { role: 'assistant', text: [result.uz_reply, result.de_reply].filter(Boolean).join('\n') }].slice(-10);
        award('speak', 5);
      }
    }
  } catch (error) {
    if (speakRequest !== controller) return;
    t.error = controller.signal.aborted
      ? 'AI javobi vaqtida kelmadi. Yozuvingiz tayyor turibdi. Qayta yuboring.'
      : (error instanceof TypeError ? 'Ulanishda xato yuz berdi. Internetni tekshirib qayta yuboring.' : error.message);
    if (t.mode === 'exam') t.tip = true;
  } finally {
    if (speakRequest === controller) {
      speakRequest = null;
      speakBusy = false;
      render();
      if (t.error) announce(t.error);
      else if (t.result) { $('#speech-feedback')?.focus(); announce(verdictLabels[t.result.verdict] || 'Tahlil tayyor'); }
    }
  }
}
function cancelSpeech() {
  speakRequest?.abort();
  speakRequest = null;
  speakBusy = false;
  getTalk().error = 'Yuborish bekor qilindi. Matn yoki ovozingiz shu yerda.';
  render();
}
function nextSpeech() {
  const t = getTalk();
  if (speakBusy || recorderState !== 'idle' || t.done || !t.result || t.result.verdict === 'unclear') return;
  clearSpeakingAudio();
  if (t.turn + 1 === currentTopic(t).prompts.length) {
    t.done = true;
    award('speak', 15);
    if (t.examFlow && examRun) award('exam', 10);
  } else {
    t.turn++;
    t.result = null;
    t.tip = false;
  }
  t.error = '';
  t.draft = speechDrafts.get(draftKey(t)) || '';
  render();
  window.scrollTo(0, 0);
}
let sprint = null;
let sprintTicker = null;

function sprintView() {
  if (!sprint) {
    return page('B1 Sprechen Sprint', 'Uchta qism. Har biriga 60 soniya.',
      '<div class="box flow sprint-flow"><h2>Ovoz chiqarib mashq qiling</h2><ol>' +
      speakingParts.map(part => '<li><b lang="de">' + part.title + '</b> · ' + part.uz + '</li>').join('') +
      '</ol><p>Har qismdan so‘ng Redemittel va namunani oching. O‘z javobingizda nimalarni bajarganingizni belgilang.</p>' +
      btn('sprint-start', 'Sprintni boshlash', 'play') + '</div>');
  }
  if (sprint.index === speakingParts.length) {
    return page('B1 Sprechen Sprint', 'Mashg‘ulot yakunlandi.',
      '<div class="box flow sprint-flow"><h2>Siz belgilagan ko‘nikmalar</h2>' +
      speakingParts.map((part, index) => '<div class="sprint-task"><strong>' + part.uz + '</strong><p>' +
        (sprint.checked[index].length ? sprint.checked[index].map(point => part.points[point]).join(' ') : 'Bu qism uchun belgi qo‘yilmadi.') +
        '</p></div>').join('') + '<div class="line">' + btn('sprint-start', 'Yana boshlash', 'repeat') +
      '<a class="btn soft" href="#speak/B1/training">AI bilan mashq qilish</a></div></div>');
  }
  const part = speakingParts[sprint.index];
  const left = sprint.review ? sprint.left : remainingSeconds(sprint.deadline);
  return page('B1 Sprechen Sprint', part.uz,
    '<div class="box flow sprint-flow"><div class="spread"><span class="pill">Teil ' + (sprint.index + 1) +
    ' / ' + speakingParts.length + '</span><strong id="sprint-clock" class="sprint-clock" aria-label="Qolgan vaqt">' +
    clockFace(left) + '</strong></div><div class="sprint-task" lang="de"><h2>' + part.title + '</h2><p>' +
    part.prompt + '</p></div>' + (sprint.review
      ? '<div class="speech-tip"><h3>Javobingizda nimalar bor edi?</h3>' +
        part.points.map((point, i) => '<label><input type="checkbox" data-sprint-point="' + i + '"' +
          (sprint.checked[sprint.index].includes(i) ? ' checked' : '') + '>' + point + '</label>').join('') + '</div>' +
        '<h3>Redemittel</h3>' + phraseList(part.phrases.map(([de, uz]) => ({de, uz}))) +
        germanExample('Namuna javob', part.model, 'sprint-hear') +
        '<div class="sprint-controls">' + btn('sprint-next', sprint.index === speakingParts.length - 1 ? 'Yakunlash' : 'Keyingi qism', 'check') + '</div>'
      : '<div class="line">' + btn('sprint-hear', 'Topshiriqni tinglash', 'audio', true) + btn('sprint-review', 'Javobimni tugatdim', 'check') + '</div>') +
    '</div>');
}

function clockFace(seconds) {
  return String(Math.floor(seconds / 60)).padStart(2, '0') + ':' + String(seconds % 60).padStart(2, '0');
}

function reviewSprint() {
  if (!sprint || sprint.review || sprint.index >= speakingParts.length) return;
  sprint.left = remainingSeconds(sprint.deadline);
  sprint.review = true;
  stopSound();
  clearInterval(sprintTicker);
  render();
  announce(sprint.left ? 'O‘z javobingizni tekshiring.' : 'Vaqt tugadi. O‘z javobingizni tekshiring.');
}

function beginSprintPart() {
  stopSound();
  clearInterval(sprintTicker);
  sprint.deadline = Date.now() + sprintSeconds * 1000;
  sprint.review = false;
  render();
  window.scrollTo(0, 0);
  sprintTicker = setInterval(() => {
    const left = remainingSeconds(sprint.deadline);
    if (!left) reviewSprint();
    else if ($('#sprint-clock')) $('#sprint-clock').textContent = clockFace(left);
  }, 250);
}

function nextSprintPart() {
  if (!sprint?.review || sprint.index >= speakingParts.length) return;
  sprint.index++;
  if (sprint.index < speakingParts.length) beginSprintPart();
  else {
    stopSound();
    award('sprint', 15);
    render();
    announce('Sprechen Sprint yakunlandi.');
  }
}
function resolveLocal(text,dir){
 const query=norm(text);for(const w of allWords){
 const de=[norm(w.de),norm(w.de).replace(/^(der|die|das) /,'')];
 const uz=[norm(w.uz),...w.uz.split(/[;,/]/).map(norm)];
 if(dir!=='uz-de'&&de.includes(query))return {...w,out:w.uz};
 if(dir!=='de-uz'&&uz.includes(query))return {...w,out:w.de};
 }
 if (dir !== 'uz-de') {
   const entries = findNouns(query);
   if (entries.length === 1) {
     const entry = entries[0], singular = norm(entry.word);
     if ([singular, norm(entry.article + ' ' + entry.word)].includes(query)) {
       return { ...toSavedNoun(entry), out: entry.uz, note: entry.uzExample, showNoun: true };
     }
   }
 }
 return null;
}
function translator(){let d=translation;return page('Tarjimon','Nemischa va o‘zbekcha so‘z yoki gaplarni tarjima qiling.','<div class="quick-link">'+row('artikel','search','Artikel qidirish','Otning artikli, tarjimasi va misoli','sage')+'</div><div class="box"><div class="segmented">'+[['auto','Avto'],['de-uz','DE → UZ'],['uz-de','UZ → DE']].map(([k,n])=>'<button class="'+(direction===k?'on':'')+'" data-dir="'+k+'">'+n+'</button>').join('')+'</div><label class="formlabel" for="trtext">Matn</label><textarea id="trtext" class="textarea" maxlength="2200" placeholder="Masalan, unterwegs sein">'+esc(translatorText)+'</textarea><div class="line examintro">'+['ä','ö','ü','ß'].map(c=>'<button class="btn soft" data-letter="'+c+'">'+c+'</button>').join('')+'</div><div class="spread">'+btn('translate',transBusy?'Tarjima qilinmoqda…':'Tarjima qilish','translate')+textBtn('clear-trans','Tozalash')+'</div></div>'+(d?d.error?'<div id="tr-result" role="status" class="feedback">'+esc(d.error)+'</div>':'<div id="tr-result" class="box"><div class="spread"><span class="overline">'+(d.local?'Lug‘atdan':'AI tarjimasi')+'</span>'+saveBtn(d)+'</div>'+(d.showNoun?'<p lang="de" class="translated-noun">'+esc(d.de)+'</p>':'')+'<h2 class="wordout">'+esc(d.out)+'</h2>'+(d.example?'<div class="reading" lang="de">'+esc(d.example)+'</div>':'')+(d.note?'<p class="muted">'+esc(d.note)+'</p>':'')+textBtn('trans-audio','Nemischasini tinglash','audio')+'</div>':''),'home');}
function displayTranslation() {
  render();
  $('#tr-result')?.scrollIntoView({block:'nearest'});
}
let trRequest=0;
async function translate(){const text=translatorText.trim();if(!text){toast('Tarjima qilish uchun matn kiriting.');return;}const found=resolveLocal(text,direction);if(found){translation={...found,local:true};displayTranslation();return;}
 if(transBusy)return;const epoch=listenEpoch,request=++trRequest;transBusy=true;translation=null;render();
 try{const d=await postApi('translate',{text,direction});if(epoch!==listenEpoch||request!==trRequest)return;if(!d.translation)throw Error();const fromDe=direction==='de-uz'||direction==='auto'&&d.detected_lang==='de';
 translation={de:d.german_text||(fromDe?text:d.translation),uz:fromDe?d.translation:text,out:d.translation,example:d.example_de,note:d.grammar_note,showNoun:fromDe&&!!d.article};}
 catch{if(epoch===listenEpoch&&request===trRequest)translation={error:'Bu matn ichki lug‘atda topilmadi. AI xizmatidan ham javob kelmadi. Qayta urinib ko‘ring.'};}
 finally{if(epoch===listenEpoch&&request===trRequest){transBusy=false;displayTranslation();}}}
function legacyData(){try{if(s.legacyImported||localStorage.getItem('lernstudio.legacy-owner'))return null;return JSON.parse(localStorage.getItem('dmb_state_v2'));}catch{return null;}}
function migrate(){const old=legacyData();if(!old)return;const todayXp=old.lastDate===new Date().toISOString().slice(0,10)?Math.max(0,Number(old.dailyXp)||0):0;
 s.legacyXp=Math.max(0,(Number(old.xp)||0)-todayXp);s.days[today()]=(s.days[today()]||0)+todayXp;
 for(const w of Array.isArray(old.savedWords)?old.savedWords:[]){if(typeof w?.de==='string'&&typeof w?.uz==='string'&&!saved(w))s.saved.push({de:w.de,uz:w.uz,example:''});}
 for(const [fresh,prev] of [['speak','sprechenDone'],['write','schreibenDone']])s.counts[fresh]=(s.counts[fresh]||0)+Math.max(0,Number(old[prev])||0);
 s.legacyTest=String(old.lastTestResult||'');s.legacyStreak={date:old.lastDate,count:Math.max(0,Number(old.streak)||0)};s.level=validLevel(old.level);s.theme=old.theme==='dark'?'dark':'light';s.legacyImported=true;save();try{localStorage.setItem('lernstudio.legacy-owner',String(tg?.initDataUnsafe?.user?.id||'guest'));}catch{}render();toast('Avvalgi profilingizdan natijalar olindi.');}
function activeStreak(){let n=streak(s.days),old=s.legacyStreak;if(!old?.date)return n;const end=s.days[today()]?0:-1;for(let x=end;x>=end-n;x--){if(dayKey(dayOffset(x))===old.date)return Math.max(n,end-x+old.count);}return n;}
function profileView(){const user=tg?.initDataUnsafe?.user,stats=s.counts,total=Object.values(s.days).reduce((a,b)=>a+b,0)+(s.legacyXp||0),previous=legacyData();
 return page('Profil',user?[user.first_name,user.last_name].filter(Boolean).map(esc).join(' '):'Shu qurilmadagi o‘quvchi profili','<div class="box"><div class="spread"><h2>Natijalarim</h2>'+chooseLevel()+'</div><div class="statgrid"><div><b>'+total+'</b><small>Jami XP</small></div><div><b>'+activeStreak()+'</b><small>Kunlik seriya</small></div><div><b>'+s.saved.length+'</b><small>Lug‘atdagi so‘z</small></div></div>'+row('review','repeat','Takrorlash',dueCards(reviewCards()).length+' ta gap bugun takrorlanadi','lilac')+'<p>Gapirish mashqlari · '+(stats.speak||0)+'<br>Yozma mashqlar · '+(stats.write||0)+'<br>Oxirgi daraja testi · '+(s.lastTest?s.lastTest.right+'/30 · '+scoreLevel(s.lastTest.right):esc(s.legacyTest||'Hali topshirilmagan'))+'</p><label class="formlabel" for="goal">Kunlik XP maqsadi</label><select id="goal" class="field">'+[25,50,75,100].map(v=>'<option '+(v===s.goal?'selected':'')+' value="'+v+'">'+v+' XP</option>').join('')+'</select></div>'+(previous?'<div class="box"><h2>Avvalgi profilingiz</h2><p>Bu qurilmada avvalgi studiyadan '+esc(previous.xp||0)+' XP topildi. Bu natijalar sizniki bo‘lsa, yangi profilingizga qo‘shing.</p><div class="space"></div>'+btn('migrate','Natijalarni ko‘chirish','layers')+'</div>':'')+'<section class="box"><div class="spread"><h2>Shaxsiy lug‘atim</h2>'+(s.saved.length?'<a href="#words/saved" class="textbtn">Takrorlash</a>':'')+'</div>'+(s.saved.length?s.saved.map((w,i)=>'<div class="spread savedrow"><div><b>'+esc(w.de)+'</b><p class="muted">'+esc(w.uz)+'</p></div><div class="line">'+ib('hear-'+i,'audio','Tinglash')+ib('remove-'+i,'close','So‘zni olib tashlash')+'</div></div>').join(''):'<p class="muted">So‘z yoki ibora yonidagi xatcho‘pni bossangiz, u shu yerda saqlanadi.</p>')+'</section><details><summary>Ilova haqida</summary><p class="note">Mashqlar mustaqil tayyorgarlik uchun. Berlin surati — <a href="https://unsplash.com/photos/THOwskUysZs" target="_blank" rel="noopener">Lukasz Czeladzinski / Unsplash</a>.</p></details>','home');}
const reviewCards = () => s.speechReview || [];
let revealReview = false;
function reviewId(text, german) { return JSON.stringify([norm(text), norm(german)]); }
function hasCurrentReview(t) {
  const r = t.result;
  return reviewCards().some(card => card.id === reviewId(r.recognized_speech, r.corrected_de));
}
function saveCurrentReview() {
  const r = getTalk().result;
  if (!r?.corrected_de || !r.recognized_speech || hasCurrentReview(getTalk())) return;
  const card = {
    id: reviewId(r.recognized_speech, r.corrected_de), original: r.recognized_speech,
    german: r.corrected_de, note: r.mistakes?.[0]?.explanation || '',
    step: 0, due: reviewDay(),
  };
  s.speechReview = [...reviewCards(), card].slice(-150);
  save();
  render();
  toast('Gap Takrorlash bo‘limiga saqlandi.');
}
function reviewView() {
  const cards = reviewCards();
  const due = dueCards(cards);
  const card = due[0];
  if (!card) return page('Takrorlash', 'Sprechen mashqida saqlangan gaplar', '<div class="box result"><span class="tileicon sage">' +
    icon('repeat', 24) + '</span><h2>' + (cards.length ? 'Bugungi mashq tugadi' : 'Takrorlash uchun gap saqlang') +
    '</h2><p>' + (cards.length ? 'Keyingi takrorlash: ' + esc(cards.map(item => item.due).sort()[0]) + '.'
      : 'AI tuzatgan yoki nemischaga aylantirgan gap yonida «Takrorlashga qo‘shish» tugmasi bor.') +
    '</p><a class="btn" href="#speak">Sprechen’ni ochish</a></div>', 'profile');
  return page('Takrorlash', due.length + ' ta gap bugun takrorlanadi', '<section class="box"><h2>Bu gapni nemischada qanday aytasiz?</h2>' +
    '<div class="reading">' + esc(card.original) + '</div>' +
    (revealReview ? germanExample('Nemischa variant', card.german, 'review-listen') + (card.note ? '<p>' + esc(card.note) + '</p>' : '') +
      '<div class="line speech-actions">' + btn('review-retry', 'Yana mashq qilaman', 'repeat', true) + btn('review-got', 'Esladim', 'check') + '</div>'
      : btn('review-reveal', 'Variantni ko‘rish', 'book')) + '</section>', 'profile');
}
function reviewAnswer(remembered) {
  const card = dueCards(reviewCards())[0];
  if (!card || !revealReview) return;
  s.speechReview = reviewCards().map(item => item.id === card.id ? gradeCard(item, remembered) : item);
  revealReview = false;
  if (remembered) award('review', 3);
  else save();
  render();
}
function videoView() {
  const lessons = videoLessons.filter(item => typeof item?.url === 'string' && /^https:\/\/[^\s]+$/i.test(item.url)
    && /\.(mp4|webm)(?:[?#]|$)/i.test(item.url));
  if (lessons.length === 0) return page('Video darsliklar', '',
    '<div class="box video-locked"><div class="video-cover"><span class="video-lock">' + icon('lock', 34) +
    '</span></div><div class="video-note"><span class="pill">' + icon('lock', 14) + ' Qulflangan</span>' +
    '<h2>Tez kunda ochiladi</h2><p>Video darslar tayyorlanmoqda. Bu bo‘limda nemis tili grammatikasi, gapirish va telc imtihoni uchun video tushuntirishlar joylanadi.</p>' +
    '<a class="btn soft" href="#practice">Mashqlarni ochish</a></div></div>', 'home');
  return page('Video darsliklar', '',
    lessons.map(item => '<section class="box"><div class="spread"><h2>' + esc(item.title) + '</h2><span class="pill">' +
      esc(item.level) + '</span></div><p>' + esc(item.summary) +
      '</p><video controls playsinline preload="none" src="' + esc(item.url) + '"></video></section>').join(''), 'home');
}

let nounQuery = '';
let nounResult = null;
let nounLoading = false;
let nounRequest = null;
function nounCard(entry, i) {
  const article = ['der', 'die', 'das'].includes(entry.article) ? entry.article : '';
  return '<section class="box noun-result"><div class="spread"><div class="line"><span class="noun-article ' + article + '">' + esc(article) +
    '</span><h2 lang="de">' + esc(entry.word) + '</h2></div>' + ib('noun-hear-' + i, 'audio', 'So‘zni tinglash') + '</div>' +
    '<p class="noun-meaning">' + esc(entry.uz) + '</p>' +
    (entry.plural ? '<p class="muted">Ko‘plik · <b lang="de">die ' + esc(entry.plural) + '</b></p>' : '') +
    '<div class="reading"><b lang="de">' + esc(entry.deExample) + '</b><p>' + esc(entry.uzExample) + '</p></div>' +
    btn('noun-save-' + i, saved(toSavedNoun(entry)) ? 'Lug‘atda saqlangan' : 'Lug‘atga saqlash', 'bookmark', true) + '</section>';
}
const toSavedNoun = entry => ({ de: entry.article + ' ' + entry.word, uz: entry.uz, example: entry.deExample });
function artikelView() {
  const sample = dailyNoun();
  const hasResult = nounResult?.entries.length;
  const examples = ['Buch', 'Bücher', 'Wohnung'];
  return page('Artikel', nounCount + ' ta ot tezkor lug‘atda. Artikl, tarjima va misol gap.',
    '<section class="box"><form id="noun-form"><label for="noun-query" class="formlabel">Nemischa ot</label><div class="noun-search">' +
    '<input class="field" id="noun-query" maxlength="65" value="' + esc(nounQuery) +
    '" placeholder="Masalan, buch" autocomplete="off" autocapitalize="off" spellcheck="false" required>' +
    '<button class="btn" type="submit">' + icon('search', 17) + ' Qidirish</button></div></form>' +
    '<div class="line noun-suggestions">' + examples.map(word => btn('noun-example-' + word, word, '', true)).join('') +
    btn('noun-daily', 'Kun so‘zi', 'calendar', true) + '</div></section>' +
    (nounLoading ? '<div class="box speech-status" role="status"><span><i class="spinner"></i> Kengaytirilgan lug‘atdan qidirilmoqda…</span>' +
      textBtn('noun-cancel', 'Bekor qilish', 'close') + '</div>' : '') +
    (hasResult ? '<div id="noun-results" aria-label="Artikel natijasi">' +
      (nounResult.source === 'ai' ? '<p class="note">Manba · AI lug‘ati</p>' : '') +
      nounResult.entries.map(nounCard).join('') + '</div>'
      : nounResult ? '<div class="box" role="status"><p>' + (nounResult.source === 'unavailable'
        ? 'Kengaytirilgan qidiruv hozir javob bermadi. Boshqa so‘zni sinang yoki qayta urinib ko‘ring.'
        : 'Ot topilmadi. So‘zni birlik shaklida yozib ko‘ring.') + '</p></div>'
      : '<div class="box noun-preview"><div class="spread"><div><span class="overline">Kun so‘zi</span><h2 lang="de">' +
        esc(sample.article + ' ' + sample.word) + '</h2><p>' + esc(sample.uz) + '</p></div>' +
        btn('noun-daily', 'Misolni ko‘rish', 'book', true) + '</div></div>'), 'home');
}
function cancelNoun() {
  nounRequest?.abort();
  nounRequest = null;
  nounLoading = false;
}
async function queryNoun(value) {
  cancelNoun();
  nounQuery = String(value).trim();
  const local = findNouns(nounQuery);
  if (local.length || !isNounQuery(nounQuery)) {
    nounResult = { entries: local, source: 'dictionary' };
    render();
    if (local.length) announce(local.map(entry => entry.article + ' ' + entry.word).join(', '));
    return;
  }
  const controller = new AbortController();
  nounRequest = controller;
  nounLoading = true;
  nounResult = null;
  render();
  const timer = setTimeout(() => controller.abort(), 7900);
  try {
    const response = await fetch(apiBase + '/api/artikel?word=' + encodeURIComponent(nounQuery), { signal: controller.signal });
    const data = await response.json();
    if (!response.ok || !Array.isArray(data.entries)) throw new Error();
    if (nounRequest === controller) nounResult = data;
  } catch {
    if (nounRequest === controller) nounResult = { entries: [], source: 'unavailable' };
  } finally {
    clearTimeout(timer);
    if (nounRequest === controller) { nounRequest = null; nounLoading = false; render(); }
  }
}
const views={home,practice,sprint:sprintView,translate:translator,profile:profileView,review:reviewView,artikel:artikelView,videos:videoView,words:wordsView,exam:examHome,write:writing,speak:speaking,grammar:quizView,placement:quizView,daily:quizView,examQuiz:quizView};
function render(){s.level=validLevel(s.level);header();$('#main').dataset.view=route;$('#main').innerHTML=(views[route]||home)();document.title=($('#main h1')?.textContent||'Studiya')+' · Deutsch mit Baxtiyor';}
function resetRoute(){listenEpoch++;clearInterval(sprintTicker);sprint=null;resetSpeaking();cancelNoun();revealReview=false;stopSound();quiz=null;words=null;writingFeedback='';transBusy=writeBusy=speakBusy=false;
 const from = route;
 const fragment=location.hash.slice(1);
 const query=new URLSearchParams(location.search);
 const entry=query.get('exam');
 const initial=!fragment||fragment.startsWith('tgWebApp');
 const shortcuts = { words: ['words'], practice: ['practice'], videos: ['videos'], speak: ['speak'], sprint: ['sprint'] };
 parts=initial&&Object.hasOwn(shortcuts,query.get('open'))?shortcuts[query.get('open')]:initial&&['B1','B2'].includes(entry)?['exam',entry]:fragment.split('/');route=Object.hasOwn(views,parts[0])?parts[0]:'home';
 if (route !== from) {
   const entryPages = ['home', 'practice', 'profile', 'translate'];
   sectionOrigin = entryPages.includes(from) && !entryPages.includes(route) ? from : '';
   if (from === 'exam' && route === 'speak') sectionOrigin = 'exam/' + levelHere();
 }
 if(route==='examQuiz'&&!['B1','B2'].includes(parts[1])){go('exam/B1');return;}
 if(route==='examQuiz'&&examRun?.level!==levelHere())examRun={level:levelHere(),score:0,written:false};
 if((route==='write'||route==='speak')&&parts[2]==='exam'&&examRun?.level!==levelHere()){go('exam/'+levelHere());return;}
 render();window.scrollTo(0,0);$('#main').focus({preventScroll:true});}
function goBack(){const b=$('.backbtn');go(b?.dataset.go||'home');}
function resetWordTab(tab, retry) {
  stopSound();
  initWords(tab, retry);
  render();
}
function act(a){
 if(a.startsWith('noun-example-')){queryNoun(a.slice('noun-example-'.length));return;}
 if(a.startsWith('noun-hear-')||a.startsWith('noun-save-')){
  const entry=nounResult?.entries[Number(a.slice(a.lastIndexOf('-')+1))];
  if(entry){if(a.startsWith('noun-hear-'))sayGerman(entry.article+' '+entry.word+'. '+entry.deExample);else toggleSave(toSavedNoun(entry));}
  return;
 }


 if(a.startsWith('hear-')){sayGerman(s.saved[Number(a.slice(5))]?.de);return;}if(a.startsWith('remove-')){toggleSave(s.saved[Number(a.slice(7))]);return;}
 switch(a){
 case 'sprint-start':sprint={index:0,checked:speakingParts.map(()=>[])};beginSprintPart();break;
 case 'sprint-review':reviewSprint();break;
 case 'sprint-next':nextSprintPart();break;
 case 'sprint-hear':{const part=speakingParts[sprint?.index];if(part)sayGerman(sprint.review?part.model:part.prompt);break;}
 case 'theme':s.theme=s.theme==='dark'?'light':'dark';save();render();break;
 case 'phrase-next':phraseIndex++;render();break;
 case 'phrase-audio':sayGerman(allPhrase().example);break;
 case 'saveword':toggleSave(route==='home'?allPhrase():route==='words'?words.list[words.index]:translation);break;
 case 'next':advance();break; case 'again':resetRoute();break;
 case 'apply-test':s.level=scoreLevel(quiz.answers.filter(Boolean).length);save();go('practice');break;
 case 'start-exam':examRun={level:levelHere(),score:0,written:false};go('examQuiz/'+levelHere());break;
 case 'exam-write':go('write/'+levelHere()+'/exam');break;case 'exam-speak':go('speak/'+levelHere()+'/exam');break;
 case 'listen-question':{const tx=quiz.rows[quiz.index].audio;say(tx,apiBase+'/api/tts?lang=de&text='+encodeURIComponent(tx));break;}
 case 'flip':
   words.flip = !words.flip;
   render();
   $('[data-act="flip"]')?.focus({preventScroll:true});
   break;
 case 'word-again':resetWordTab(words.tab);break;
 case 'word-test':resetWordTab('test');break;
 case 'word-retry':resetWordTab('test',words.missed);break;
 case 'word-next':wordAdvance();break;
 case 'word-audio':sayGerman(words.list[words.index].de);break;
 case 'write-review':checkWriting(false);break;case 'write-ai':checkWriting(true);break;
 case 'talk-listen':sayGerman(currentPrompt(getTalk()).de);break;
 case 'talk-hear-model':sayGerman(currentPrompt(getTalk()).model);break;
 case 'talk-hear-corrected':sayGerman(talk?.result?.corrected_de);break;
 case 'talk-hear-reply':sayGerman(talk?.result?.de_reply);break;
 case 'talk-hear-sample':sayGerman(talk?.result?.sample_answer);break;
 case 'talk-send':sendTalk();break;
 case 'talk-send-text':sendTalk(false);break;
 case 'record':record();break;
 case 'talk-cancel':cancelSpeech();break;
 case 'talk-next':nextSpeech();break;
 case 'talk-continue':$('#talktext')?.focus();break;
 case 'talk-remove-audio':if(!speakBusy){releaseDraftAudio();render();}break;
 case 'talk-new':if(talk?.examFlow)go('speak/'+levelHere()+'/training');else setTalkMode(talk?.mode||'chat');break;
 case 'talk-save-review':saveCurrentReview();break;
 case 'review-reveal':revealReview=true;render();break;
 case 'review-listen':sayGerman(dueCards(reviewCards())[0]?.german);break;
 case 'review-got':reviewAnswer(true);break;
 case 'review-retry':reviewAnswer(false);break;
 case 'noun-daily':{const word=dailyNoun();nounQuery=word.word;cancelNoun();nounResult={entries:[word],source:'dictionary'};render();break;}
 case 'noun-cancel':cancelNoun();render();break;
 case 'translate':translate();break;case 'trans-audio':sayGerman(translation?.de);break;
 case 'clear-trans':trRequest++;transBusy=false;translatorText='';translation=null;render();$('#trtext').focus();break;
 case 'migrate':migrate();break;
 }}
document.addEventListener('click',e=>{
 if(e.target.closest('.skip')){e.preventDefault();$('#main').focus();return;}
 const el=e.target.closest('button');if(!el||el.disabled)return;
 const d=el.dataset;if(d.go){go(d.go);return;}if(d.act){act(d.act);return;}
 if(d.option!==undefined){answerQuiz(Number(d.option));return;}
 if (d.wtab && words && d.wtab !== words.tab) { resetWordTab(d.wtab); return; }
 if (d.wordOption !== undefined && words?.tab === 'test' && words.response === null) {
   words.response = Number(d.wordOption);
   const item = words.list[words.index];
   if (words.choices[words.response] !== item.de) words.missed.push(item);
   render();
   return;
 }
 if(d.dir){if(direction===d.dir)return;trRequest++;transBusy=false;direction=d.dir;translation=null;render();return;}
 if (d.letter) {
   const field = $('#trtext');
   if (field.value.length - (field.selectionEnd - field.selectionStart) < field.maxLength) {
     field.setRangeText(d.letter,field.selectionStart,field.selectionEnd,'end');
     field.dispatchEvent(new Event('input',{bubbles:true}));
   }
   field.focus();
   return;
 }
 if(d.talkMode&&d.talkMode!==getTalk().mode)setTalkMode(d.talkMode);
});
document.addEventListener('submit',e=>{if(e.target.id==='noun-form'){e.preventDefault();queryNoun($('#noun-query').value);}});
document.addEventListener('input',e=>{
 if(e.target.id==='noun-query'){nounQuery=e.target.value;if(nounLoading){cancelNoun();$('.speech-status')?.remove();}}if(e.target.id==='trtext'){
   translatorText=e.target.value;
   if (translation) { translation = null; $('#tr-result')?.remove(); }
   if(transBusy){trRequest++;transBusy=false;const button=document.querySelector('[data-act="translate"]');if(button)button.textContent='Tarjima qilish';}}if(e.target.id==='talktext'&&talk){
   const hadDraft=!!talk.draft.trim();
   rememberSpeechDraft(talk,e.target.value);
   if(draftAudio && hadDraft!==!!talk.draft.trim()){
    const previous=document.querySelector('[data-act="talk-send-text"]');
    if(previous)previous.remove();
    else if(talk.draft.trim())document.querySelector('[data-act="talk-send"]')?.insertAdjacentHTML('afterend',btn('talk-send-text','Matnni yuborish','',true));
   }
 }if(e.target.id==='writing'){
   if (writingFeedback) { writingFeedback=''; $('#writing-feedback')?.remove(); }
   s.drafts[writeKey]=e.target.value;const val=e.target.value.trim();$('#wordcount').textContent=(val?val.split(/\s+/).length:0)+' ta so‘z';save();}});
document.addEventListener('change',e=>{
 if(e.target.matches('[data-sprint-point]')&&sprint?.review){
  const index=Number(e.target.dataset.sprintPoint), checked=sprint.checked[sprint.index];
  sprint.checked[sprint.index]=e.target.checked?[...new Set([...checked,index])]:checked.filter(point=>point!==index);
 }
 if(e.target.id==='speech-upload')selectSpeechUpload(e.target);
 if(e.target.id==='speech-language'&&talk)talk.language=e.target.value;
 if(e.target.id==='speech-topic'&&talk){setTalkMode('exam',Number(e.target.value));}if(e.target.id==='goal'){s.goal=Number(e.target.value);save();render();}if(e.target.id==='level'){s.level=validLevel(e.target.value);save();phraseIndex=0;render();}});
document.addEventListener('keydown',e=>{if(e.key==='Enter'&&(e.ctrlKey||e.metaKey)&&e.target.id==='talktext'){e.preventDefault();sendTalk(false);}});
document.addEventListener('toggle',e=>{if(e.target.id==='speech-hint'&&talk)talk.tip=e.target.open;},true);
window.addEventListener('hashchange',resetRoute);
window.addEventListener('pagehide',()=>{listenEpoch++;clearInterval(sprintTicker);resetSpeaking();stopSound();});
window.addEventListener('pageshow', e => { if (e.persisted) resetRoute(); });
function attachTelegram() {
  const app = window.Telegram?.WebApp;
  if (!app) return;
  const previousId = tg?.initDataUnsafe?.user?.id;
  tg = app;
  const id = app.initDataUnsafe?.user?.id;
  if (id !== previousId) {
    profile = stateFor(id);
    s = profile.data;
    resetRoute();
  }
  tg.ready();
  tg.expand();
  tg.BackButton?.onClick(goBack);
}
resetRoute();
if(window.Telegram?.WebApp)attachTelegram();else if(/tgWebApp/.test(location.hash+location.search)||window.TelegramWebviewProxy||window.external?.notify){
 const script=document.createElement('script');script.src='https://telegram.org/js/telegram-web-app.js';script.onload=attachTelegram;document.head.append(script);
}
