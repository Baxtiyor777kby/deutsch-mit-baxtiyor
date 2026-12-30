export const dayKey=(d=new Date())=>[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
export const dayOffset=n=>{const d=new Date();d.setDate(d.getDate()+n);return d;};
export function streak(days){let i=days[dayKey()]?0:-1,count=0;while(days[dayKey(dayOffset(i))]){count++;i--;}return count;}
export function shuffle(items){const result=[...items];for(let i=result.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[result[i],result[j]]=[result[j],result[i]];}return result;}
export function norm(s){return String(s).trim().toLowerCase().normalize('NFC').replace(/[’‘ʼʻ`´]/g,"'").replace(/[.,!?;:]+$/g,'').trim().replace(/\s+/g,' ');}
export function scoreLevel(correct){return correct>=25?'B2':correct>=18?'B1':correct>=10?'A2':'A1';}
export function stateFor(id){let key='lernstudio.v1.'+(id||'guest'),s={};try{s=JSON.parse(localStorage.getItem(key)||'{}')||{};}catch{}const data={level:'B1',goal:50,days:{},saved:[],counts:{},lastTest:null,theme:'light',drafts:{},...s};
return {data,save(){try{localStorage.setItem(key,JSON.stringify(data));return true;}catch{return false;}}};}
