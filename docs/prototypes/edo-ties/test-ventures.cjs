'use strict';
const assert=require('node:assert/strict');
const M=require('./meet.js'),W=M.ways,Y=M.yatai;
const copy=s=>JSON.parse(JSON.stringify(s));
const profile=s=>W.profile(s);
function restore(s){
 const old=copy(s),packed=copy(M.pack(s));
 const full=M.resume(old),short=M.resume(packed);
 assert.deepEqual(full,s);
 assert.deepEqual(short,s);
 assert.deepEqual(profile(short),profile(s));
 assert.deepEqual(M.pack(short),packed);
 return short;
}
function visit(s,k,id,roll=.9){
 const t=W.stage(s,k);
 assert(t,k);
 assert(M.speak(s,t.at),t.at);
 const o=id?t.options.find(o=>o.id===id):t.options.find(o=>!o.miss);
 assert(o&&!o.miss,id);
 const before=copy(s);
 assert.equal(W.step(s,k,o.id,t.at==='child'?'sue':'child',roll),false);
 assert.deepEqual(s,before);
 const r=W.step(s,k,o.id,t.at,roll);
 assert(r,id);
 assert.deepEqual(r,s.ways.at(-1));
 assert.equal(s.coin,before.coin+r.earned);
 restore(s);
 return r;
}
function finish(s,k,first){
 for(let i=0;i<6;i++){
  const r=visit(s,k,i===0?first:undefined);
  if(r.role)return r;
 }
 assert.fail(k);
}
function next(s){assert(M.next(s));restore(s)}
const ks=['merchant','dojo','monk'];
const expected={
 merchant:{host:'otaki',partner:'boat',earn:'河岸問屋',care:'共同問屋',other:'courier',fund:[10,5],work:[10,7,5,2]},
 dojo:{host:'kuma',partner:'boat',earn:'門弟護衛組',care:'町の見回り組',other:'ronin',fund:[9,4],work:[9,6,4,1]},
 monk:{host:'kinu',partner:'sue',earn:'寺子屋',care:'施米所',other:'clerk',fund:[6,3],work:[7,5,2,0]}
};
const empty=M.initial();
for(const k of [...ks,'__proto__','evil','foo']){
 assert.equal(W.ventureOffer(empty,k),null);
}
assert.deepEqual(W.ventureSites(empty),[]);
// A raid alone cannot found a protective guild.
const robber=M.initial();
finish(robber,'ronin','raid');
finish(robber,'dojo');
next(robber);
assert.equal(W.ventureOffer(robber,'dojo'),null);
finish(robber,'ronin','guard');next(robber);
assert.equal(W.ventureOffer(robber,'dojo')?.mode,'start');
// A single normal role or achievements completed on today's street do not
// qualify yet. The opportunity becomes visible next morning.
const town=M.initial();
for(const k of ks){
 finish(town,k);assert.equal(W.ventureOffer(town,k),null);
}
next(town);
for(const k of ks)assert.equal(W.ventureOffer(town,k),null);
finish(town,'courier');finish(town,'ronin','guard');finish(town,'clerk');
for(const k of ks)assert.equal(W.ventureOffer(town,k),null,'qualification happened today');
next(town);
for(const k of ks){
 const v=expected[k],t=W.stage(town,k);
 assert.equal(t.at,v.host);
 assert.equal(t.options.at(-1).id,'ventureStart');
 assert.equal(W.ventureOffer(town,k)?.mode,'start');
}
assert.deepEqual(W.ventureSites(town),[]);
// Every combination can be founded on one day, and the three routes travel
// through the real town's known people. Each choice remains on the sign.
for(let mask=0;mask<8;mask++){
 const s=restore(town);
 for(const [i,k] of ks.entries()){
  const v=expected[k],care=!!(mask&(1<<i)),mode=care?'care':'earn',action=care?'ventureCare':'ventureEarn';
  const r1=visit(s,k,'ventureStart');
  assert.equal(r1.earned,0);assert.equal(W.stage(s,k).at,v.partner);
  assert.equal(W.ventureOffer(s,k)?.mode,'continue');
  const r2=visit(s,k,action);
  assert.equal(r2.earned,0);
  assert.equal(profile(s).ventures[k],undefined);
  const pre=copy(s),r3=visit(s,k,'ventureFound');
  assert.equal(r3.earned,v.fund[Number(care)]);
  const got=profile(s).ventures[k];
  assert.deepEqual(got,{name:v[mode],mode,host:v.host,partner:v.partner,day:s.day,visits:0});
  assert.equal(W.ventureOffer(s,k),null);assert.equal(W.stage(s,k),null);
  assert.equal(W.ventureTalk(s,v.host).length>0,true);
  assert.equal(W.ventureSites(s).length,i+1);
  assert.equal(W.ventureSites(s).find(x=>x.key===k).name,v[mode]);
  // A venture's wages participate in the existing shop's balance replay.
  if(!Y.owned(s)&&Y.cost(s)<=s.coin){assert(Y.open(s));restore(s)}
  if(!Y.sale(s)){assert(Y.serve(s,Y.order(s).colors));restore(s)}
  // Mutating returned records and profiles cannot change the saved index.
  r3.venture.name='不正';
  got.name='不正';
  assert.equal(profile(s).ventures[k].name,v[mode]);
  const forged=copy(s),record=forged.ways.at(-1);
  record.venture.name='偽の看板';record.earned=999999;forged.coin=999999;
  assert.deepEqual(M.resume(forged),s);
  const wrong=copy(M.pack(pre));
  wrong.ways.push([s.day,k,'ventureTrade',r3.at,s.history.length,s.market.length]);
  assert.throws(()=>M.resume(wrong));
 }
 next(s);
 for(const [i,k] of ks.entries()){
  assert.equal(W.ventureOffer(s,k)?.mode,'work');
  const v=expected[k],mode=Number(!!(mask&(1<<i))),aid=!!((mask+i)&1);
  const old=profile(s).ventures[k],r1=visit(s,k,'ventureWork');
  assert.equal(r1.earned,0);assert.equal(W.ventureOffer(s,k)?.mode,'continue');
  const r2=visit(s,k,aid?'ventureAid':'ventureTrade');
  assert.equal(r2.earned,v.work[mode+(aid?2:0)]);
  assert.equal(r2.ventureWork,true);assert(!r2.venture);
  assert.deepEqual(profile(s).ventures[k],{...old,visits:1});assert.equal(W.ventureOffer(s,k),null);
  if(aid){assert(r2.proof);assert.equal(r2.heat,-1)}
 }
 // Roles from the old game are still available and do not destroy a sign.
 next(s);
 for(const [i,k] of ks.entries()){
  assert.equal(W.ventureOffer(s,k)?.mode,'work');
  const was=profile(s).ventures[k];
  const r=finish(s,k);assert(!r.venture&&!r.ventureWork);
  assert.deepEqual(profile(s).ventures[k],was);
 }
}
// An existing partnership in progress is not invalidated by a bribe or the
// passing day, even if an unopened venture is temporarily blocked by heat.
const trouble=restore(town);
visit(trouble,'monk','ventureStart');visit(trouble,'monk','ventureCare');
visit(trouble,'evil','box');visit(trouble,'evil','double',0);
assert.equal(profile(trouble).heat,3);
assert.equal(W.ventureOffer(trouble,'merchant'),null);
assert.equal(W.ventureOffer(trouble,'monk')?.mode,'continue');
next(trouble);
const r=visit(trouble,'monk','ventureFound');assert.equal(r.venture.mode,'care');
next(trouble);
visit(trouble,'monk','ventureWork');
visit(trouble,'monk','ventureAid');
assert.equal(profile(trouble).heat,2);
finish(trouble,'clerk');
assert.equal(profile(trouble).heat,1);
assert.equal(W.ventureOffer(trouble,'merchant')?.mode,'start');
// Packed saves cannot fabricate a venture choice or fund before its actual day.
const data=copy(M.pack(town)),newrow=[town.day,'merchant','ventureFound','otaki',town.history.length,town.market.length];
data.ways.push(newrow);assert.throws(()=>M.resume(data));
const rdata=copy(M.pack(empty));rdata.met=['otaki'];rdata.ways=[[1,'merchant','ventureStart','otaki',0,0]];
assert.throws(()=>M.resume(rdata));
console.log('PASS 共同事業3種×2方針、8通りの同日設立、看板の保持、翌朝の専用仕事、疑いによる保留と途中完遂、旧ルート、保存復元、偽造拒否');
