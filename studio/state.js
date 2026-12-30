export const dayKey=(d=new Date())=>[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
export const dayOffset=n=>{const d=new Date();d.setDate(d.getDate()+n);return d;};
export function streak(days){let i=days[dayKey()]?0:-1,count=0;while(days[dayKey(dayOffset(i))]){count++;i--;}return count;}
export function shuffle(items){const result=[...items];for(let i=result.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[result[i],result[j]]=[result[j],result[i]];}return result;}
export function norm(s){return String(s).trim().toLowerCase().normalize('NFC').replace(/[’‘ʼʻ`´]/g,"'").replace(/[.,!?;:]+$/g,'').trim().replace(/\s+/g,' ');}
export function scoreLevel(correct){return correct>=25?'B2':correct>=18?'B1':correct>=10?'A2':'A1';}
export function stateFor(id) {
  const key = 'lernstudio.v1.' + (id || 'guest');
  let data;
  try { data = JSON.parse(localStorage.getItem(key)); } catch { /* Storage can be disabled in a WebView. */ }
  const record = value => value && typeof value === 'object' && !Array.isArray(value);
  if (!record(data)) data = {};
  const entries = (value, valid) => Object.fromEntries(
    Object.entries(record(value) ? value : {}).filter(([, item]) => valid(item))
  );
  const list = value => Array.isArray(value) ? value : [];
  const text = value => typeof value === 'string';
  const count = value => Number.isSafeInteger(value) && value >= 0;
  if (!['A1','A2','B1','B2'].includes(data.level)) data.level = 'B1';
  if (![25,50,75,100].includes(data.goal)) data.goal = 50;
  if (data.theme !== 'light') data.theme = 'dark';
  data.days = entries(data.days, count);
  data.counts = entries(data.counts, count);
  data.drafts = entries(data.drafts, text);
  data.saved = list(data.saved).filter(w => text(w?.de) && w.de.trim() && text(w.uz) && w.uz.trim());
  data.speechReview = list(data.speechReview).filter(card =>
    text(card?.german) && text(card.original) && text(card.due) && count(card.step));
  if (!count(data.lastTest?.right)) data.lastTest = null;
  if (!count(data.legacyXp)) data.legacyXp = 0;
  if (!count(data.legacyStreak?.count)) delete data.legacyStreak;
  return {
    data,
    save() {
      try { localStorage.setItem(key, JSON.stringify(data)); return true; }
      catch { return false; }
    }
  };
}
