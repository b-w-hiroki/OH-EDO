'use strict';
const assert=require('node:assert/strict');
const M=require('./meet.js'),E=M.emaki,Y=M.yatai;
const copy=s=>JSON.parse(JSON.stringify(s));
function reload(s){
 const raw=copy(s);raw.coin=99999;
 const restored=M.resume(raw);
 assert.deepEqual(restored,s,'絵巻と町の進行は同じ時点で再開する');
 return restored;
}
function choices(s,expected){
 const before=copy(s);
 assert.deepEqual([...E.choices(s)].sort(),[...expected].sort());
 assert.deepEqual(s,before);
}
function reject(s,action){
 const before=copy(s);
 assert.equal(E.step(s,action),false,action);
 assert.deepEqual(s,before);
}
function page(s,action){
 const expected=copy(s);
 expected.emaki.push({day:s.day,action,jobs:s.history.length,market:s.market.length,michi:s.michi.length});
 assert.equal(E.step(s,action),true,action);
 assert.deepEqual(s,expected,'絵巻以外の状態は変えない');
 reject(s,action);
 return reload(s);
}
function job(s,id,how){
 const {from,to}=M.jobs[id];
 assert(M.speak(s,from));assert(M.accept(s,id));
 assert(M.speak(s,to));assert(M.settle(s,to,how));
}
function sell(s){
 const o=Y.order(s);
 assert(Y.serve(s,o.colors));
 return o.who;
}
function malformed(s,edit){
 const bad=copy(s);
 edit(bad.emaki,bad);
 assert.throws(()=>M.resume(bad));
}

// 知り合って休んだだけでは始まらない。履歴のない旧版も同じ町で遊べる。
let start=M.initial();
assert.deepEqual(start.emaki,[]);
M.speak(start,'osumi');assert(M.next(start));
choices(start,[]);reject(start,'osumi');reject(start,'constructor');
const legacy=copy(start);delete legacy.emaki;delete legacy.michi;delete legacy.market;
assert.deepEqual(M.resume(legacy),start);

// 水汲みで関わった二人から選ぶ。一枚ずつ復帰し、選択に沿った結末だけが開く。
let endings=0;
for(const how of ['pay','tie']){
 const water=copy(start);
 job(water,'water',how);
 choices(water,['child','osumi']);reject(water,'sue');
 const old=copy(water);delete old.emaki;
 assert.deepEqual(M.resume(old),water);
 const second=how==='tie'?['stay','work','share']:['stay','work'];
 for(const actor of ['child','osumi'])for(const theme of second){
  let s=page(copy(water),actor);
  choices(s,second);reject(s,'home');
  if(how==='pay')reject(s,'share');
  s=page(s,theme);
  choices(s,[]);reject(s,'teach');
  assert(M.next(s));assert(M.next(s));
  M.speak(s,'sue');assert(M.accept(s,'bell'));assert(M.take(s,'cat'));
  choices(s,[]);reject(s,'home');
  assert.equal(sell(s),'osumi');
  const third=theme==='work'?['teach','home','mend']:['teach','home'];
  choices(s,third);
  for(const lesson of third){
   const after=page(copy(s),lesson);
   const last=['table'];
   if(lesson==='teach'||theme==='share')last.push('shop');
   if(theme==='work')last.push('map');
   if(theme!=='work')last.push('print');
   choices(after,last);
   for(const ending of last){
    const complete=page(copy(after),ending);
    choices(complete,[]);reject(complete,'child');
    assert.equal(M.locate(complete),'child');
    assert(M.speak(complete,'child').finish);assert(M.settle(complete,'child','pay'));
    assert(M.next(complete));sell(complete);
    choices(reload(complete),[]);reject(complete,'table');
    endings++;
   }
  }
 }
}

// 最初の一串でも開始できる。後日の初仕事を過去の二枚目に持ち込めない。
let first=M.initial();
M.speak(first,'kinu');
assert.equal(sell(first),'kinu');choices(first,['kinu']);
first=page(first,'kinu');choices(first,['stay','work']);
first=page(first,'stay');choices(first,[]);
assert(M.next(first));job(first,'water','tie');
choices(first,['teach','home']);
first=page(first,'home');first=page(first,'table');
malformed(first,log=>log[1].action='share');
malformed(first,log=>log[0].action='child');
malformed(first,log=>log[1].jobs=1);
malformed(first,log=>log[2].jobs=0);

// 二枚目を描く前の実績や開店だけでは足りない。同日でも、その後の試し畑一手で進める。
let career=M.initial();
job(career,'water','tie');sell(career);
career=page(career,'child');career=page(career,'share');
choices(career,[]);assert(Y.open(career));choices(career,[]);
assert(M.michi.step(career,'study','record'));
choices(career,['teach','home']);
career=page(career,'teach');career=page(career,'print');
assert(M.next(career));assert(M.michi.step(career,'study','child'));
const badLogs=[
 log=>log[0].day=0, log=>log[1].day=1.5, log=>log[3].day=3,
 log=>log[0].jobs=0, log=>log[0].jobs=-1, log=>log[1].market=0,
 log=>log[2].michi=0, log=>log[2].michi=2, log=>log[3].michi=0,
 log=>log[2].action='mend',log=>log[3].action='map',log=>log[0].action='__proto__',
 log=>log.splice(1,1),log=>log.push(copy(log[3])),
 log=>delete log[0].market,log=>log[0].market=1.5,log=>log[3].jobs=2,
 log=>log[3].market=3,log=>log[3].michi=3
];
for(const edit of badLogs)malformed(career,edit);
assert.throws(()=>M.resume({...career,emaki:{}}));
console.log('PASS 絵巻',endings,'通り。商いからの開始、仕事・一串・試し畑での続き、先約の保持、旧版復帰と履歴改変の拒否。');
