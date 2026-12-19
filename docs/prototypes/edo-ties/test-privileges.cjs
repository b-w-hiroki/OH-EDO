'use strict';
const assert=require('node:assert/strict');
const M=require('./meet.js'),D=M.michi,Y=M.yatai;
const copy=s=>JSON.parse(JSON.stringify(s));
function resume(s){
 const raw=copy(s);
 raw.coin=9999;
 for(const r of raw.market)if(r.kind==='sale')r.earned=999;
 const restored=M.resume(raw);
 assert.deepEqual(restored,s);
 return restored;
}
function invite(s,id,allowed){
 const before=copy(s);
 assert.equal(M.canInvite(s,id),allowed);
 assert.deepEqual(s,before);
 assert.equal(M.invite(s,id),allowed);
 if(!allowed)assert.deepEqual(s,before);
 else{
  assert.equal(s.guest.id,id);
  assert.deepEqual(M.position(s,id),M.encounters.north);
 }
}
function refuse(s,id){
 const before=copy(s);
 assert.equal(Y.order(s,id),null);
 assert.equal(Y.serve(s,Y.order(s)?.colors||[0,1,2],id),false);
 assert.deepEqual(s,before);
}
function serve(s,choice,who,earned,called=false){
 const before=copy(s);
 const o=Y.order(s,choice);
 assert.equal(o.who,who);
 const wrong=o.colors.slice();wrong[0]=(wrong[0]+1)%3;
 assert.equal(Y.serve(s,wrong,choice),false);
 assert.deepEqual(s,before);
 const ticket=Y.serve(s,o.colors,choice);
 assert.equal(ticket.called,called);
 assert.equal(ticket.who,who);
 assert.equal(ticket.earned,earned);
 assert.equal(s.coin,before.coin+earned);
 const paid=copy(s);
 assert.equal(Y.canPick(s),false);
 assert.equal(Y.order(s),null);
 assert.equal(Y.serve(s,o.colors,choice),false);
 assert.deepEqual(s,paid);
 return resume(s);
}

// 反物の売り先を二軒そろえ、かつ自分の店を持つまでは、既定の客を変えられない。
let s=M.initial();
M.speak(s,'kuma');assert(M.accept(s,'fish'));
M.speak(s,'otaki');assert(M.settle(s,'otaki','tie'));
assert(D.step(s,'cloth','half'));
M.speak(s,'osumi');assert(D.step(s,'cloth','osumi'));
const helper=copy(s);
M.speak(helper,'boat');assert(D.step(helper,'cloth','boat'));
assert(!Y.canPick(helper));refuse(helper,'osumi');
serve(helper,undefined,'otaki',2);
assert(Y.open(s));assert(!Y.canPick(s));refuse(s,'kuma');
M.speak(s,'boat');assert(D.step(s,'cloth','boat'));
s=resume(s);assert(Y.canPick(s));
for(const id of ['child','news','constructor','__proto__'])refuse(s,id);
assert.equal(Y.order(s,'osumi').bonus,false);
assert.equal(Y.order(s,'kuma').bonus,true);
assert.equal(Y.order(s).who,'otaki','客の候補を見ただけでは注文は変わらない');
// 注文済みの顔なじみの好みは次回逆になり、ほかの客の注文には影響しない。
const colors=Y.order(s,'osumi').colors;
s=serve(s,'osumi','osumi',5);
refuse(s,'kuma');
assert(M.next(s));assert(Y.canPick(s));
assert.deepEqual(Y.order(s,'osumi').colors,colors.slice().reverse());
assert.equal(Y.order(s).who,'boat');
const client=serve(copy(s),'kuma','kuma',7);
assert.equal(Y.total(client),2);

// 版元になる前は偶然の出会いのみ。紹介された二人の翌朝の約束は上書きできない。
invite(s,'shin',false);
assert.equal(M.encounter(s,M.encounters.west,0),'news');
M.speak(s,'news');assert(M.accept(s,'proof'));assert(M.take(s,'paper'));
M.speak(s,'kuma');assert(M.settle(s,'kuma','tie'));
assert(D.step(s,'press','child'));
M.speak(s,'child');assert(D.step(s,'press','sketch'));
assert(M.next(s));invite(s,'shin',false);
M.speak(s,'osumi');assert(D.step(s,'press','osumi'));
s=resume(s);
for(const id of ['osumi','constructor','__proto__','news'])invite(s,id,false);
assert.equal(M.position(s,'news').where,M.people.kuma.where);
// 完売後もまだ会ったことのない飛脚と知り合い、手紙を引き受けられる。
const first=serve(copy(s),'kuma','kuma',7);
invite(first,'shin',true);invite(first,'news',false);
assert(!first.guest.returning);resume(first);
assert.equal(M.encounter(first,M.encounters.west,0),undefined);
M.speak(first,'shin');assert(M.accept(first,'letter'));
assert.equal(M.locate(resume(first)),'kinu');
assert(M.release(first));assert(M.next(first));

// 依頼主は元の持ち場に残る。注文を聞いた後は指名より常連を優先、売上は一度だけ。
for(const [id,job] of [['news','print'],['shin','letter']]){
 let caller=copy(first);
 M.speak(caller,id);assert(M.accept(caller,job));
 invite(caller,id,false);
 assert(M.release(caller));
 M.speak(caller,'sue');assert(M.accept(caller,'bell'));
 invite(caller,id,true);
 invite(caller,id==='news'?'shin':'news',false);
 caller=resume(caller);
 assert(caller.guest.returning&&!caller.guest.heard);
 assert(Y.canPick(caller));
 M.speak(caller,id);
 caller=resume(caller);
 assert(caller.guest.heard&&!Y.canPick(caller));
 refuse(caller,'osumi');
 caller=serve(caller,undefined,id,7,true);
 assert.equal(M.locate(caller),'cat');
 assert(M.release(caller));assert(M.next(caller));
 assert(!caller.guest&&Y.canPick(caller));
 // 知り合った二人を通常の指名で呼んでも、町で頼まれたときの心付けは付かない。
 const sale=serve(copy(caller),'shin','shin',5);
 invite(sale,'news',false);invite(sale,'shin',false);
 M.speak(caller,'child');assert(M.accept(caller,'water'));
 M.speak(caller,'osumi');assert(M.settle(caller,'osumi','pay'));
 invite(caller,id,false);
}
console.log('PASS 切り売り後の団子の指名、版元の呼び出し、未面識・先客・先約・紹介翌朝の優先、心付けと復帰。');

// 選んだ二人だけが翌日以降に一文を上乗せ。仕事の縁と重なると八文。
assert(Y.order(s,'boat').patron);
const withTip=serve(copy(s),'boat','boat',6);
assert(withTip.market.at(-1).patron);
assert(M.next(withTip));
M.speak(withTip,'boat');assert(M.accept(withTip,'ice'));
M.speak(withTip,'kuma');assert(M.settle(withTip,'kuma','tie'));
assert(Y.order(withTip,'boat').bonus);
serve(withTip,'boat','boat',8);
console.log('PASS 布を買った二人だけ、翌日から一文の礼。以前の売上や開店資金に遡らない。');
