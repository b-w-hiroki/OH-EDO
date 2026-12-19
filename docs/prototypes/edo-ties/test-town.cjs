'use strict';
// 設計0.3の一朝。条件と選択の組数と、返ってくる結果の種類を区別する。
const assert=require('node:assert/strict');
const {fields,start,morning,decide}=require('./town.js');
const sizes={place:3,sky:3,craft:2,conduct:3,office:2,pact:2};
const hosts=[['おかみさん','landlord'],['源太','child'],['お滝','otaki']];
// 行は長屋・井戸端・河岸、列は晴れ・雨・強風。連携前に一籠を使う仕事だけ行き先を持つ。
const loads=[['home','home','home'],['none','none','none'],['store','store','none']];
const workClues=[[/竿/,/軒/,/裏口/],[/最後尾/,/受け取り役/,/縄/],[/茶屋/,/店/,/蔵/]];
const destinations={home:/あなたが長屋/,store:/店へ.*次の便/,none:/まだ決まっていない/};
const ids=['work','roam','craft','trust','repair','office'];
const counts=Object.fromEntries(ids.map(id=>[id,0]));
const unique=new Set();
let cases=0;
function text(...items){
 for(const item of items){
  assert(typeof item==='string'&&item.trim().length>0);
  assert.doesNotMatch(item,/undefined|NaN|\[object Object\]/);
 }
}
function check(s){
 const {place,sky,craft,conduct,office,pact}=s;
 const scene=morning(s),{town,words,choices}=scene;
 assert.deepEqual(scene,morning({...s}));
 assert.deepEqual([town.who,town.face],hosts[place]);
 text(words);
 const byId=Object.fromEntries(choices.map(a=>[a.id,a]));
 const active=['work','roam'];
 if(craft)active.push('craft');
 if(conduct===1)active.push('trust');
 if(conduct===2)active.push('repair');
 if(office)active.push('office');
 // 比較は配列で行い、同一の行動が重複して出た場合も検出する。
 assert.deepEqual(choices.map(a=>a.id).sort(),active.sort());
 for(const id of ids)if(!byId[id])assert.throws(()=>decide(s,id),/選べない/);
 // 一つの条件だけを外し、ほかの仕事の条件や報酬を巻き込んでいないか調べる。
 for(const [axis,id] of [['craft','craft'],['conduct',conduct===1?'trust':'repair'],['office','office']]){
  if(s[axis])assert.deepEqual(morning({...s,[axis]:0}).choices,choices.filter(a=>a.id!==id));
 }
 const target=loads[place][sky];
 if(!pact)assert.match(byId.work.label,workClues[place][sky]);
 else{
  const before=morning({...s,pact:0}).choices;
  assert.deepEqual(before.filter(a=>a.id!=='work'),choices.filter(a=>a.id!=='work'));
  const original=before.find(a=>a.id==='work');
  if(target==='none')assert.deepEqual(byId.work,original);
  else{
   assert.notEqual(byId.work.label,original.label);
   assert.notEqual(byId.work.next,original.next);
   assert.doesNotMatch(byId.work.label+byId.work.price,/一籠|次の便/);
  }
 }
 if(craft)assert.equal(byId.craft.label,town.skill);
 if(office)assert.deepEqual([byId.office.label,byId.office.price],[town.duty,town.cost]);
 if(conduct===1)assert.match(byId.trust.label,/お澄.*注文帳/);
 if(conduct===2)assert.match(byId.repair.label,/お澄.*返す/);
 const fees={work:place===2?6:4,roam:0,craft:5,trust:0,repair:0,office:0};
 for(const a of choices){
  const {id}=a,result=decide(s,id);
  assert.deepEqual(result,decide({...s},id));
  text(a.label,a.price,a.next,result.basket);
  assert.equal(result.next,a.next);
  assert.equal(a.fee,fees[id]);
  assert.equal(result.fee,fees[id]);
  assert.equal(result.debt,conduct===2&&id!=='repair');
  const load=!pact&&id==='work'?target:'none';
  assert.equal(a.load,load);
  assert.match(result.basket,pact?/お澄とお滝が長屋に届けた/:destinations[load]);
  counts[id]++;
  unique.add(JSON.stringify([result.fee,result.basket,result.next,result.debt]));
 }
 cases++;
}
assert.deepEqual(Object.keys(fields).sort(),Object.keys(sizes).sort());
let states=[{}];
for(const [key,n] of Object.entries(sizes)){
 assert.equal(fields[key].length-1,n);
 states=states.flatMap(s=>Array.from({length:n},(_,i)=>({...s,[key]:i})));
 for(const value of [-1,n,0.5,'0',undefined])assert.throws(()=>morning({...start,[key]:value}),/設定外/);
}
for(const s of states)check(Object.freeze(s));
assert.equal(cases,216);
assert.deepEqual(counts,{work:216,roam:216,craft:108,trust:72,repair:72,office:108});
const decisions=Object.values(counts).reduce((a,b)=>a+b,0);
console.log('PASS 町と天気',cases,'条件、選択延べ',decisions,'件。手間賃・籠・翌朝・借りの組み合わせは',unique.size,'種類。');
