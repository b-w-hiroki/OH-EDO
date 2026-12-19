'use strict';
const assert=require('node:assert/strict');
const M=require('./meet.js'),W=M.ways,Y=M.yatai;
const keys=['merchant','monk','ronin','dojo','courier','clerk','evil','hero'];
const copy=s=>JSON.parse(JSON.stringify(s));
const rank=(s,k)=>W.profile(s).ranks[k]||0;
function reload(s){
 const raw=copy(s);raw.coin=98765;
 const restored=M.resume(raw);
 assert.deepEqual(restored,s,'道の途中でも、役目と所持金を同じ状態に戻す');
 assert.deepEqual(W.profile(restored),W.profile(s));
 return restored;
}
function town(){
 const s=M.initial();
 assert.equal(M.encounter(s,M.encounters.north,0),'news');
 assert(M.speak(s,'news'));assert(M.next(s));
 assert.equal(M.encounter(s,M.encounters.south,0),'shin');
 assert(M.speak(s,'shin'));
 return s;
}
function reject(s,key,action,at){
 const before=copy(s);
 assert.equal(W.step(s,key,action,at,.5),false);
 assert.deepEqual(s,before);
}
function play(s,key,pick=options=>options[0],roll=.5){
 const stage=W.stage(s,key);assert(stage,key+' に進めない');
 const {at,options}=stage;
 assert(M.speak(s,at),key+' / '+at);
 const correct=options.filter(o=>!o.miss);
 assert(correct.length);
 const {id}=pick(correct);
 for(const miss of options.filter(o=>o.miss))reject(s,key,miss.id,at);
 reject(s,key,'__proto__',at);
 reject(s,key,id,at==='child'?'sue':'child');
 const before=copy(s),previous=rank(s,key);
 const step=W.step(s,key,id,at,roll);
 assert(step);assert.deepEqual(step,s.ways.at(-1));
 assert.equal(step.key,key);assert.equal(step.action,id);assert.equal(step.at,at);
 assert.equal(step.day,before.day);assert.equal(step.jobs,before.history.length);
 assert.equal(step.market,before.market.length);assert.equal(s.ways.length,before.ways.length+1);
 assert.equal(s.coin,before.coin+step.earned);
 assert.equal(rank(s,key),previous+(step.role?1:0));
 for(const k of ['day','history','market','active','michi','emaki','volumes'])assert.deepEqual(s[k],before[k]);
 reload(s);
 if(step.role){
  assert.equal(W.stage(s,key),null);
  reject(s,key,id,at);
 }
 return step;
}
function finish(s,key,pick,roll){
 for(let i=0;i<12;i++){
  const r=play(s,key,pick,roll);
  if(r.role)return r;
 }
 assert.fail(key+' が終わらない');
}
function invalid(s,edit){
 const raw=copy(s);edit(raw.ways,raw);assert.throws(()=>M.resume(raw));
}
assert.deepEqual([...W.keys].sort(),keys.slice().sort());
const start=town();
assert.deepEqual(start.ways,[]);
const old=copy(start);delete old.ways;
assert.deepEqual(M.resume(old),start);
assert.equal(W.profile(start).heat,0);assert.deepEqual(W.profile(start).proof,[]);
assert.equal(W.stage(start,'hero'),null);assert.equal(W.stage(start,'evil'),null);
for(const key of ['constructor','__proto__','toString','unknown']){
 M.speak(start,'child');reject(start,key,'no','child');
}

// 初日の売値で荷を預かる。日をまたいでも、大口の売上か帳簿の写しかを選べる。
const choose=id=>options=>options.find(o=>o.id===id);
const goods=M.initial();
play(goods,'merchant',choose('tea'));assert(M.next(goods));
play(goods,'merchant',choose('sue'));
const record=copy(goods);
assert.equal(play(goods,'merchant',choose('sell')).earned,8);
assert.equal(play(record,'merchant',choose('copy')).earned,6);
assert.deepEqual(W.profile(goods).proof,[]);
assert.deepEqual(W.profile(record).proof,['books']);

