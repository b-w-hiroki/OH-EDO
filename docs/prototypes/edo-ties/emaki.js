'use strict';
// A page remembers the exact prefixes of the town logs visible at the choice.
// Fictional years never spend a day, settle an errand or change a customer's order.
function createEmaki(jobs,yatai,michi){
 const limits={jobs:'history',market:'market',michi:'michi',ways:'ways'};
 const legacies={merchant:'shop',dojo:'shop',monk:'table',ronin:'map',courier:'map',clerk:'print',evil:'print',hero:'print'};
 const legacy=(s,end)=>s.ways?.findLast(r=>r.role&&legacies[r.key]===end);
 function scene(s,r){
  if(!r)return s;
  return {day:r.day,history:s.history.slice(0,r.jobs),market:s.market.slice(0,r.market),michi:s.michi.slice(0,r.michi),
   ways:(s.ways||[]).slice(0,r.ways??0)};
 }
 // The earliest shared job or order is stable even when more work is done later.
 // A sale's steps count puts it on the correct side of an errand on the same day.
 function beginning(s,who=s.emaki?.[0]?.action){
  const index=s.history.findIndex(h=>!who||[jobs[h.id].from,jobs[h.id].to].includes(who));
  const order=s.market.findIndex(r=>r.kind==='sale'&&(!who||r.who===who));
  const sale=s.market[order];
  // Counters include only the errand settlements and market entries already made at promotion.
  const way=s.ways?.find(r=>r.role&&(!who||r.at===who));
  if(way&&(index<0||way.jobs<=index)&&(order<0||way.market<=order)){
   return {id:way.key,who:[way.at],earned:way.earned,role:way.role};
  }
  if(sale&&(index<0||sale.steps<=index))return {id:'dango',who:[sale.who],earned:sale.earned};
  if(index<0)return null;
  const h=s.history[index],j=jobs[h.id];
  return {id:h.id,who:[j.from,j.to],earned:h.earned,tie:h.how==='tie'};
 }
 function unused(s){
  const used=new Set([...s.volumes,s.emaki].map(p=>p[0]?.action));
  const ids=new Set(s.history.flatMap(h=>[jobs[h.id].from,jobs[h.id].to]));
  for(const r of s.market)if(r.kind==='sale')ids.add(r.who);
  for(const r of s.ways||[])if(r.role)ids.add(r.at);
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
  return s.michi[r.michi]?.key||s.ways?.slice(r.ways??0).find(w=>w.role)?.key;
 }
 function choices(s){
  const [friend,summer,autumn,winter]=s.emaki;
  if(winter)return [];
  const first=beginning(s);
  if(!friend)return s.volumes.length?unused(s):first?.who||[];
  if(!summer)return first.tie?['stay','work','share']:['stay','work'];
  if(!autumn)return !workSince(s,summer)?[]:summer.action==='work'?['teach','home','mend']:['teach','home'];
  const out=['table'];
  if(autumn.action==='teach'||summer.action==='share'||yatai.owned(s)||michi.done(s,'cloth')||legacy(s,'shop'))out.push('shop');
  if(summer.action==='work'||michi.done(s,'survey')||legacy(s,'map'))out.push('map');
  if(summer.action!=='work'||michi.done(s,'press')||legacy(s,'print'))out.push('print');
  return out;
 }
 function step(s,action){
  if(!choices(s).includes(action))return false;
  const page={day:s.day,action,jobs:s.history.length,market:s.market.length,michi:s.michi.length};
  if(s.ways?.length)page.ways=s.ways.length;
  s.emaki.push(page);
  return true;
 }
 function bind(s,records,volumes){
  if(!Array.isArray(records)||records.length>4)throw Error('絵巻の長さ');
  const pages=[];
  for(const r of records){
   const prev=pages.at(-1)||volumes.at(-1)?.at(-1);
   if(!r||!Number.isInteger(r.day)||r.day<(prev?.day??1)||r.day>s.day)throw Error('絵巻の日付');
   for(const [key,log] of Object.entries(limits)){
    const n=key==='ways'&&r.ways===undefined?0:r[key],rows=s[log]||[];
    if(!Number.isInteger(n)||n<(prev?.[key]??0)||n>rows.length||
       rows[n-1]?.day>r.day||rows[n]?.day<r.day)throw Error('絵巻の綴じ目');
   }
   // Intraday progress must be possible in the town, including sales before an errand.
   if(s.market[r.market-1]?.steps>r.jobs||s.market[r.market]?.steps<r.jobs)throw Error('絵巻の商い');
   // Old pages predate every way, including a first promotion later on that same day.
   const n=r.ways??0,last=s.ways?.[n-1],next=s.ways?.[n];
   if(last?.jobs>r.jobs||last?.market>r.market||next?.jobs<r.jobs||next?.market<r.market)throw Error('絵巻の役目');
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
 return {scene,beginning,workSince,choices,step,candidates,newVolume,replay,legacy};
}
if(typeof module!=='undefined')module.exports=createEmaki;
