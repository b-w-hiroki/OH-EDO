'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const M=require('./meet.js'),W=M.ways,E=M.emaki,Y=M.yatai;
const copy=s=>JSON.parse(JSON.stringify(s));
function reload(s){
 const restored=M.resume(copy(s));
 assert.deepEqual(restored,s);
 return restored;
}
function page(s,action){
 const before=copy(s);
 assert(E.step(s,action),action);
 const p={day:s.day,action,jobs:s.history.length,market:s.market.length,michi:s.michi.length};
 if(s.ways.length)p.ways=s.ways.length;
 before.emaki.push(p);
 assert.deepEqual(s,before,'絵巻の記録以外は進めない');
 reload(s);
}
function work(s,key,id){
 const {at,options}=W.stage(s,key);
 assert(M.speak(s,at));
 const opt=options.find(o=>!o.miss&&(!id||o.id===id));
 assert(opt,key+' / '+id);
 const r=W.step(s,key,opt.id,at,.5);
 assert(r);
 return r;
}
function finish(s,key){
 for(let i=0;i<12;i++){
  const r=work(s,key);
  if(r.role)return r;
 }
 assert.fail(key);
}
function water(s){
 M.speak(s,'child');assert(M.accept(s,'water'));M.speak(s,'osumi');
 assert(M.settle(s,'osumi','tie'));
}
function sale(s){
 const o=Y.order(s);
 assert.equal(o.who,'osumi');assert(Y.serve(s,o.colors));
}
function tamper(s,edit){
 const raw=copy(s);edit(raw);
 assert.throws(()=>M.resume(raw));
}

// 同じ日にお澄の店で精算、販売、商人の仕事。手拭いを分けるきっかけは最初の一つだけ。
for(const order of ['wsm','wms','smw','swm','msw','mws']){
 const s=M.initial();
 M.speak(s,'osumi');
 const op={w:water,s:sale,m:t=>finish(t,'merchant')};
 for(const key of order)op[key](s);
 const id=({w:'water',s:'dango',m:'merchant'})[order[0]];
 assert.equal(E.beginning(s).id,id);
 assert.equal(E.beginning(s,'osumi').id,id);
 assert.equal(E.beginning(s,'child').id,'water');
 assert.deepEqual(E.choices(s),id==='water'?['child','osumi']:['osumi']);
 page(s,'osumi');
 assert.equal(E.choices(s).includes('share'),id==='water');
}

// 一打だけでは春の約束をしない。銭をもらわなかった役目も、出会いとして描ける。
let run=M.initial();
assert(!work(run,'monk').role);assert.deepEqual(E.choices(run),[]);
const monk=finish(run,'monk');
assert.equal(monk.earned,0);assert.deepEqual(E.choices(run),[monk.at]);
page(run,monk.at);page(run,'stay');
assert(!work(run,'dojo').role);assert.deepEqual(E.choices(run),[]);
const teacher=finish(run,'dojo');
assert.equal(E.workSince(run,run.emaki[1]),'dojo');
page(run,'home');page(run,'shop');
assert.deepEqual(E.candidates(run),[teacher.at]);
assert.equal(E.newVolume(run,monk.at),false);
assert(E.newVolume(run,teacher.at));assert.deepEqual(E.choices(run),['stay','work']);
page(run,'work');assert.deepEqual(E.choices(run),[]);
assert(M.next(run));finish(run,'clerk');page(run,'mend');page(run,'print');
assert(!E.candidates(run).includes(teacher.at));assert(!E.candidates(run).includes(monk.at));
for(const n of [null,-1,1.5,run.ways.length+1]){
 tamper(run,r=>r.emaki[3].ways=n);
}
tamper(run,r=>delete r.emaki[0].ways);
tamper(run,r=>r.volumes[0][2].ways--);
tamper(run,r=>r.emaki[1].ways=r.ways.length);
tamper(run,r=>r.emaki[3].ways=r.emaki[1].ways);

