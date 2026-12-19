'use strict';
const assert=require('node:assert/strict');
const M=require('./meet.js'),W=M.ways,Y=M.yatai;
const copy=s=>JSON.parse(JSON.stringify(s));
function move(s,key,choice,roll=.7){
 const ui=W.stage(s,key);
 assert(ui&&M.speak(s,ui.at),key);
 const option=ui.options.find(o=>!o.miss&&(!choice||o.id===choice));
 assert(option,choice);
 const r=W.step(s,key,option.id,ui.at,roll);
 assert(r);
 return r;
}
function finish(s,key){
 for(let i=0;i<6;i++)if(move(s,key).role)return;
 assert.fail(key);
}
function check(s){
 const old=copy(s),small=copy(M.pack(s));
 assert.deepEqual(M.resume(old),s);
 assert.deepEqual(M.resume(small),s);
 assert.deepEqual(M.pack(M.resume(small)),small);
 // A copy has no runtime index, so its profile is rebuilt from all decisions.
 assert.deepEqual(W.profile(s),W.profile(old));
 assert.deepEqual(s,old);
}
const legacy=M.initial();delete legacy.ways;
assert.deepEqual(M.resume(legacy),M.initial());
const s=M.initial();
check(s);
finish(s,'clerk');assert(M.emaki.step(s,'otaki'));assert(M.emaki.step(s,'work'));
move(s,'evil','box');
const snap=W.profile(s),prior=copy(snap);
assert.deepEqual(snap.runs.evil.steps,['box']);
assert(M.next(s));check(s);
move(s,'evil','double',0);
assert.deepEqual(snap,prior);
snap.ranks.clerk=0;snap.runs.evil.steps.pop();snap.proof.pop();snap.last.clerk.role='偽';
assert.equal(W.profile(s).heat,3);
assert.equal(W.profile(s).ranks.clerk,1);
assert.deepEqual(W.profile(s).proof,['books']);
assert.notEqual(W.profile(s).last.clerk.role,'偽');
assert(M.emaki.step(s,'home'));assert(M.emaki.step(s,'print'));
check(s);
const rows=M.pack(s).ways;
assert.equal(rows[0].length,6);
assert.equal(rows.at(-1).length,7);
assert.equal(rows.at(-1)[6],0);
for(const tamper of [
 rs=>rs[0].pop(),rs=>rs[0].push(0),rs=>rs[1]=s.ways[1],
 rs=>rs.at(-1).pop(),rs=>rs.at(-1).push(0),
 rs=>rs.at(-1)[6]=3,rs=>rs.at(-1)[6]=null,rs=>rs.at(-1)[6]='0',
 rs=>rs[0][0]=0,rs=>rs[0][1]='__proto__',rs=>rs[0][2]='fake',
 rs=>rs[0][3]='boat',rs=>rs[0][4]='0',rs=>rs[0][5]=1,rs=>rs.reverse()
]){
 const raw=copy(M.pack(s));tamper(raw.ways);
 assert.throws(()=>M.resume(raw));
}
// Keep the size budget deterministic. Wall time varies by machine.
const year=M.initial();
for(let i=1;i<=100;i++){
 for(const k of W.keys)finish(year,k);
 if(!Y.owned(year))assert(Y.open(year));
 assert(Y.serve(year,Y.order(year).colors));
 if([1,10,30,100].includes(i))check(year);
 if(i<100)assert(M.next(year));
}
const size=s=>Buffer.byteLength(JSON.stringify(s));
const full=size(year),packed=size(M.pack(year));
assert(packed<full*.4);
console.log('PASS 100日・毎日8職と団子、'+year.ways.length+'手。state JSON '+full+' → '+packed+' bytes。旧記録・途中復帰・くじ・改変拒否・履歴の分離。');
