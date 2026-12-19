'use strict';
const assert=require('node:assert/strict');
const M=require('./meet.js'),D=M.michi,Y=M.yatai,R=require('./roads.js');
const copy=s=>JSON.parse(JSON.stringify(s));
function reload(s){
 const restored=M.resume(copy(s));
 assert.deepEqual(restored,s,'寄り道の途中でも再開できる');
 return restored;
}
function errand(s,id,how='pay'){
 const {from,to,via}=M.jobs[id];
 if(!M.known(s,from)){
  const at=from==='news'?'west':'south';
  assert.equal(M.encounter(s,M.encounters[at],0),from);
 }
 M.speak(s,from);assert(M.accept(s,id));
 if(via)assert(M.take(s,via));
 M.speak(s,to);assert(M.settle(s,to,how));
}
function reject(s,key,action){
 const before=copy(s);
 assert.equal(D.step(s,key,action),false,key+'/'+action);
 assert.deepEqual(s,before);
}
// 会話を済ませた後の実技は本業・屋台・財布・時刻を動かさない。
function act(s,key,action,who){
 if(who)assert(M.speak(s,who));
 const expected=copy(s);
 expected.michi.push({day:s.day,key,action});
 assert.equal(D.step(s,key,action),true,key+'/'+action);
 assert.deepEqual(s,expected);
 reject(s,key,action);
 return reload(s);
}

const waiting=M.initial();
for(const who of ['otaki','child','osumi','kinu','boat'])M.speak(waiting,who);
for(let i=0;i<5;i++)assert(M.next(waiting));
for(const [key,action] of [['cloth','short'],['press','child'],['survey','east'],['guide','news'],['constructor','east']]){
 reject(waiting,key,action);
}

// 手間賃と紹介、どちらからでもお滝と商いができる。切り方を決めたら相手は入れ替わらない。
for(const how of ['pay','tie']){
 for(const [cut,a,b] of [['short','child','kinu'],['half','osumi','boat'],['wide','sue','kuma']]){
  let s=M.initial();
  errand(s,'fish',how);
  if(cut==='wide'&&how==='pay'){
   reject(s,'cloth','wide');
   assert.throws(()=>M.resume({...s,michi:[{day:s.day,key:'cloth',action:cut}]}));
   continue;
  }
  const old=copy(s);delete old.michi;
  assert.deepEqual(M.resume(old),s,'0.5の仕事の履歴を引き継ぐ');
  s=act(s,'cloth',cut,'otaki');
  assert.deepEqual(D.targets(s,'cloth'),[a]);
  M.speak(s,b);reject(s,'cloth',b);
  assert(M.next(s));
  M.speak(s,'sue');assert(M.accept(s,'bell'));assert(M.take(s,'cat'));
  s=act(s,'cloth',a,a);
  assert(!D.done(s,'cloth'));
  assert.deepEqual(D.targets(s,'cloth'),[b]);
  s=act(s,'cloth',b,b);
  assert(D.done(s,'cloth'));
  reject(s,'cloth',cut==='short'?'half':'short');
  assert.equal(M.locate(s),'child');
  M.speak(s,'child');assert(M.settle(s,'child','pay'));
  reload(s);
 }
}

