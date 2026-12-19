'use strict';
// A page remembers the exact prefixes of the three town logs visible at the choice.
// Fictional years never spend a day, settle an errand or change a customer's order.
function createEmaki(jobs,yatai,michi){
 const limits={jobs:'history',market:'market',michi:'michi'};
 function scene(s,r){
  if(!r)return s;
  return {day:r.day,history:s.history.slice(0,r.jobs),market:s.market.slice(0,r.market),michi:s.michi.slice(0,r.michi)};
 }
 // The earliest shared job or order is stable even when more work is done later.
 // A sale's steps count puts it on the correct side of an errand on the same day.
 function beginning(s,who=s.emaki?.[0]?.action){
  const index=s.history.findIndex(h=>!who||[jobs[h.id].from,jobs[h.id].to].includes(who));
  const sale=s.market.find(r=>r.kind==='sale'&&(!who||r.who===who));
  if(sale&&(index<0||sale.steps<=index))return {id:'dango',who:[sale.who],earned:sale.earned};
  if(index<0)return null;
  const h=s.history[index],j=jobs[h.id];
  return {id:h.id,who:[j.from,j.to],earned:h.earned,tie:h.how==='tie'};
 }
 function unused(s){
  const used=new Set([...s.volumes,s.emaki].map(p=>p[0]?.action));
  const ids=new Set(s.history.flatMap(h=>[jobs[h.id].from,jobs[h.id].to]));
  for(const r of s.market)if(r.kind==='sale')ids.add(r.who);
  return [...ids].filter(id=>!used.has(id));
 }
 const candidates=s=>s.emaki.length===4?unused(s):[];
 function newVolume(s,who){
  if(!candidates(s).includes(who))return false;
  const next={...s,volumes:[...s.volumes,s.emaki],emaki:[]};
  if(!step(next,who))return false;
  s.volumes=next.volumes;s.emaki=next.emaki;
  return true;
 }
 function workSince(s,r){
  if(s.history.length>r.jobs)return s.history[r.jobs].id;
  const sale=s.market.slice(r.market).find(t=>t.kind==='sale');
  if(sale)return 'dango';
  return s.michi[r.michi]?.key;
 }
 function choices(s){
  const [friend,summer,autumn,winter]=s.emaki;
  if(winter)return [];
  const first=beginning(s);
  if(!friend)return s.volumes.length?unused(s):first?.who||[];
  if(!summer)return first.tie?['stay','work','share']:['stay','work'];
  if(!autumn)return !workSince(s,summer)?[]:summer.action==='work'?['teach','home','mend']:['teach','home'];
  const out=['table'];
  if(autumn.action==='teach'||summer.action==='share'||yatai.owned(s)||michi.done(s,'cloth'))out.push('shop');
  if(summer.action==='work'||michi.done(s,'survey'))out.push('map');
  if(summer.action!=='work'||michi.done(s,'press'))out.push('print');
  return out;
 }
 function step(s,action){
  if(!choices(s).includes(action))return false;
  s.emaki.push({day:s.day,action,jobs:s.history.length,market:s.market.length,michi:s.michi.length});
  return true;
 }
 function bind(s,records,volumes){
  if(!Array.isArray(records)||records.length>4)throw Error('絵巻の長さ');
  const pages=[];
  for(const r of records){
   const prev=pages.at(-1)||volumes.at(-1)?.at(-1);
   if(!r||!Number.isInteger(r.day)||r.day<(prev?.day??1)||r.day>s.day)throw Error('絵巻の日付');
   for(const [key,log] of Object.entries(limits)){
    const n=r[key],rows=s[log];
    if(!Number.isInteger(n)||n<(prev?.[key]??0)||n>rows.length||
       rows[n-1]?.day>r.day||rows[n]?.day<r.day)throw Error('絵巻の綴じ目');
   }
   // Intraday progress must be possible in the town, including sales before an errand.
   if(s.market[r.market-1]?.steps>r.jobs||s.market[r.market]?.steps<r.jobs)throw Error('絵巻の商い');
   const at=scene(s,r);
   for(const m of at.michi)if(!michi.unlocked(at,m.key))throw Error('絵巻の仕事');
   if(!step({...at,emaki:pages,volumes},r.action))throw Error('絵巻の選択');
  }
  return pages;
 }
 function replay(s,records=[],older=[]){
  if(!Array.isArray(older)||older.length>8||older.length&&!records?.length)throw Error('絵巻の冊数');
  const volumes=[];
  for(const book of older){
   if(book?.length!==4)throw Error('絵巻の欠落');
   volumes.push(bind(s,book,volumes));
  }
  s.emaki=bind(s,records,volumes);
  s.volumes=volumes;
 }
 return {scene,beginning,workSince,choices,step,candidates,newVolume,replay};
}
if(typeof module!=='undefined')module.exports=createEmaki;