// 後日に仕事や流派を増やしても、当時の役目と銭、秋の仕事、冬の暖簾を固定する。
const ui=vm.runInNewContext(fs.readFileSync(path.join(__dirname,'emaki-ui.js'),'utf8')+'\ncreateEmakiUI',{Meet:M});
function archive(s,index,k){
 let body='';
 const book=ui({state:()=>s,label:id=>M.people[id].name,face:()=>'',btn:()=>'',display:(id,title,html)=>{body=html}});
 assert(book.act('archive',index+'@'+k,'shelf'));
 assert(!/undefined|NaN/.test(body));
 return body;
}
const first=[0,2,4].map(k=>archive(run,0,k));
assert(first[0].includes(monk.role));assert(!first[0].includes('0文'));
assert(first[1].includes('道場'));assert(first[2].includes(teacher.role));
assert(M.next(run));water(run);finish(run,'merchant');
run=reload(run);
assert.deepEqual([0,2,4].map(k=>archive(run,0,k)),first);

// 過去の巻の記録は初めの一手より前。後から加えた役目を同日の古い記録へ遡らせない。
const legacy=M.initial();
water(legacy);page(legacy,'child');page(legacy,'stay');sale(legacy);page(legacy,'home');page(legacy,'table');
delete legacy.ways;
const old=M.resume(copy(legacy));assert.deepEqual(old.ways,[]);
const last=finish(old,'monk');
assert(!E.legacy(E.scene(old,old.emaki[3]),'table'));
assert(E.newVolume(old,last.at));const prior=archive(reload(old),0,4);
assert(!prior.includes(last.role));
assert.deepEqual(old.volumes[0],legacy.emaki);
tamper(old,r=>r.volumes[0][1].ways=1); // この時点でまだ売っていない
const early=M.initial();finish(early,'monk');water(early);page(early,'kinu');
tamper(early,r=>delete r.emaki[0].ways);
const saleAfter=M.initial();M.speak(saleAfter,'osumi');
finish(saleAfter,'merchant');sale(saleAfter);page(saleAfter,'osumi');
tamper(saleAfter,r=>delete r.emaki[0].ways);

// 袖の下を断った人まで悪代官に描かない。保存値の文面も使わない。
const honest=M.initial();M.speak(honest,'osumi');finish(honest,'clerk');page(honest,'otaki');page(honest,'work');
const clean=work(honest,'evil','return');page(honest,'home');page(honest,'print');
sale(honest);assert(E.newVolume(honest,'osumi'));
const fake=copy(honest);fake.ways.at(-1).role='偽の名乗り';
const restored=M.resume(fake);
assert.deepEqual(restored,honest);
assert(archive(restored,0,4).includes(clean.role));
assert(!archive(restored,0,4).includes('小判を抱えた'));

// 新しい役目の完遂だけで秋に進み、夏の選択で閉じたはずの結びも選べる。
const keepsakes={merchant:'shop',monk:'table',ronin:'map',dojo:'shop',courier:'map',clerk:'print',evil:'print',hero:'print'};
for(const [key,ending] of Object.entries(keepsakes)){
 const s=M.initial();
 for(const crossing of ['north','south']){
  const id=M.encounter(s,M.encounters[crossing],0);assert(M.speak(s,id));assert(M.next(s));
 }
 water(s);page(s,'child');page(s,ending==='print'?'work':'stay');
 if(key==='evil'||key==='hero')finish(s,'clerk');
 if(key==='hero')finish(s,'courier');
 const r=finish(s,key);
 page(s,'home');assert(E.choices(s).includes(ending),key);page(s,ending);
 assert.equal(E.legacy(E.scene(s,s.emaki[3]),ending).role,r.role);
 assert(E.newVolume(s,'osumi'));assert(archive(reload(s),0,4).includes(r.role));
}
console.log('PASS 人生絵巻と八つの道。同日六順、無報酬、続巻、流派と結び、旧版と後日の復帰。');
