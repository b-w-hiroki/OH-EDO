// 画面に渡す日本語・選択変更を検査。実際のブラウザ・画面寸法は対象外。
const fs=require('node:fs'),assert=require('node:assert/strict'),vm=require('node:vm');
const read=f=>fs.readFileSync(require('node:path').join(__dirname,f),'utf8');
const ids=new Set(Array.from(read('index.html').matchAll(/\bid="([^"]+)"/g),x=>x[1]));
const nodes=new Map();
function by(id){
 if(!nodes.has(id)){assert(ids.has(id)||id==='hear');nodes.set(id,{innerHTML:'',hidden:false,focus(){},scrollIntoView(){}})}
 return nodes.get(id);
}
let click;
const ctx=vm.createContext({document:{getElementById:by,querySelectorAll(){return []},addEventListener(k,f){if(k==='click')click=f}},portraits:{fishmonger:'1',landlord:'2',child:'3',newsman:'4',firechief:'5'}});
for(const f of ['rules.js','after.js','ui.js'])vm.runInContext(read(f),ctx);
const api=vm.runInContext('({state:()=>({...s}),out:()=>N.scene(s),at:()=>stage(s),loadStory,jumps,samples,mem:()=>mem.length,render,act,command,switchTo:gotoTab,walk:fn=>fn(s),view,book,rewind})',ctx);
const ui=()=>by('story').innerHTML;
function hit(dataset){const b={dataset,isConnected:true};click({target:{closest:()=>b}})}
const cmd=d=>hit({do:d});
function choice(v){
 const field=api.at();
 const token='data-field="'+field+'" data-value="'+v+'"';
 assert(ui().includes(token),field+' / '+v);hit({field,value:String(v)});
}
const check=t=>assert(!/undefined|NaN|\[object Object\]|null|@ui@/.test(t),t.slice(0,65));
// A comparison resumed on Day 9 can store keys in a different order and
// include the sole role explicitly. It must not displace a different life.
const life=api.samples[0][3];
const {f,a,b,c,j,pick,x,y,z}=life;
api.loadStory({f,a,b,c,j,pick,x,y,z});
cmd('save');
api.loadStory({...life,repair:false});
cmd('save');
assert.equal(api.mem(),1,'同じ歩みは再開地点にかかわらず一件だけ残す');
api.loadStory(api.samples[0][2]);
cmd('save');
assert.equal(api.mem(),2,'別の判断は二件目として残す');
let total=0;
for(const j of api.jumps){api.loadStory(j[2]);check(ui())}
for(let i=0;i<api.samples.length;i++){
 cmd('duo');cmd('pair-'+i);check(by('compare').innerHTML);
 for(let a=0;a<2;a++){
   const u=api.samples[i][2+a];
   cmd('duo');cmd('pair-'+i);cmd('last-'+a);assert.equal(api.at(),'y');choice(u.y);choice(u.z);assert.equal(api.at(),'end');
   cmd('duo');cmd('pair-'+i);cmd('retry-'+a);assert.equal(api.at(),'j');
   api.loadStory({f:u.f});
   while(api.at()!=='end'){
    const f=api.at();let v=u[f];
    if(f==='repair')v=v?'yes':'no';
    choice(v);check(ui());check(by('book').innerHTML);
   }
   const m=api.out();assert(ui().includes(m.headline));cmd('back');assert.equal(api.at(),'z');choice(u.z);
   cmd('save');assert(api.mem()<=2);check(by('compare').innerHTML);
   cmd('home');cmd('rewind');assert.equal(api.at(),'j');
   total++;
 }
}
api.loadStory({f:'calm'});choice('cleanup_street');choice('well_carry');
for(const k of ['child','newsman','landlord','fishmonger','firechief']){
 cmd('hear-'+k);assert(by('hear').outerHTML.includes('立ち話'));check(by('hear').outerHTML)
}
cmd('luck-spare');assert(ui().includes('data-value="chance"'));cmd('luck-calm');assert(!ui().includes('data-value="chance"'));
choice('intro7');choice('watch_stoves');choice('yes');assert.equal(api.at(),'role');choice('watch');choice('2');assert.equal(api.out().balance,2);
cmd('back');cmd('back');cmd('back');assert.equal(api.at(),'repair');choice('no');assert.equal(api.at(),'pick');
assert(!ui().includes('data-value="2"'));choice('0');assert(!ui().includes('data-value="team"'));
choice('repay');choice('meet');choice('agree');assert.equal(api.out().debt,false);
const counts={};
vm.runInContext(`function visit(t){
 s=t;const k=stage(s);const output=view(t);const log=book(t);
 collect(k,output+' '+log);
 if(k==='end')return;
 const re=/data-field="([^"]+)" data-value="([^"]+)"/g;
 const options=Array.from(output.matchAll(re));
 if(!options.length)throw Error('empty '+k);
 for(const [,f,v] of options){
  if(f!==k)throw Error('bad '+f);
  visit({...t,[k]:k==='repair'?v==='yes':k==='pick'?Number(v):v})
 }
}`,ctx);
ctx.collect=(k,t)=>{check(t);counts[k]=(counts[k]||0)+1};
vm.runInContext("for(const f of K(names))visit({f})",ctx);assert.equal(counts.end,16737);
console.log('PASS 見本 '+total+' 件、途中再開、二つの記録、1手戻し、巡り合わせの変更、連名取り消し、返済。');
console.log('表示用の文とボタンを検査。画面状態の数',counts);
console.log('PASS 全入力で最終日の結果に到達。画面部品は簡易な代用品。ブラウザ・レイアウト・試遊は対象外。');
