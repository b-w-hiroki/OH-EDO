'use strict';
// node balance.cjs > balance-results.txt
// 6〜8日目と所持金を揃える。複数の役目があれば全候補から判定し、同じ過去を重複して数えない。
const old = require('./legacy.cjs'), pilot = require('./stage3.cjs'), next = require('./rules.js');
const assert = require('node:assert/strict');
const keys = Object.keys;
const count = (xs, f) => xs.filter(f).length;
const contexts = [];
for(const a of keys(old.days6)) for(const b of keys(old.days7)) for(const f of keys(old.fortune)) {
  const offers = old.offers(a,b,f), updated = next.offers(a,b,f);
  assert.deepEqual(pilot.offers(a,b,f), updated);
  assert.deepEqual(keys(updated).sort(), keys(offers).sort());
  for (const [c,o] of Object.entries(offers)) {
    assert.equal(updated[c].r, o.r);
    assert.equal(updated[c].pledge, o.pledge);
    if (o.pledge) contexts.push({a,b,f,c,purse:10});
  }
}
assert.equal(contexts.length,72);
assert.deepEqual(keys(next.jobs),keys(pilot.jobs));assert.deepEqual(keys(next.jobs),keys(old.jobs));assert.equal(keys(old.jobs).length,4);
function branch(E,base,j) {
  const s = {...base,j,repair:j!=='keep'}, p = E.resolve(s);
  assert.equal(p.status,j==='keep'?'kept':'repair');
  assert.equal(p.purse,j==='keep'?10:10-p.fee);
  const roles = p.choices.map(role=>E.resolve({...s,role}));
  for (const q of roles) {
    assert.equal(q.support,q.options.length===3);
    if(q.support){
      const chosen=E.resolve({...s,role:q.r,pick:2});
      assert.equal(chosen.title,q.options[2]);
      if(E!==old)assert.equal(chosen.joint.title,chosen.title);
    }
  }
  return {
    j, p, roles,
    any:roles.some(q=>q.support),
    own:roles.some(q=>q.support && q.r===p.o.r)
  };
}
function rows(E){
  return contexts.map(s=>{
    const keep=branch(E,s,'keep');
    assert(keep.roles.some(q=>q.r===keep.p.o.r&&q.byPeer));
    const reps=keys(E.jobs).map(j=>branch(E,s,j));
    assert(reps.every(rep=>rep.roles.every(q=>!q.byPeer)));
    return {s,keep,reps};
  });
}
function summary(all,which) {
  const ans = {kept:0,any:0,all:0,both:0,onlyKeep:0,onlyRep:0,neither:0,n:[0,0,0,0,0]};
  for(const {keep,reps} of all){
    const k=keep[which],n=count(reps,r=>r[which]);
    if(k)ans.kept++;if(n)ans.any++;if(n===4)ans.all++;
    ans[k?(n?'both':'onlyKeep'):(n?'onlyRep':'neither')]++;
    ans.n[n]++;
  }
  assert.equal(ans.both+ans.onlyKeep+ans.onlyRep+ans.neither,all.length);
  return ans;
}
const before=rows(old), middle=rows(pilot), after=rows(next);
const expect=(s,checks)=>{for(const [k,v] of Object.entries(checks)) assert.deepEqual(s[k],v,k)};
const broad=summary(before,'any'), trial=summary(middle,'any'), revised=summary(after,'any');
const field0=summary(before,'own'), field3=summary(middle,'own'), field=summary(after,'own');
expect(broad,{kept:5,any:66,all:2,both:5,onlyKeep:0,onlyRep:61,neither:6,n:[6,54,10,0,2]});
expect(trial,{kept:14,any:66,all:2,both:14,onlyKeep:0,onlyRep:52,neither:6,n:[6,54,10,0,2]});
expect(revised,{kept:17,any:66,all:2,both:14,onlyKeep:3,onlyRep:52,neither:3,n:[6,54,10,0,2]});
expect(field0,{kept:5,any:56,both:5,onlyKeep:0,onlyRep:51,neither:16});
expect(field3,{kept:14,any:56,both:11,onlyKeep:3,onlyRep:45,neither:13,n:[16,56,0,0,0]});
expect(field,{kept:17,any:56,both:11,onlyKeep:6,onlyRep:45,neither:10,n:[16,56,0,0,0]});
const gained=[0,0,0,0];
for(const [i,row] of after.entries()) {
  const was=before[i], test=middle[i], {a,b,c,f}=row.s;
  const additions=[
    a==='cleanup_merchants'&&b==='well_queue'&&c==='intro7',
    a==='cleanup_street'&&b==='well_listen'&&c==='intro6',
    a==='cleanup_street'&&f==='spare'&&c==='chance',
    a==='cleanup_merchants'&&b==='well_listen'&&c==='intro6'
  ];
  assert.equal(test.keep.any,was.keep.any||additions.slice(0,3).some(Boolean));
  assert.equal(row.keep.any,test.keep.any||additions[3]);
  if(row.keep.any&&!was.keep.any)gained[additions.indexOf(true)]++;
  if(additions[3]) {
    assert(!row.reps.some(x=>x.any));
    const t=row.keep.roles.find(q=>q.r==='trade');
    assert.equal(t.joint.key,'care+trade');
    assert.equal(t.cosign,'おかみさん');
    assert.equal(t.source,'荷主のお滝');
  }
  for(const [k,v] of [row.keep,...row.reps].entries()){
    for(const baseline of [was,test]){
      const w=k===0?baseline.keep:baseline.reps[k-1];
      assert.equal(v.p.purse,w.p.purse);assert.deepEqual(v.p.choices,w.p.choices);
      if(k){assert.equal(v.any,w.any);assert.equal(v.own,w.own)}
    }
  }
}
assert.deepEqual(gained,[3,3,3,3]);
console.log('OH！EDO！　同じ過去から「自分で果たす」と「代役に託す」を比較');
console.log('6〜8日目まで同じで約束のある72組。平穏18、船の遅れ27、刷り場27。運3種を各1回、出現率による重み付けなし。');
console.log('所持金10文。代役代は8日目までの履歴に応じて8文か4文、9日目の仕事4案で共通。10日目は選べる役目をすべて照合。');
console.log('「本人」は1手。「代役のいずれか」は仕事4手のうち1手以上、「代役の全手」は4手すべてで可能な過去の数。両方可などの分類は「いずれか」と対応する。');
console.log('0.1はlegacy.cjs、3条件追加はstage3.cjs、0.2は商いの紹介をさらに加えたrules.js。「約束の分野」は8日目の約束と同じ分野の役目で連名する場合。');
console.log('\n条件 ｜ 本人 ｜ 代役のいずれか ｜ 代役の全手 ｜ 両方可 ｜ 本人のみ ｜ 代役のみ ｜ どちらも不可');
for (const [label,r] of [['0.1 役目自由',broad],['3条件追加 役目自由',trial],['0.2 役目自由',revised],['0.1 約束の分野',field0],['3条件追加 約束の分野',field3],['0.2 約束の分野',field]]) {
 console.log([label,r.kept,r.any,r.all,r.both,r.onlyKeep,r.onlyRep,r.neither].join(' ｜ '));
}
console.log('\n役目自由で代役の4手中、連名可能な手が0・1・2・3・4の順に '+revised.n.join('、')+' 組。');
const raw=revised.n.reduce((acc,v,i)=>acc+i*v,0);
console.log('仕事ごとに数えれば代役は '+raw+'/288 手。'+revised.any+'/72 は選べる仕事に連名の道が一つでもある過去の数で、実際の選択率ではない。');
console.log('\n0.2で代役を一手に固定し、同じ72組で照合 ｜ この手で連名可 ｜ 本人のみ ｜ この手のみ ｜ どちらも可 ｜ どちらも不可');
for(const [k,job] of keys(next.jobs).entries()) {
 const fixed=after.filter(r=>r.reps[k].any);
 const both=count(fixed,r=>r.keep.any);
 const onlyKeeper=revised.kept-both;
 const onlyHired=fixed.length-both;
 const neither=after.length-fixed.length-onlyKeeper;
 assert.equal(fixed.length,{watch_stoves:14,watch_routes:22,watch_people:14,watch_homes:32}[job]);
 console.log([next.jobs[job][0],fixed.length,onlyKeeper,onlyHired,both,neither].join(' ｜ '));
}
assert.equal(after.flatMap(r=>r.reps).filter(v=>v.any).length,raw);
console.log('4手のうち都合のよい仕事を選べる上限と、一手に固定した場合の差を分けて見る。\n');
console.log('最初の3条件によって本人履行で届くようになった9組は、すべて従来から代役でも届く。条件「店じまいと順番札」「通りと仲裁」「通りと刷り場」で各3組。');
console.log('4番目の条件は3日間商いを重ね、本人が売れ残りを引き取ること。新たに3組が本人だけで連名可能になった。いずれも運の違いで、物語が三つ増えた意味ではない。');
console.log('本人は全72組で約束相手の推薦と10文を残せる。代役では推薦の代わりに別の仕事で実績を積み、2文が残る組は'+count(after,r=>r.reps[0].p.purse===2)+'、6文が残る組は'+count(after,r=>r.reps[0].p.purse===6)+'。');
console.log('少なくとも1つの役目がある過去は本人'+count(after,r=>r.keep.p.full)+'組、代役4手のどれかで'+count(after,r=>r.reps.some(x=>x.p.full))+'組。役目が二つある過去は本人'+count(after,r=>r.keep.roles.length===2)+'組、代役4手のどれかで'+count(after,r=>r.reps.some(x=>x.roles.length===2))+'組。');
console.log('\n役目自由の内訳。分野は8日目の受託先で集計。各区分内で合計72組。\n区分 ｜ 過去の数 ｜ 本人0.1 ｜ 本人3条件追加 ｜ 本人0.2 ｜ 代役のいずれか ｜ 代役の全手 ｜ 0.2本人のみ');
for(const [id,values] of [['f',next.fortune],['c',{intro6:['6日目の紹介'],intro7:['7日目の紹介'],chance:['偶然の仕事']}],['field',next.roles]]){
  for(const [key,value] of Object.entries(values)){
   const select=r=>(id==='field'?r.keep.p.o.r:r.s[id])===key;
   const group=after.filter(select);
   const [prior,added,t]=[before,middle,after].map(data=>summary(data.filter(select),'any'));
   if(id==='field')assert.equal(t.kept,{trade:3,care:6,watch:4,press:4}[key]);
   console.log([value.key||value[0],group.length,prior.kept,added.kept,t.kept,t.any,t.all,t.onlyKeep].join(' ｜ '));
  }
}
const uncovered=after.filter(r=>!r.keep.any&&!r.reps.some(x=>x.any));
assert(uncovered.every(r=>r.s.a==='cleanup_merchants'&&r.s.b==='well_listen'&&r.s.c==='intro7'&&r.keep.p.o.r==='trade'));
const commercial=after.find(({s})=>s.a==='cleanup_merchants'&&s.b==='well_listen'&&s.c==='intro6'&&s.f==='calm');
const trader=commercial.keep.roles.find(x=>x.r==='trade');
console.log('\n例　店じまい → 井戸で話を聞く → お滝から一籠を掛けで預かる → 自分で売れ残りを引き取る。');
console.log('・'+trader.role+'。'+trader.source+'と'+trader.cosign+'で「'+trader.joint.title+'」。同じ過去から代役を選ぶと4手とも連名不可。');
console.log('・残る双方不可の'+uncovered.length+'組は、同じ6・7日目でも8日目にお滝の仲立ちで店の余りを回し、精算を引き受けた場合。役目自体は残る。');
const sample=after.find(({s})=>s.a==='cleanup_street'&&s.b==='well_queue'&&s.f==='spare'&&s.c==='chance');
const yours=sample.keep.roles.find(x=>x.support&&x.r==='press');
const hired=sample.reps.find(x=>x.j==='watch_stoves').roles.find(x=>x.support&&x.r==='watch');
assert(yours&&hired&&yours.joint.key===hired.joint.key);
assert(!sample.reps.some(x=>x.own));
console.log('\n例　通りを片づける → 順番を決める → 空いた刷り場で店名の確認を約束。');
for(const q of [yours,hired])console.log('・'+q.task+' → '+q.role+'。'+q.source+'と'+q.cosign+'で「'+q.joint.title+'」。残り'+q.purse+'文。');
console.log('同じ企画に出られても、自分が聞き役のまま連名できるのは本人履行だけ。この差は井戸での3通りすべてに残る。');
console.log('代役は転身の選択肢を広げ、本人履行は推薦を確保する。連名の入口だけで得失を決めず、同じ役で何を任されたいか、残金をどう使うかも試遊で確かめる。');
console.log('\n検査完了。対象は10日目までの役目と連名の条件のみ。次章の価値や実際のプレイ行動は未測定。');
