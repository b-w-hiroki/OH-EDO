'use strict';
// One short, untimed order each day. Serving a skewer never uses up an errand.
function createYatai(people,jobs,michi){
 const place={name:'団子屋台',where:'表通り',x:489,y:273};
 const tastes={
  child:[0,0,1],osumi:[0,1,2],kuma:[2,1,2],kinu:[1,0,1],news:[0,2,0],
  otaki:[1,1,2],shin:[2,2,0],sue:[2,0,1],boat:[1,2,0]
 };
 const price=history=>10*Math.max(0,2-history.filter(h=>h.how==='tie').length);
 const cost=s=>price(s.history);
 const owned=s=>s.market.some(r=>r.kind==='open');
 const total=s=>s.market.filter(r=>r.kind==='sale'&&r.earned>2).length;
 function level(s){
  if(!owned(s))return 0;
  const n=total(s);
  return n>=4?3:n>=2?2:1;
 }
 const sale=s=>s.market.slice(-2).find(r=>r.day===s.day&&r.kind==='sale');
 const connected=(history,id)=>history.some(h=>h.how==='tie'&&[jobs[h.id].from,jobs[h.id].to].includes(id));
 const invited=s=>s.guest?.returning&&s.guest.heard?s.guest.id:'';
 // Cloth buyers become regulars the following day. This never changes how a stall was financed.
 const clients=s=>michi.done(s,'cloth')?michi.log(s,'cloth').slice(1):[];
 function customerSince(s){
  const people=clients(s);
  const date=people.length?s.michi.filter(r=>r.key==='cloth').at(-1).day:Infinity;
  return (who,day)=>day>date&&people.includes(who);
 }
 function restoreTips(s){
  const regular=customerSince(s);
  for(const r of s.market){
   if(r.kind==='sale'&&r.earned>2&&regular(r.who,r.day)){
    r.earned++;r.patron=true;s.coin++;
   }
  }
 }
 const canPick=s=>owned(s)&&!invited(s)&&!sale(s)&&michi.done(s,'cloth');
 function order(s,choice=''){
  if(sale(s))return null;
  // The newest introduction arrives first. Then rotate through familiar faces.
  const last=s.history.at(-1),prior=s.market.findLast(r=>r.kind==='sale');
  const known=s.met.length?s.met:['osumi'];
  const next=prior?(known.indexOf(prior.who)+1)%known.length:0;
  const fresh=last&&(!prior||prior.steps<s.history.length);
  if(choice&&(!canPick(s)||!s.met.includes(choice)||!Object.hasOwn(tastes,choice)))return null;
  const who=choice||invited(s)||(fresh?jobs[last.id].to:known[next]);
  const colors=tastes[who].slice();
  const repeat=s.market.filter(r=>r.kind==='sale'&&r.who===who).length;
  if(repeat%2)colors.reverse();
  return {who,colors,patron:owned(s)&&customerSince(s)(who,s.day),bonus:!!invited(s)||connected(s.history,who),repeat};
 }
 function open(s){
  const spent=cost(s);
  if(owned(s)||spent>s.coin)return false;
  s.coin-=spent;
  s.market.push({kind:'open',day:s.day,steps:s.history.length,spent});
  return true;
 }
 function sell(s,who,called){
  const bonus=called||connected(s.history,who);
  const earned=owned(s)?(bonus?7:5):2;
  const ticket={kind:'sale',day:s.day,steps:s.history.length,who,called,earned};
  if(!s.met.includes(who))s.met.push(who);
  s.coin+=earned;
  s.market.push(ticket);
  return ticket;
 }
 function serve(s,colors,choice=''){
  const o=order(s,choice);
  if(!o||!Array.isArray(colors)||colors.length!==3||!o.colors.every((c,i)=>c===colors[i]))return false;
  const ticket=sell(s,o.who,!!invited(s));
  if(o.patron){ticket.earned++;ticket.patron=true;s.coin++}
  return ticket;
 }
 // Replay by day and errand count. A later job cannot finance an earlier shop.
 function replay(s,records=[]){
  if(!Array.isArray(records)||records.length>s.day+1)throw Error('屋台の記録');
  const cursor={market:[],met:s.met.slice(),history:[],coin:10,day:1};
  // Only funds received before this sale/opening can pay the bill.
  const pay=s.ways||[];
  let index=0;
  function credit(){
   while(pay[index]?.market===cursor.market.length)cursor.coin+=pay[index++].earned;
  }
  for(const r of records){
   credit();
   if(!Number.isInteger(r.day)||r.day<cursor.day||r.day>s.day||
      !Number.isInteger(r.steps)||r.steps<cursor.history.length||r.steps>s.history.length||
      s.history[r.steps-1]?.day>r.day||s.history[r.steps]?.day<r.day)throw Error('屋台の日付');
   cursor.day=r.day;
   while(cursor.history.length<r.steps){
    const h=s.history[cursor.history.length];
    cursor.history.push(h);cursor.coin+=h.earned;
   }
   if(r.kind==='open'){
    if(!open(cursor))throw Error('屋台の代金');
   }else if(r.kind==='sale'){
    if(!Object.hasOwn(people,r.who)||!s.met.includes(r.who)||sale(cursor)||
       typeof r.called!=='boolean'||(r.called&&!['shin','news'].includes(r.who)))throw Error('屋台のお客');
    sell(cursor,r.who,r.called);
   }else throw Error('屋台の記録');
  }
  credit();
  if(index!==pay.length)throw Error('商いの前後');
  s.market=cursor.market;
  s.coin=cursor.coin+s.history.slice(cursor.history.length).reduce((n,h)=>n+h.earned,0);
 }
 return {place,cost,owned,clients,restoreTips,canPick,total,level,sale,order,open,serve,replay};
}
if(typeof module!=='undefined')module.exports=createYatai;
