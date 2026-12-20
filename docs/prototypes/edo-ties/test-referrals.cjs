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
function step(s,k,id,roll=.4){
 const t=W.stage(s,k);assert(t);
 assert(M.speak(s,t.at),t.at);
 const action=id||t.options.find(o=>!o.miss).id;
 const r=W.step(s,k,action,t.at,roll);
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
const successors={monk:'merchant',merchant:'dojo',dojo:'monk'};
let tested=0;
for(const [job,k] of routes){
 const start=errand(job,'tie');M.next(start);found(start,k,'ventureCare');
 assert.equal(W.pupilOffer(start,k),null);
 M.next(start);
 for(const bond of ['shareRoof','standAlone']){
  const branch=clone(start);
  assert.equal(W.pupilOffer(branch,k).action,'pupilStart');
  step(branch,k,'pupilStart');const who=step(branch,k,bond).pupil;
  assert(W.companion(branch,who));M.next(branch);
  assert.equal(W.pupilOffer(branch,k),null);
  M.next(branch);assert.equal(W.pupilOffer(branch,k).action,'crossroads');
  for(const lot of [0,1,2]){
   const town=clone(branch);
   step(town,k,'crossroads',(lot+.5)/3);
   assert.equal(W.profile(town).runs[k].lot,lot);
   const raw=clone(M.pack(town));raw.ways.at(-1)[6]=3;assert.throws(()=>M.resume(raw));
   for(const move of ['teamUp','goAlone']){
    const s=M.resume(clone(M.pack(town)));M.next(s);step(s,k,move);
    const ui=W.stage(s,k);M.speak(s,ui.at);const before=clone(s);
    assert.equal(W.step(s,k,'tryTown',ui.at),false);assert.deepEqual(s,before);
    const r=step(s,k,'resolveTown'),team=move==='teamUp';
    assert.equal(r.earned,team?(bond==='shareRoof'?9:5):12);
    assert.equal(W.profile(s).ventures[k].incident,lot);
    assert.equal(W.stage(s,k),null);M.next(s);
    assert.equal(W.pupilOffer(s,k),null);
    if(team)assert.equal(W.ventureOffer(s,successors[k]).friend,who);
    else assert.equal(W.ventureOffer(s,successors[k]),null);
    step(s,k,'ventureWork');assert.equal(step(s,k,'partnerWork').earned,team?6:11);
    if(team){M.next(s);found(s,successors[k],'ventureEarn')}
    tested++;
   }
  }
 }
}
console.log('PASS 町の仲間と好敵手、三事件、日跨ぎ、誤答の再挑戦、紹介と独立、専用の日課 '+tested+' 通り');
