'use strict';
const assert=require('node:assert/strict');
const M=require('./meet.js'),D=M.michi,R=require('./roads.js');
const copy=s=>JSON.parse(JSON.stringify(s));
function reload(s){
 const restored=M.resume(copy(s));
 assert.deepEqual(restored,s);
 return restored;
}
function reject(s,action){
 const before=copy(s);
 assert.equal(D.step(s,'study',action),false,action);
 assert.deepEqual(s,before);
}
function act(s,action,who){
 assert(M.speak(s,who));
 const expected=copy(s);
 expected.michi.push({day:s.day,key:'study',action});
 assert.equal(D.step(s,'study',action),true,action);
 assert.deepEqual(s,expected,'試し畑の仕事で本業・所持金・日付を変えない');
 reject(s,action);
 return reload(s);
}
function errand(s,id,how){
 const {from,to}=M.jobs[id];
 M.speak(s,from);assert(M.accept(s,id));
 M.speak(s,to);assert(M.settle(s,to,how));
}
function checkPair(s,end){
 const {from,to}=M.visit(s);
 assert.deepEqual([from,to],end==='share'?['child','osumi']:['osumi','child']);
 const a=M.position(s,from),b=M.position(s,to);
 assert.equal(a.where,b.where);assert.deepEqual(b,M.people[to]);
 assert(R.inside(a));assert(Math.hypot(a.x-b.x,a.y-b.y)>=60);
 assert.deepEqual(R.route(b,a).at(-1),{x:a.x,y:a.y});
}
// 知り合いや待ち日数だけでは始まらず、作付けには各人との面識も要る。
const idle=M.initial();
for(const id of ['child','sue','osumi'])M.speak(idle,id);
errand(idle,'ice','pay');assert(M.next(idle));
reject(idle,'record');assert(!D.done(idle,'study'));
const alone=M.initial();
errand(alone,'soup','pay');act(alone,'record','osumi');
reject(alone,'child');reject(alone,'sue');

const meals=([big,small])=>2*big+small;
const observed=new Set();
let count=0;
for(const job of ['water','soup'])for(const how of ['pay','tie']){
 for(const [a,b] of [['child','sue'],['sue','child']])for(const split of [false,true]){
  let s=M.initial();
  assert(M.next(s));errand(s,job,how);
  const old=copy(s);delete old.michi;
  assert.deepEqual(M.resume(old),s);
  reject(s,a);s=act(s,'record','osumi');
  assert.deepEqual(D.targets(s,'study').sort(),['child','sue']);
  s=act(s,a,a);assert.deepEqual(D.targets(s,'study'),[b]);
  if(split)assert(M.next(s));
  assert.equal(D.harvest(s),null);
  reject(s,'well');reject(s,'row');
  s=act(s,b,b);
  assert.equal(D.harvest(s),null);
  assert.deepEqual(D.choices(s,'study'),[],'二か所目を植えた日は収穫できない');
  for(const action of ['well','row','store','share'])reject(s,action);
  assert(!D.done(s,'study'));assert(!D.role(s));
  assert(M.next(s));s=reload(s);
  const harvest=copy(D.harvest(s));
  for(const id of ['child','sue']){
   assert.equal(harvest[id].length,2);
   assert(harvest[id].every(n=>Number.isSafeInteger(n)&&n>=0));
  }
  const well=meals(harvest.child),row=meals(harvest.sue);
  assert.notEqual(well,row,'片方だけがより多くの膳になる');
  const [right,wrong]=well>row?['well','row']:['row','well'];
  observed.add(right);
  assert.deepEqual(D.targets(s,'study'),['osumi']);
  reject(s,wrong);reject(s,'share');reject(s,'store');
  assert(M.next(s));s=reload(s);
  assert.deepEqual(D.harvest(s),harvest,'日をまたいでも比較する芋は同じ');
  assert.equal(M.visit(s),null);
  M.speak(s,'sue');assert(M.accept(s,'bell'));assert(M.take(s,'cat'));
  s=act(s,right,'osumi');
  assert(!D.done(s,'study'));assert(!D.role(s));
  assert.deepEqual(D.targets(s,'study'),['osumi']);
  for(const end of ['share','store']){
   const finished=act(copy(s),end,'osumi');
   assert(D.done(finished,'study'));assert.equal(M.title(finished),D.routes.study.role);
   reject(finished,end==='share'?'store':'share');
   assert.equal(M.visit(finished),null,'訪問は翌朝から');
   assert.equal(M.locate(finished),'child');assert(!M.next(finished));
   const plain=copy(finished);
   assert(M.settle(plain,'child','pay'));assert(M.next(plain));
   checkPair(reload(plain),end);
   // 源太への先約は試し畑より優先し、翌々朝に試し畑の二人が集まる。
   assert(M.settle(finished,'child','tie'));assert(M.next(finished));
   assert.equal(M.visit(reload(finished)),M.jobs.bell);
   assert(M.next(finished));checkPair(reload(finished),end);
   for(const alter of [
    log=>log[0].day--,
    log=>log[2].action=a,
    log=>log[3].day=log[2].day,
    log=>log[3].action=wrong,
    log=>log.splice(3,1),
    log=>log.push(copy(log[4]))
   ]){
    const raw=copy(finished);alter(raw.michi);
    assert.throws(()=>M.resume(raw));
   }
   count++;
  }
 }
}
assert.deepEqual([...observed].sort(),['row','well']);
console.log('PASS 試し畑',count,'通り。植える順・収穫の翌日制限・膳の比較・兼業・訪問の優先・復帰と改変拒否。');
