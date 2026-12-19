'use strict';
const assert=require('node:assert/strict'),M=require('./meet.js'),W=M.ways;
const clone=s=>JSON.parse(JSON.stringify(s));
function check(s){
 for(const raw of [s,M.pack(s)]){
  const restored=M.resume(clone(raw));
  assert.deepEqual(restored,s);
  assert.deepEqual(W.profile(restored),W.profile(s));
 }
}
function step(s,k,id){
 const t=W.stage(s,k);assert(t);
 assert(M.speak(s,t.at),t.at);
 const action=id||t.options.find(o=>!o.miss).id;
 const r=W.step(s,k,action,t.at,.4);
 assert(r,action);check(s);return r;
}
function errand(job,how){
 const s=M.initial(),j=M.jobs[job];
 if(job!=='water')assert.equal(M.encounter(s,M.encounters.south,job==='proof'?.9:.1),j.from);
 assert(M.speak(s,j.from));assert(M.accept(s,job));
 if(j.via)assert(M.take(s,j.via));
 assert(M.speak(s,j.to));const h=M.settle(s,j.to,how);assert(h);
 assert(W.tomorrow(s,h));check(s);return s;
}
function found(s,k,mode){
 step(s,k,'patron');step(s,k,'meetPartner');step(s,k,mode);
 return step(s,k,'ventureFound');
}
const routes=[['letter','merchant','monk'],['water','monk','dojo'],['proof','dojo','merchant']];
for(const [job,k,other] of routes){
 const paid=errand(job,'pay');M.next(paid);
 assert.equal(W.ventureOffer(paid,k),null);
 for(let i=0;i<5;i++)if(step(paid,k).role)break;
 M.next(paid);assert.equal(W.ventureOffer(paid,k).action,'patron');
 const s=errand(job,'tie');assert.equal(W.ventureOffer(s,k),null);
 M.next(s);assert.equal(W.ventureOffer(s,k).friend,job==='water'?'osumi':M.jobs[job].from);
 for(const mode of ['ventureEarn','ventureCare']){
  const town=clone(s);const r=found(town,k,mode);
  assert.equal(r.venture.friend,job==='water'?'osumi':M.jobs[job].from);
  const forged=clone(M.pack(town));forged.history=[];for(const row of forged.ways)row[4]=0;
  assert.throws(()=>M.resume(forged));
  M.next(town);assert.equal(W.ventureOffer(town,k).mode,'work');
  step(town,k,'ventureWork');const base=step(town,k,'ventureAid').earned;
  M.next(town);assert.equal(W.ventureOffer(town,k).mode,'return');
  for(const id of ['takeContract','passAlong']){
   const branch=clone(town);step(branch,k,'returnFavor');M.next(branch);check(branch);
   const earned=step(branch,k,id).earned;
   assert.equal(earned,id==='passAlong'?3:14);assert.equal(W.ventureOffer(branch,other),null);
   M.next(branch);assert.equal(W.ventureOffer(branch,k).mode,'work');
   step(branch,k,'ventureWork');assert.equal(step(branch,k,'ventureAid').earned,base+(id==='passAlong'?2:0));
   if(id==='passAlong'){
    assert.equal(W.ventureOffer(branch,other).friend,r.venture.host);
    found(branch,other,'ventureCare');
    M.next(branch);M.next(branch);step(branch,other,'returnFavor');step(branch,other,'takeContract');
   }else{
    assert.equal(W.ventureOffer(branch,other),null);
    const before=clone(town);step(before,k,'ventureWork');const usual=step(before,k,'ventureTrade').earned;
    M.next(branch);step(branch,k,'ventureWork');assert.equal(step(branch,k,'ventureTrade').earned,usual+2);
   }
  }
 }
}
console.log('PASS 辻の二人と源太、手間賃と紹介、三事業×二方針×二つの再会、次の紹介と手当、日跨ぎ・復元・不正履歴');