// 二流派の二種類の看板は、翌日には選び直さず弟子の稽古へ進む。
for(const style of ['mizu','kaze'])for(const suffix of ['','hana']){
 const dojo=M.initial(),school=style+suffix;
 play(dojo,'dojo',choose(style));play(dojo,'dojo');
 assert.equal(play(dojo,'dojo',choose(school)).earned,5);
 assert.equal(W.profile(dojo).school,school);
 assert(M.next(dojo));assert.equal(finish(dojo,'dojo').earned,6);
 assert.equal(W.profile(reload(dojo)).school,school);
}
const raid=M.initial();
play(raid,'ronin',choose('raid'));
assert.equal(finish(raid,'ronin').earned,9);
assert.equal(W.profile(raid).heat,1);assert.match(M.speak(raid,'osumi').line,/荷車/);
assert.deepEqual(W.profile(raid).proof,[]);

// 八つの道を同じ人生で進める。帳簿だけでは足りず、別の証拠を持ち帰ると裁ける。
const all=copy(start);
finish(all,'clerk');
assert(W.profile(all).proof.includes('books'));
assert.equal(W.stage(all,'hero'),null);assert(W.stage(all,'evil'));
finish(all,'courier');
assert(new Set(W.profile(all).proof).size>=2);assert(W.stage(all,'hero'));
const scandal=copy(all);
finish(all,'evil');finish(all,'hero');
assert.equal(W.profile(all).judgment,'confess');
assert.equal(W.profile(all).heat,0);assert.deepEqual(W.profile(all).proof,[]);
for(const k of ['merchant','monk','ronin','dojo'])finish(all,k);
for(const k of keys)assert.equal(rank(all,k),1,k);
assert(M.next(all));
for(const k of ['clerk','courier','merchant','monk','ronin','dojo'])finish(all,k,undefined,.99);
for(const k of ['clerk','courier','merchant','monk','ronin','dojo'])assert.equal(rank(all,k),2,k);
reload(all);

// 同じ帳簿を二度見ただけでは証拠二種類にならない。
const same=copy(start);
finish(same,'clerk');assert(M.next(same));finish(same,'clerk');
assert.deepEqual(W.profile(same).proof,['books']);assert.equal(W.stage(same,'hero'),null);

// 役所を通らず、避難した人と護衛の二つの証拠でも白洲へ。無実なら仕官もできる。
for(const judgment of ['rescue','office']){
 const free=M.initial();
 finish(free,'monk');finish(free,'ronin');
 assert.equal(W.stage(free,'evil'),null);
 play(free,'hero',choose('tally'));play(free,'hero');play(free,'hero',choose(judgment));
 assert.equal(W.profile(free).judgment,judgment);assert(W.stage(free,'evil'));
 assert.equal(play(free,'evil',choose('return')).earned,2);
 assert.deepEqual(W.profile(free).proof,['books']);
}
// 同じくじ目でも、疑いがあると見回りの確率が上がる。没収を再読込で引き直せない。
play(scandal,'evil',choose('box'));
const seized=copy(scandal);
for(const roll of [-.01,1,NaN,Infinity]){
 assert(M.speak(seized,'sue'));
 assert.equal(W.step(seized,'evil','double','sue',roll),false);
}
assert.deepEqual(seized,scandal);
assert.equal(play(seized,'evil',choose('double'),0).earned,0);
assert.equal(W.profile(seized).heat,3);invalid(seized,log=>log.at(-1).lot=3);
assert.equal(play(scandal,'evil',choose('double'),.5).earned,12);
assert.equal(W.profile(scandal).heat,2);assert(M.next(scandal));
play(scandal,'evil',choose('box'));
assert.equal(play(scandal,'evil',choose('double'),.5).earned,0);
assert(M.next(scandal));
assert.equal(W.profile(scandal).heat,3);
assert.equal(W.stage(scandal,'evil'),null);
finish(scandal,'hero');
assert.equal(W.profile(scandal).heat,0);assert.deepEqual(W.profile(scandal).proof,[]);
assert(W.stage(reload(scandal),'evil'));

// 途中で夜を越し、三毛の鈴を運びながら別の役目を終えても、配達を続けられる。
let carrying=copy(start);
assert(!play(carrying,'monk').role);
assert(M.next(carrying));carrying=reload(carrying);
M.speak(carrying,'sue');assert(M.accept(carrying,'bell'));assert(M.take(carrying,'cat'));
finish(carrying,'monk');
assert.equal(M.locate(carrying),'child');assert(!M.next(carrying));
M.speak(carrying,'child');assert(M.settle(carrying,'child','pay'));reload(carrying);

