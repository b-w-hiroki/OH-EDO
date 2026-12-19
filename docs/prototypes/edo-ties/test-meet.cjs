'use strict';
// 配置と仕事のつながりを、町を歩く画面と同じ関数で検査する。
const assert=require('node:assert/strict');
const M=require('./meet.js'),R=require('./roads.js');
const ids=Object.keys, visitors={news:'west',shin:'south'};
const offered=(s,id)=>M.offers(s,id).map(j=>j.id);
const copy=s=>JSON.parse(JSON.stringify(s));
function reload(s){
 const saved=copy(s);
 saved.coin=123456;
 for(const record of saved.history)record.earned=123456;
 const restored=M.resume(saved);
 assert.deepEqual(restored,s);
 return restored;
}
const points={...M.people,...M.spots,...M.encounters};
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
let paths=0;
for(const [id,p] of Object.entries(points)){
 assert(R.inside(p),id);
 for(const [dest,q] of Object.entries(points)){
  if(id===dest)continue;
  const steps=R.route(p,q);
  assert.deepEqual(steps.at(-1),{x:q.x,y:q.y},id+' → '+dest);
  assert(steps.every(R.inside));
  paths++;
 }
}
for(const crossing of Object.values(M.encounters)){
 for(const item of Object.values(M.spots))assert(distance(crossing,item)>=88,item.name);
}
for(const id of ['constructor','__proto__','toString']){
 const s=M.initial();
 assert(!M.known(s,id));assert(!M.speak(s,id));assert.deepEqual(s,M.initial());
}

// 未発見の二人に直接仕事を頼めない。交差点による偏りを固定した乱数列で確認。
for(const id of ids(visitors)){
 const s=M.initial();
 assert(!M.known(s,id));assert(!M.speak(s,id));assert.deepEqual(offered(s,id),[]);
 assert(!M.accept(s,id==='news'?'proof':'letter'));assert.deepEqual(s,M.initial());
}
for(const [at,favored] of Object.entries({west:'news',north:'news',east:'shin',south:'shin'})){
 const p=M.encounters[at],other=favored==='news'?'shin':'news';
 for(let i=0;i<100;i++)assert.equal(M.encounter(M.initial(),p,i/100),i<70?favored:other);
 let s=M.initial();
 assert(!M.encounter(s,M.people.child,0));
 assert.equal(M.encounter(s,p,0),favored);
 s=reload(s);assert.deepEqual(M.position(s,favored),p);
 assert(!M.encounter(s,p,.99));assert(!s.met.includes(favored));
 assert(M.next(s));assert(!M.known(s,favored)); // 見かけただけではまだ顔見知りにならない
 assert.equal(M.encounter(s,p,0),favored);assert(M.speak(s,favored).options.length);
 s=reload(s);assert(M.next(s));assert(M.known(s,favored));
 assert.deepEqual(M.position(s,favored),M.people[favored]);
 assert.equal(M.encounter(s,p,0),other); // 同じ道・同じ出目でも残る一人に会える
 M.speak(s,other);assert(M.next(s));assert(!M.encounter(s,p,0));
}

