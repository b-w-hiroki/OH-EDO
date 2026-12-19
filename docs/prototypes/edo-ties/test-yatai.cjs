'use strict';
const assert=require('node:assert/strict');
const M=require('./meet.js'), Y=M.yatai;
const copy=s=>JSON.parse(JSON.stringify(s));

function roundTrip(s){
 const raw=copy(s);
 raw.coin=99999;
 for(const r of raw.market){
  if(r.kind==='open')r.spent=0;
  if(r.kind==='sale')r.earned=999;
 }
 const restored=M.resume(raw);
 assert.deepEqual(restored,s,'復帰時の所持金は仕事と屋台の記録から再計算する');
 return restored;
}
function errand(s,id,how){
 const {from,to}=M.jobs[id];
 M.speak(s,from);assert(M.accept(s,id));
 M.speak(s,to);assert(M.settle(s,to,how));
}
function open(s,cost){
 assert.equal(Y.cost(s),cost);
 const before=s.coin;
 assert(Y.open(s));assert.equal(s.coin,before-cost);
 assert.equal(Y.level(s),1);
 const opened=copy(s);
 assert.equal(Y.open(s),false);assert.deepEqual(s,opened);
 roundTrip(s);
}
function serve(s,earned){
 const {who,colors}=Y.order(s),before=s.coin;
 assert(Object.hasOwn(M.people,who));
 assert.equal(colors.length,3);assert(colors.every(c=>[0,1,2].includes(c)));
 const wrong=[(colors[0]+1)%3,...colors.slice(1)],pending=copy(s);
 assert.equal(Y.serve(s,wrong),false);assert.deepEqual(s,pending);
 const receipt=Y.serve(s,colors);
 assert.equal(receipt.who,who);assert.equal(receipt.earned,earned);
 assert.equal(s.coin,before+earned);
 const paid=copy(s);
 assert.equal(Y.order(s),null);assert.equal(Y.serve(s,colors),false);
 assert.deepEqual(s,paid);assert.equal(Y.order(roundTrip(s)),null);
}

// 依頼の途中で一串を作り、配達を済ませてから店を買っても、同じ日に二度売れない。
const cash=M.initial();
assert.deepEqual(cash.market,[]);assert.equal(Y.level(cash),0);
assert.equal(Y.cost(cash),20);assert.equal(Y.open(cash),false);
assert.deepEqual(cash,M.initial());
M.speak(cash,'child');assert(M.accept(cash,'water'));
serve(cash,2);assert.equal(M.locate(cash),'osumi');
M.speak(cash,'osumi');assert(M.settle(cash,'osumi','pay'));
assert(M.next(cash));errand(cash,'fish','pay');
assert(M.evening(cash));serve(cash,2);
assert.equal(cash.coin,24);open(cash,20);assert.equal(Y.order(cash),null);
for(const level of [1,2,2,3,3]){
 assert(M.next(cash));serve(cash,5);assert.equal(Y.level(cash),level);
}

// 旧版から再開。縁一組と銭、または縁二組で開店する。
const old=M.initial();
errand(old,'water','tie');delete old.market;
const mixed=M.resume(copy(old));
assert.deepEqual(mixed.market,[]);open(mixed,10);assert.equal(mixed.coin,0);
const ties=M.resume(copy(old));assert(M.next(ties));
errand(ties,'fish','tie');open(ties,0);assert.equal(ties.coin,10);
assert.equal(Y.order(ties).who,'otaki');serve(ties,7);

// 知り合った飛脚と瓦版屋から再び声がかかり、応じた客の注文が保存される。
for(const [crossing,id] of [['north','news'],['south','shin']]){
 assert(M.next(mixed));assert.equal(M.encounter(mixed,M.encounters[crossing],0),id);
 M.speak(mixed,id);
}
assert(M.next(mixed));
const caller=M.encounter(mixed,M.encounters.north,0);
assert(mixed.met.includes(caller));assert(mixed.guest.returning);
M.speak(mixed,caller);assert(mixed.guest.heard);
const invited=roundTrip(mixed);
assert.equal(Y.order(invited).who,caller);serve(invited,7);

// 手伝いの二重計上、開店の重複、未来の売上を受け入れない。
for(const s of [cash,mixed]){
 const bad=copy(s);bad.day++;
 bad.market.unshift(copy(bad.market[0]));
 assert.throws(()=>M.resume(bad));
}
const future=copy(cash);future.market.at(-1).day=future.day+1;
assert.throws(()=>M.resume(future));
const early=copy(cash);
const [purchase]=early.market.splice(2,1);
early.market.unshift({...purchase,day:1,steps:0});
assert.throws(()=>M.resume(early),'後日の報酬を使って初日に開店できない');
console.log('PASS 団子屋台の開店3経路、手伝いと本業、注文のやり直し、常連の再訪、売上と成長、旧版復帰、重複記録の拒否。');

// 飛脚を仲立ちした夕方に、古い待ち合わせを再案内しない。
for(const [id,p,job,where] of [['shin','south','letter','長屋'],['news','west','proof','魚屋']]){
 const s=M.initial(),j=M.jobs[job];
 M.encounter(s,M.encounters[p],0);
 M.speak(s,id);assert(M.accept(s,job));
 if(j.via)assert(M.take(s,j.via));
 M.speak(s,j.to);assert(M.settle(s,j.to,'tie'));
 const line=M.speak(s,id).line;assert(line.includes(where));
 M.next(s);assert.equal(M.position(s,id).where,where);
}
// 町歩きで、客の移動が既存の届け先や前日の訪問を奪わない。
const R=require('./roads.js');
for(const target of ['shin','news']){
 const s=M.initial();
 s.met.push('shin','news');errand(s,'water','pay');M.next(s);
 assert.notEqual(M.encounter(s,M.encounters.north,.5,target),target);
}
for(const job of Object.values(M.jobs)){
 const s={...M.initial(),day:2,history:[{id:job.id,day:1,how:'tie'}]};
 const others=Object.keys(M.people).map(id=>M.position(s,id));
 for(const a of others){
  const stand=R.beside(a,Y.place,others);
  assert(R.inside(stand)&&R.route(a,stand).length);
  for(const b of others)assert(Math.hypot(stand.x-b.x,stand.y-b.y)>=60);
 }
}
console.log('PASS 翌日の待ち合わせ・案内中の再会・店先の立ち位置');