// 元手は最初の十文と今朝の稼ぎだけ。開店費は同じ日の役目の順序を含めて復元する。
const shop=copy(start);
assert(!Y.open(shop));
for(const k of ['merchant','courier','clerk','ronin','dojo','monk']){
 if(shop.coin>=20)break;
 finish(shop,k,opts=>opts.slice().sort((a,b)=>(b.end?.earned||0)-(a.end?.earned||0))[0]);
}
assert(shop.coin>=20);const cash=shop.coin;
assert(Y.open(shop));assert.equal(shop.coin,cash-20);
assert(Y.serve(shop,Y.order(shop).colors));assert.equal(shop.coin,cash-15);
assert.equal(reload(shop).history.length,0);
const forged=copy(shop);
for(const r of forged.ways){r.earned=999;r.role='代官';r.heat=3;r.proof='voice'}
assert.deepEqual(M.resume(forged),shop,'稼ぎや悪名は操作から復元し、保存された値を信用しない');
invalid(shop,log=>{for(const r of log)r.market=2});
invalid(shop,log=>{log.at(-1).market=3});
finish(shop,'dojo');
assert.equal(reload(shop).coin,cash-10);

for(const edit of [
 log=>log[0].key='__proto__',log=>log[0].action='constructor',
 log=>log[0].at='unknown',log=>log[0].day=0,log=>log[0].jobs=1,
 log=>log[0].market=-1,log=>log[0].day=2.5,log=>log.at(-1).day++,
 log=>log.reverse(),log=>log.push(copy(log.at(-1))),
 log=>log.splice(0,log.findIndex(r=>r.key==='hero'))
])invalid(all,edit);
assert.throws(()=>M.resume({...all,ways:{}}));
console.log('PASS 八つの道。日ごとの達成、証拠と悪事の上限、先約、開店資金、旧版・途中復帰と順序の検査。');

// 白洲の勘定を経ずに武芸で証人を守る。途中で道場を持っても選んだ構えは変えない。
for(const approach of ['road','mizu','kaze']){
 const s=M.initial();finish(s,'clerk');finish(s,'monk');
 assert(!W.stage(s,'hero').options.some(o=>o.id.startsWith('duel')));
 if(approach==='road')finish(s,'ronin');
 else {play(s,'dojo',choose(approach));finish(s,'dojo')}
 play(s,'hero',choose('duel'+approach));
 const duel=copy(W.stage(s,'hero'));assert.equal(duel.at,'kuma');
 if(approach==='road'){finish(s,'dojo');assert.deepEqual(W.stage(s,'hero'),duel)}
 play(s,'hero');assert.equal(W.stage(s,'hero').at,'sue');
 assert.equal(play(s,'hero',choose('rescue')).role,'江戸の義人');
}
const behind=M.initial();
finish(behind,'clerk');finish(behind,'monk');finish(behind,'evil');
play(behind,'hero');play(behind,'hero');assert.equal(play(behind,'hero',choose('deal')).earned,10);
assert.equal(W.profile(reload(behind)).heat,3);assert.equal(W.profile(behind).judgment,'deal');
assert.deepEqual(W.profile(behind).proof,[]);assert.match(W.memory(behind,'child'),/忘れない/);
assert.match(M.speak(behind,'child').line,/忘れない/);assert(M.offers(behind,'child').length);
console.log('PASS 証人を守る三つの立ち合い、悪代官との密約、源太の記憶。');
const repeats=M.initial(),destinations=[],moves=[];
for(let day=1;day<=4;day++){
 destinations.push(W.stage(repeats,'courier').options[0].label);finish(repeats,'courier');
 if(day===1)play(repeats,'dojo',choose('mizu'));
 moves.push(W.stage(repeats,'dojo').options.find(o=>!o.miss).id);
 finish(repeats,'dojo');assert(M.next(repeats));
}
assert.notEqual(destinations[0],destinations[1]);assert.notEqual(moves[1],moves[2]);
assert.equal(destinations[0],destinations[2]);assert.equal(moves[1],moves[3]);
reload(repeats);
console.log('PASS 飛脚の経路と水鏡流の稽古が毎日勤めても切り替わる。');
