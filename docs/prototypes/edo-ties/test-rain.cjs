'use strict';
const assert=require('node:assert/strict');
const {read}=require('./rain.js');
const endings=new Set();
function walk(log){
 const p=read(Object.freeze(log));
 assert.deepEqual(read([...log]),p);
 assert.equal(p.day,log.length+1);
 assert.equal(p.purse,10+p.history.reduce((n,a)=>n+a.coin,0));
 assert.ok(p.purse>=0);
 if(log.length===3){
  assert.equal(p.options.length,0);assert.equal(p.debt,log[2]==='market');
  assert(p.title&&p.line);endings.add(p.title);
  assert.throws(()=>read([...log,log[2]]));
  return;
 }
 assert.equal(p.options.length,new Set(p.options.map(o=>o.id)).size);
 assert(p.options.length>=2);
 for(const action of p.options)walk([...log,action.id]);
}
walk([]);
assert.equal(endings.size,10);
for(const track of ['home','notice','break','bridge','cart']){
 const solo=['home','notice','break'].includes(track);
 const p=read([solo?'self':'join',track]);
 const gotFish=!['notice','break'].includes(track);
 assert.equal(p.art,gotFish?'full':'empty');assert.equal(p.delivered,gotFish);
 assert.throws(()=>read([solo?'join':'self',track]));
}
assert.equal(read(['self','home']).who,'きぬ');
assert.equal(read(['join','bridge']).who,'新六');
assert.equal(read(['self','break','repay']).purse,22);
assert.equal(read(['join','cart','stock']).purse,10);
assert.equal(read(['self','notice']).purse,read(['self','home']).purse);
console.log('PASS 雨の三日間。前夜2通り、雨の朝5通り、雨上がりの結末10通り。');