// 成立条件を jobs.requires から生成せず、実際に紹介をたどって全仕事を両方の結びで終える。
const chains={
 water:[],fish:[],soup:[],bell:[],ice:[],letter:[],proof:[],
 porridge:['water'],banquet:['water:tie'],judge:['fish'],berth:['fish:tie'],
 sew:['letter'],fair:['water:tie','banquet'],loads:['fish','judge'],
 print:['proof'],express:['letter']
};
const follow={water:['porridge','banquet'],soup:['porridge','banquet'],fish:['judge','berth']};
const via={bell:'cat',proof:'paper',sew:'silk'};
const done=new Set();
function checkVisit(s,job,how){
 const {from,to}=job;
 assert.deepEqual(M.visit(s),how==='tie'?job:null);
 if(how==='pay'){
  assert.deepEqual(M.position(s,from),M.people[from]);
  return;
 }
 const guest=M.position(s,from),host=M.position(s,to);
 assert.equal(guest.where,host.where);
 assert(R.inside(guest));
 assert.deepEqual(R.route(host,guest).at(-1),{x:guest.x,y:guest.y});
 // 二人は同じ店先に別々に立ち、別の通行人が来ても足元を選べる。
 assert(distance(guest,host)<128);
 for(const [at,p] of Object.entries(M.encounters))for(const roll of [0,.99]){
  let state=copy(s);
  const id=M.encounter(state,p,roll);
  if(id){
   assert(!s.met.includes(id));assert.notEqual(id,from);
   M.speak(state,id);state=reload(state);
   assert.deepEqual(M.position(state,id),M.encounters[at]);
  }
  assert.deepEqual(M.position(state,from),guest);
  for(const who of ids(M.people)){
   if(who!==from&&M.known(state,who))assert(distance(guest,M.position(state,who))>=64,job.id+' / '+who);
  }
 }
 const after=reload(s);
 assert(M.next(after));assert.equal(M.visit(after),null);
 assert.deepEqual(M.position(after,from),M.people[from]);
}
function play(s,step){
 const [id,how='pay']=step.split(':'),job=M.jobs[id],{from,to}=job;
 const day=s.day,coin=s.coin;
 if(!M.known(s,from))assert.equal(M.encounter(s,M.encounters[visitors[from]],0),from);
 if(!s.met.includes(from))assert(!M.accept(s,id));
 const offer=M.speak(s,from);
 assert(offer.options?.some(j=>j.id===id),id);
 assert(M.accept(s,id));assert(!M.accept(s,id));assert(!M.next(s));
 assert.equal(s.day,day);assert.equal(M.locate(s),via[id]||to);
 s=reload(s);
 const dropped=copy(s);
 assert(M.release(dropped));assert(!M.release(dropped));
 assert.equal(M.locate(dropped),'');assert(!M.settle(dropped,to,how));
 assert(M.accept(dropped,id));assert.deepEqual(dropped,s);
 assert(!M.settle(s,from,how));assert(!M.take(s,'other'));
 if(via[id]){
  assert(!M.speak(s,to).finish);assert(!M.settle(s,to,how));
  const broken=copy(s);broken.active.took='false';
  assert.equal(M.locate(M.resume(broken)),via[id]);
  assert(M.take(s,via[id]));assert(!M.take(s,via[id]));
  s=reload(s);assert.equal(M.locate(s),to);
  const again=copy(s);
  assert(M.release(again));assert(!M.take(again,via[id]));
  assert(M.accept(again,id));assert.equal(M.locate(again),via[id]);
  assert(!M.settle(again,to,how));assert(M.take(again,via[id]));assert.deepEqual(again,s);
 }
 assert(!/undefined/.test(M.speak(s,from).line));
 assert(!M.speak(s,to).line.includes('これからも頼りにしていいかい'),id);
 assert.equal(M.speak(s,to).finish.id,id);assert(!M.settle(s,to,'other'));
 const earned=how==='pay'?job.reward:0;
 assert(job.reward>0);assert.deepEqual(M.settle(s,to,how),{id,how,earned,day});
 assert(M.evening(s));assert(!M.release(s));assert.equal(M.locate(s),'');
 assert(!M.settle(s,to,'pay'));assert(!M.settle(s,to,'tie'));
 assert.equal(s.coin,coin+earned);assert.equal(s.history.length,day);
 assert(!M.encounter(s,M.encounters.north,0));
 for(const who of ids(M.people))assert.deepEqual(offered(s,who),[]);
 for(const key of ids(M.jobs))assert(!M.accept(s,key));
 s=reload(s);assert(M.next(s));assert.equal(s.day,day+1);
 checkVisit(s,job,how);
 assert(!s.guest);assert(!offered(s,from).includes(id));assert.equal(M.intro(s,to).id,id);
 const visit=M.speak(s,to);assert(visit.line&&!/undefined/.test(visit.line));
 if(follow[id]&&day===1){
  const next=follow[id][how==='pay'?0:1];
  assert.deepEqual(visit.options.map(j=>j.id),[next]);
 }
 done.add(id+':'+how);
 return s;
}
for(const [id,chain] of Object.entries(chains)){
 for(const how of ['pay','tie']){
  const s=[...chain,id+':'+how].reduce(play,M.initial());
  if(id==='fair')assert.equal(M.title(s),'市の差配人');
  if(id==='loads')assert.equal(M.title(s),'河岸の顔役');
 }
}
assert.deepEqual([...done].sort(),ids(M.jobs).flatMap(id=>[id+':pay',id+':tie']).sort());
const sample=['soup','porridge','sew','fair'].reduce(play,M.initial());
assert.throws(()=>M.resume({...sample,active:{id:'water-not-found'}}));
assert.throws(()=>M.resume({...sample,history:sample.history.map(h=>({...h,day:1}))}));
assert.throws(()=>M.resume({...sample,history:[{day:1,id:'fair',how:'pay'}]}));
assert.throws(()=>M.resume({...sample,history:[{day:1,id:'soup',how:'other'}]}));
['fish:tie','berth','loads'].reduce(play,M.initial());
// 同じ人の別の依頼を異なる結びで終えれば、二つの道が同時に残る。
const two=['water:tie','soup:pay'].reduce(play,M.initial());
assert.deepEqual(offered(reload(two),'osumi').sort(),['banquet','porridge']);
const single=play(two,'porridge');
assert.deepEqual(offered(single,'osumi'),['banquet']);
assert.equal(single.coin,21);
console.log('PASS 町人・拾い物・出会いの場所',paths,'経路、交差点4か所、仕事',ids(M.jobs).length,
 '件の手間賃と縁、翌朝の訪問、辞退と再受注、二重受取防止、途中復帰。');

