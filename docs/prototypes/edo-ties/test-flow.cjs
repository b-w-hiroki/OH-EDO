'use strict';
// node test-flow.cjs > flow-results.txt
// 0.2 の十日目までは日付・分野を独立指定し、以後は全ての有効な入力をたどる。
// 台詞は存在のみ検査。文章の巧拙、実際の選択比率、画面表示、本編との接続は対象外。
const assert=require('node:assert/strict');
const E=require('./rules.js'), N=require('./after.js');
const d6={cleanup_street:'watch',cleanup_lost:'press',cleanup_merchants:'trade'};
const d7={well_queue:'care',well_listen:'trade',well_carry:'care'};
const d8={market_share:'trade',market_fetch:'trade',market_limit:'care'};
const luck={calm:null,late:'watch',spare:'press'};
const d9={watch_stoves:'watch',watch_routes:'trade',watch_people:'press',watch_homes:'care'};
const rk=['trade','care','watch','press'], next={trade:'care',care:'trade',press:'watch',watch:'press'};
const peer=k=>E.roles[k].peer, elder=k=>E.people[E.roles[k].npc];
const keys=Object.keys,has=(obj,k)=>Object.hasOwn(obj,k);
const stats={d8:0,d9:0,roles:0,d10:0,x:0,y:0,z:0};
const source={},jobs={},repair={},joint={},direct={},day11={},day12={},day13={},outcome={},balances={},earliest={},partner={},cross={};
const seen=new Set(), recovery={},rolesByLuck=new Set(),plain=new Map();
let blocked=0,invalid=0,observed=0,retests=0,lowest=Infinity,highest=-Infinity;
function plus(t,k){ t[k]=(t[k]||0)+1; }
function isText(...arr){for(const str of arr)assert(typeof str==='string'&&str.trim()&&!/undefined|NaN|\[object Object\]/.test(str));}
function equalSet(actual,expected){assert.deepEqual([...actual].sort(),[...expected].sort())}
function list(opts,expected){
 equalSet(opts.map(o=>o.id),expected);
 for(const o of opts){isText(o.title,o.note);assert(Number.isInteger(o.money));}
}
function reject(fn){assert.throws(fn);invalid++}
function edge(m,a,b){return m.edges.some(x=>x.a===a&&x.b===b)}
function check(m,s){
 const x=s.x,y=s.y,z=s.z;
 const rows=[];
 // 基本の報酬・代役代から日ごとの実入りを独立に計算する。
 let gold=10+(s.c==='market_fetch'?15:0)-(s.repair?(s.c==='chance'&&d6[s.a]===luck[s.f]?4:8):0);
 const tables=[{trust:0,team:0,work:4,repay:0},{self:6,bridge:0,late:0,meet:0},{away:4,teach:0,stay:6,repay:0,agree:0}];
 for(const [i,id] of [x,y,z].entries())if(id!==undefined){
   assert(has(tables[i],id));
   const money=tables[i][id];gold+=money;rows.push([11+i,id,money,gold]);
 }
 assert.deepEqual(m.records.map(t=>[t.day,t.id,t.money,t.balance]),rows);
 assert.equal(m.balance,gold);assert(gold>=0);
 const owing=m.p.status==='debt'&&x!=='repay'&&y!=='late'&&z!=='repay';
 assert.equal(m.debt,owing);
 assert.equal(m.met,x==='trust'||x==='team'||y==='meet');
 assert.equal(m.linked,y==='bridge');
 assert.equal(!!m.keepsake,x==='trust');
 for(const t of m.edges){assert.notEqual(t.a,t.b);isText(t.a,t.b,t.how)}
 if(x){assert.equal(new Set(m.people).size,2);isText(...m.people,m.today,m.relation,m.attend,m.loss)}
 if(y){isText(m.noon,m.otherLine);if(m.linked)isText(m.witness,m.place)}
 if(z){isText(m.end,m.headline,m.future)}
}
function branch(s,p){
 stats.d10++;
 const m=N.scene(Object.freeze({...s}));check(m,s);
 const kept=p.status==='kept',debt=p.status==='debt',team=s.pick===2;
 const r=p.full?p.r:s.pick===0?'trade':'care';
 assert.equal(m.r,r);
 assert.equal(m.caller,p.full?p.source:elder(r));isText(m.caller,m.morning);
 if(m.visitor)assert.equal(E.people[m.visitor],m.caller);
 assert.equal(!!m.oldPromise,!!p.o.pledge);
 assert.equal(!!m.token,kept);assert.equal(!!m.clue,kept);
 if (p.o.pledge){
  assert(edge(m,'自分',p.peer));
  if(s.c!=='chance')assert(edge(m,E.people[p.o.n],p.peer));
 }
 if(p.full)assert(edge(m,p.source,'自分'));
 if(team){
   assert.equal(m.morning,p.joint.after);assert.equal(p.effect,p.joint.cost);assert.equal(p.title,p.joint.title);
   assert(edge(m,p.source,p.cosign));
 }else{
   if(p.joint){assert.notEqual(m.morning,p.joint.after);assert(!edge(m,p.source,p.cosign))}
   if(p.full){
    const id=r+'/'+s.pick;
    if(plain.has(id))assert.equal(m.morning,plain.get(id));else plain.set(id,m.morning);
   }
 }
 list(m.eleven,[...(kept?['trust']:[]),...(team?['team']:[]),...(debt?['repay']:[]),'work']);
 assert(!m.twelve&&!m.thirteen&&!m.headline);
 // 不成立の条件を強制しても選択できない。
 for(const x of ['trust','team','repay'])if(!m.eleven.some(t=>t.id===x))reject(()=>N.scene({...s,x}));
 for(const {id:x} of m.eleven){
   const sx={...s,x},a=N.scene(sx);stats.x++;plus(day11,x);check(a,sx);
   assert(!a.thirteen&&!a.headline);
   if(x==='trust'){
     const other=next[p.o.r];assert.equal(a.keepsake,m.token);
     assert.deepEqual(a.people,[p.peer,peer(other)]);assert(edge(a,p.peer,peer(other)));assert(edge(a,'自分',peer(other)));
     assert.equal(a.pair,[p.o.r,other].sort().join('+'));
     plus(direct,p.o.r);
   }else if(x==='team'){
     assert.deepEqual(a.people,[p.source,p.cosign]);assert.equal(a.pair,p.joint.key);
     assert(team);plus(partner,a.pair);
   }else{
     assert(!a.pair);
     assert.equal(a.people[0],x==='repay'?p.peer:m.caller);
   }
   const tw=['self',x==='team'||x==='trust'?'bridge':x==='work'&&debt?'late':'meet'];
   list(a.twelve,tw);
   reject(()=>N.scene({...sx,y:tw[1]==='bridge'?'meet':'bridge'}));
   for(const {id:y} of a.twelve){
     const sy={...sx,y},b=N.scene(sy);stats.y++;plus(day12,y);check(b,sy);
     assert(!b.headline);
     assert.equal(b.edges.length,a.edges.length+(y==='self'?0:1));
     if(y==='bridge'){assert(edge(b,...a.people));assert(!b.noon.includes(b.witness))}
     if(y==='meet')assert(edge(b,'自分',b.people[1]));
     const options=['away',y==='bridge'?'teach':'stay',...(x==='work'&&debt&&y==='self'?['repay']:[]),...(y==='meet'?['agree']:[])];
     list(b.thirteen,options);
     reject(()=>N.scene({...sy,z:y==='bridge'?'stay':'teach'}));
     for(const {id:z} of b.thirteen){
        const sz=Object.freeze({...sy,z}),q=N.scene(sz);stats.z++;plus(day13,z);check(q,sz);
        if(z==='agree'){assert(!q.linked);assert(edge(q,...q.people));assert(!q.witness)}
        if(z==='teach')assert(q.linked);
        if(q.debt){assert(x==='work'&&y==='self'&&(z==='stay'||z==='away'));blocked++}
        if(debt)plus(recovery,x==='repay'?'11':y==='late'?'12':z==='repay'?'13':'残存');
        if(q.linked){assert(q.met&&!q.debt);observed++}
        plus(outcome,x+'/'+y+'/'+z);plus(balances,q.balance);
        if(q.balance<lowest)lowest=q.balance;if(q.balance>highest)highest=q.balance;
        assert.deepEqual(N.scene({...sz}),q);retests++;
     }
   }
 }
}
for(const a of keys(d6))for(const b of keys(d7))for(const f of keys(luck)){
 const menu=E.offers(a,b,f);
 equalSet(keys(menu),[...keys(d8),'intro6','intro7',...(luck[f]?['chance']:[])]);
 for(const [c,o] of Object.entries(menu)){
   const field=d8[c]||({intro6:d6[a],intro7:d7[b],chance:luck[f]})[c];
   const pledge=!has(d8,c);
   stats.d8++;
   assert.equal(o.r,field);assert.equal(!!o.pledge,pledge);
   assert.equal(!!o.warm,c==='chance'&&field===d6[a]);
   for(const j of [...keys(d9),...(pledge?['keep']:[])])for(const fix of pledge&&j!=='keep'?[true,false]:[false]){
     const s={a,b,c,f,j,repair:fix},p=E.resolve(s);
     const status=!pledge?'free':j==='keep'?'kept':fix?'repair':'debt';
     stats.d9++;plus(jobs,status);
     assert.equal(p.status,status);assert.equal(p.peer,peer(field));
     assert.equal(p.fee,o.warm?4:8);
     if(fix){plus(repair,p.fee);reject(()=>E.resolve({...s,purse:p.fee-1}));assert.equal(E.resolve({...s,purse:p.fee}).purse,0)}
     const actual=[d6[a],d7[b],field,d9[j]];
     const exp={};
     for(const r of rk){
       const dates=[6,7,8,9].filter(d=>actual[d-6]===r);
       const byPeer=status==='kept'&&r===field;
       if((dates.length>=2||byPeer)&&!(status==='debt'&&r===field))exp[r]={proof:dates,byPeer,bySkill:dates.length>=2,source:byPeer?peer(r):elder(r)};
     }
     assert.deepEqual(p.nominees,exp);equalSet(p.choices,keys(exp));
     if(p.choices.some(role=>E.resolve({...s,role}).support))plus(earliest,p.status);
     reject(()=>E.resolve({...s,role:rk.find(k=>!p.choices.includes(k))}));
     for(const role of p.full?p.choices:[undefined]){
       stats.roles++;
       const r={...s,role},q=E.resolve(r);
       assert.equal(q.full,!!role);
       if(role){plus(source,q.byPeer?'推薦':'実績');rolesByLuck.add([role,f,Number(q.byPeer)].join('/'));assert.equal(q.source,exp[role].source)}
       else plus(source,'手伝い');
       assert.equal(q.support,!!q.joint);assert.equal(q.support,!!q.cosign);
       assert.equal(q.options.length,2+Number(q.support));assert.equal(new Set(q.options).size,q.options.length);
       if(q.support){
         assert(role&&q.status!=='debt');assert.notEqual(q.source,q.cosign);assert.notEqual(role,q.joint.other);
         const other=q.joint.other;
         assert([peer(other),elder(other)].includes(q.cosign));
         assert.equal(q.joint.key,[role,other].sort().join('+'));
         isText(q.joint.title,q.joint.why,q.joint.cost,q.joint.after);
         seen.add(role+'>'+other);plus(joint,q.joint.key);plus(cross,p.status);
       }
       reject(()=>N.scene({...r,pick:q.options.length}));
       for(const [pick,title] of q.options.entries()){
         const h={...r,pick},v=E.resolve(h);assert.equal(v.title,title);
         branch(h,v);
       }
     }
   }
 }
}
assert.equal(seen.size,12);assert.equal(rolesByLuck.size,24);assert.equal(new Set(plain.values()).size,8);
assert.deepEqual(partner,joint);
assert.deepEqual([stats.d8,stats.d9,stats.roles,stats.d10],[153,972,1075,2421]);
assert.deepEqual(earliest,{free:69,repair:82,kept:17});
assert.equal(stats.z,retests);
assert.equal(blocked,recovery['残存']);
assert.deepEqual([stats.x,stats.y,stats.z],[3435,6870,16737]);
console.log('OH！EDO！ 0.2　6〜13日目の比較用判定と選択の検査');
console.log('持ち銭10文、巡り合わせ3種を各1回。無役は役目選択1通り相当。入力の組み合わせで集計し、実際の選択率や固有の物語数は示さない。');
console.log('8日目まで',stats.d8,'／ 9日目まで',stats.d9,'／ 役目選択まで',stats.roles,'／ 10日目まで',stats.d10);
console.log('9日目の先約',jobs,'うち連名が可能な履歴',earliest);
console.log('代役代の不足・同額の確認件数（文別）',repair);
console.log('10日目の資格',source,'／ 4役×運3種×推薦・実績の到達',rolesByLuck.size);
console.log('連名を選ぶ入力（役目別を含む）',cross,'／ 双方向の組',seen.size);
console.log('6企画の入力',joint);
console.log('11日目まで',stats.x,day11,'／ 12日目まで',stats.y,day12,'／ 13日目まで',stats.z,day13);
console.log('本人だけの預かり物を選ぶ入力（8日目の分野別）',direct);
console.log('13日目終了時。借りを返した日・残存',recovery,'／ 二人が引き継いだ入力',observed);
console.log('13日目終了時の持ち銭',lowest,'〜',highest,'文。残金の種類',keys(balances).length,'／ 11〜13日の操作の並び',keys(outcome).length);
console.log('不成立の指定や費用不足を拒否した検査',invalid,'件 ／ 同じ入力での結果再現',retests,'件');
console.log('PASS 日付別の実績、推薦、連名、約束、訪問・相談、本人の預かり物、日々の収支、引き継ぎ、借りの解消と残存、同じ経路の再現。');
console.log('範囲外。台詞の内容、遊びやすさ、ブラウザ表示、実際のプレイ、既存ゲームの進行・保存。');