// 絵師と掲示先の全組を、測量との両順で試す。最終日は日をまたがず二つ目の仕事と案内を完成できる。
for(const artist of ['kinu','child'])for(const shop of ['kuma','osumi'])for(const way of ['west','east']){
 let s=M.initial();
 errand(s,'proof','tie');assert(M.next(s));
 errand(s,'letter');
 function print(){
  s=act(s,'press',artist,'news');
  assert.deepEqual(D.targets(s,'press'),[artist]);
  M.speak(s,shop);reject(s,'press',shop);
  s=act(s,'press','sketch',artist);
  assert.deepEqual(D.targets(s,'press').sort(),['kuma','osumi']);
  assert(!D.done(s,'press'));
  s=act(s,'press',shop,shop);
  assert(D.done(s,'press'));
  reject(s,'press',shop==='kuma'?'osumi':'kuma');
 }
 function survey(){
  s=act(s,'survey',way,'boat');
  reject(s,'survey','pin2');
  let p=M.position(s,'boat');
  for(const action of ['pin1','pin2']){
   const {x,y}=D.pin(s);
   assert(R.inside({x,y}));
   assert.deepEqual(R.route(p,{x,y}).at(-1),{x,y});
   reject(s,'survey','boat');
   s=act(s,'survey',action);p={x,y};
  }
  assert.equal(D.pin(s),null);
  assert.deepEqual(D.targets(s,'survey'),['boat']);
  assert(!D.done(s,'survey'));
  s=act(s,'survey','boat','boat');
  assert(D.done(s,'survey'));
 }
 const [first,second]=way==='west'?[print,survey]:[survey,print];
 first();reject(s,'guide','news');second();
 s=act(s,'guide','news','news');assert(D.done(s,'guide'));
 assert.equal(s.day,2);
}

// 店主になって四串。手伝いの売上を独立後の実績に混ぜない。
let stall=M.initial();
const sell=s=>assert(Y.serve(s,Y.order(s).colors));
sell(stall);errand(stall,'water','tie');assert(Y.open(stall));
M.speak(stall,'boat');
for(let i=0;i<4;i++){
 reject(stall,'survey','east');
 assert(M.next(stall));sell(stall);
}
stall=act(stall,'survey','east','boat');
const early=copy(stall);
early.michi[0].day--;
assert.throws(()=>M.resume(early),'明日の四串目を前借りできない');

let s=M.initial();
assert(M.next(s));errand(s,'ice');
s=act(s,'survey','west','boat');
assert(M.next(s));s=act(s,'survey','pin1');
for(const edit of [
 log=>log[0].day--, // 仕事の前日
 log=>log[1].day++,
 log=>log[1].day=1,
 log=>log[1].day=2.5,
 log=>log[1].key='__proto__',
 log=>log[1].action='pin2',
 log=>log.push(copy(log[1])),
 log=>log.shift()
]){
 const raw=copy(s);edit(raw.michi);
 assert.throws(()=>M.resume(raw));
}
assert.throws(()=>M.resume({...s,michi:{}}));

// 転身の途中で別の仕事に戻っても各段階を保持し、地図と絵を合わせたあとに反物の残りも渡せる。
let mixed=M.initial();
errand(mixed,'fish','tie');
mixed=act(mixed,'cloth','wide','otaki');
assert(M.next(mixed));errand(mixed,'proof');
mixed=act(mixed,'press','kinu','news');
reject(mixed,'press','sketch'); // まだきぬに会っていない
mixed=act(mixed,'cloth','sue','sue');
assert(M.next(mixed));errand(mixed,'ice');
mixed=act(mixed,'survey','east','boat');
mixed=act(mixed,'press','sketch','kinu');
mixed=act(mixed,'survey','pin1');
mixed=act(mixed,'press','osumi','osumi');
mixed=act(mixed,'survey','pin2');
assert(M.next(mixed));mixed=act(mixed,'survey','boat','boat');
mixed=act(mixed,'guide','news','news');
assert.equal(M.title(mixed),'絵図の版元');
assert.match(M.speak(mixed,'kinu').line,/三毛/);
assert.match(D.memory(mixed,'osumi'),/きぬさん/);
assert.match(D.memory(mixed,'boat'),/東/);
mixed=act(mixed,'cloth','kuma','kuma');
for(const key of ['cloth','press','survey','guide'])assert(D.done(mixed,key));
const unordered=copy(mixed);
unordered.michi.at(-1).day=3; // 開始日より後だが直前の記録より古い
assert.throws(()=>M.resume(unordered));
console.log('PASS 反物の切り売り・絵師と店の組合せ・測量への三つの入口・道案内の完成・途中復帰と履歴の検査。');