for(const [which,second] of [['water','soup'],['soup','water']]){
 const s=[which,'porridge',second].reduce(play,M.initial());
 assert(!M.reply(s,s.history.at(-1)).includes('頼みたい'));
 assert.deepEqual(offered(s,'osumi'),[]);
}
for(const [id,at] of Object.entries(visitors)){
 const s=M.initial();
 M.speak(s,'child');M.accept(s,'water');M.encounter(s,M.encounters[at],0);
 assert.match(M.speak(s,id).line,new RegExp('明日は'+M.people[id].where));
 assert.equal(M.locate(s),'osumi');
 M.speak(s,'osumi');M.settle(s,'osumi','tie');M.next(s);
 assert.equal(M.title(s),'縁結び');
 assert(M.offers(s,id).length);
}
for(const item of [M.spots.cat,M.spots.silk]){
 const q=R.beside(M.people.sue,item,Object.values(M.people));
 assert(Math.abs(q.x-item.x)>54,'拾い物がたろうの背中に隠れない');
}
assert(distance(M.encounters.south,M.people.shin)>100);
const bridge=R.beside(M.people.osumi,M.people.shin,[M.encounters.south,...Object.values(M.people)]);
assert(distance(bridge,M.encounters.south)>=60);
let poses=0;
for(const j of Object.values(M.jobs)){
 const next={...M.initial(),day:2,history:[{id:j.id,day:1,how:'tie'}]};
 const group=ids(M.people).map(id=>M.position(next,id));
 for(const p of [...group,...Object.values(M.spots),...Object.values(M.encounters)]){
  const q=R.beside(M.position(next,j.from),p,group);
  assert(R.inside(q));
  assert(distance(p,q)>=60&&distance(p,q)<=87,JSON.stringify({p,q}));
  assert(group.every(a=>distance(q,a)>=60),j.id+JSON.stringify({p,q}));
  poses++;
 }
}
console.log('PASS 翌朝の立ち位置',poses,'通り、出会いの再訪案内と完了済みの仕事の台詞。');
