'use strict';
const assert=require('node:assert/strict');
const vm=require('node:vm');
const fs=require('node:fs');
const createMiniWays=require('./miniways.js');
const {stage,schools}=createMiniWays();
const copy=o=>JSON.parse(JSON.stringify(o));
const homes={merchant:'otaki',monk:'kinu',ronin:'boat',dojo:'kuma'};
const path=require.resolve('./miniways.js');
const browser=vm.runInNewContext(fs.readFileSync(path,'utf8')+'\ncreateMiniWays()');
assert.deepEqual(copy(browser.schools),schools);
for(const key of ['constructor','__proto__','unknown'])assert.equal(stage(key,{}),null);

let screens=0,retries=0,finishes=0;
function explore(key,day,rank=0,school=''){
 const results=[];
 function visit(steps){
  assert(steps.length<5,key+' が5手以内に終わらない');
  const run=Object.freeze({day,rank,school,steps:Object.freeze(steps)});
  const state=stage(key,run);
  screens++;
  // 同じ開始日で再読込したら、途中の相場・合図・構えも変わらない。
  assert.deepEqual(copy(browser.stage(key,copy(run))),state);
  assert.deepEqual(createMiniWays().stage(key,copy(run)),state);
  const {at,title,text,options}=state;
  assert.equal(at,key==='merchant'&&steps.length===2?steps[1]:homes[key]);
  assert.ok(title&&text);
  assert.ok(options.length===2||options.length===3);
  assert.equal(new Set(options.map(o=>o.id)).size,options.length);
  const valid=options.filter(o=>!o.miss);
  assert.ok(valid.length,'進める手がある');
  if(valid.length<options.length)assert.equal(valid.length,1,'稽古や手合わせは一つの正解に絞る');
  for(const o of options){
   assert.match(o.id,/^[a-z0-9]+$/);
   assert.ok(o.label);
   if(o.miss){
    retries++;
    assert.ok(!o.end);
    assert.deepEqual(stage(key,run),state);
    continue;
   }
   const actions=[...steps,o.id];
   if(!o.end){visit(actions);continue;}
   const end=o.end;
   assert.equal(actions.length,school?2:3);
   assert.ok(end.role&&end.line);
   assert.ok(Number.isInteger(end.earned)&&end.earned>=0&&end.earned<=9);
   assert.equal(end.heat,Number(key==='ronin'&&actions[0]==='raid'));
   const proof=key==='merchant'&&o.id==='copy'?'books':
    key==='monk'&&o.id==='listen'?'voice':key==='ronin'&&actions[0]==='guard'?'cargo':'';
   assert.equal(end.proof,proof);
   if(key==='dojo'&&!school)assert.ok(Object.hasOwn(schools,end.school));
   else assert.ok(!Object.hasOwn(end,'school'));
   if(key==='dojo')assert.ok(end.role.includes(schools[school||end.school]));
   finishes++;
   results.push({actions,end});
  }
 }
 visit([]);
 return results;
}

// 相場と鐘の4日、手合わせと足運びの3日をひと巡りする。
const tones=new Set(),stances=new Set(),markets=new Set();
for(let day=1;day<=12;day++){
 for(const rank of [0,1,7]){
  const sales=explore('merchant',day,rank);
  assert.equal(sales.length,8);
  assert.equal(sales.filter(r=>r.end.proof==='books').length,2);
  for(const goods of ['salt','tea']){
   const offers=sales.filter(r=>r.actions[0]===goods);
   const quote=stage('merchant',{day,rank,steps:[goods],school:''});
   for(const buyer of ['osumi','sue']){
    const same=offers.filter(r=>r.actions[1]===buyer);
    assert.equal(same.length,2);
    const cash=same.find(r=>r.actions[2]==='sell').end.earned;
    assert.ok(quote.options.find(o=>o.id===buyer).hint.includes(cash+'文'));
    if(buyer==='sue')assert.ok(same.find(r=>r.end.proof).end.earned<cash);
   }
  }
  markets.add(sales.reduce((a,b)=>a.end.earned>b.end.earned?a:b).actions.slice(0,2).join());
  const bells=explore('monk',day,rank);
  assert.deepEqual(bells.map(r=>r.actions[2]),['listen','shelter']);
  assert.deepEqual(bells[0].actions.slice(0,2),[day%2?'long':'short',(Math.floor((day-1)/2)+rank)%2?'long':'short']);
  tones.add(bells[0].actions.slice(0,2).join());
  const duels=explore('ronin',day,rank);
  assert.deepEqual(duels.map(r=>r.actions[0]),['guard','raid']);
  assert.ok(duels[0].end.earned<duels[1].end.earned);
  for(const r of duels){
   assert.notEqual(r.actions[1],r.actions[2]);
   stances.add(r.actions[1]);
  }
 }
 const schoolsBuilt=explore('dojo',day);
 assert.deepEqual(schoolsBuilt.map(r=>r.end.school).sort(),Object.keys(schools).sort());
 for(const {actions,end:{school}} of schoolsBuilt){
  assert.ok(school.startsWith(actions[0]));
  for(const rank of [1,2]){
   const lessons=explore('dojo',day+rank,rank,school);
   assert.equal(lessons.length,1);
   const moves=lessons[0].actions;
   assert.notEqual(moves[0],moves[1]);
   const allowed=actions[0]==='mizu'?['llr','rrl']:['left','middle','right'];
   assert.ok(moves.every(m=>allowed.includes(m)));
  }
 }
}
assert.equal(markets.size,4);
assert.equal(tones.size,4);
assert.equal(stances.size,3);
assert.ok(retries>0);
console.log('PASS 四つの道　'+screens+'画面、再挑戦'+retries+'通り、完遂'+finishes+'通り。');
