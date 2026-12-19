'use strict';
// 本体を仮想時計で動かす。検査対象は歩行のフレーム予約と保存。CSS描画や実機のFPSは測らない。
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const read=file=>fs.readFileSync(require('node:path').join(__dirname,file),'utf8');

function node(){
 const listeners={},classes=new Set();
 return {
  style:{setProperty(){}},dataset:{},textContent:'',open:false,
  classList:{add:k=>classes.add(k),remove:k=>classes.delete(k),contains:k=>classes.has(k),
   toggle:(k,on)=>on?classes.add(k):classes.delete(k)},
  addEventListener(type,fn){(listeners[type]??=[]).push(fn)},
  fire(type,data={}){for(const fn of listeners[type]||[])fn({type,currentTarget:this,target:this,preventDefault(){},...data})},
  showModal(){this.open=true},close(){this.open=false},
  querySelector:q=>q==='i'?node():null,querySelectorAll:()=>[],closest:()=>null,
  getBoundingClientRect:()=>({left:0,top:0,width:100,height:100}),
  setAttribute(){},append(){},insertAdjacentHTML(){},remove(){},focus(){},animate(){},setPointerCapture(){}
 };
}
function verify(html){
 const scripts=Array.from(html.matchAll(/<script(?: defer src="([^"]+)")?>([\s\S]*?)<\/script>/g),
  ([,file,inline])=>({file:file||'OH-EDO-walk.html',code:file?read(file):inline}));
 assert.equal(scripts.length,12);
 const keyV1='oh-edo-walk-1',keyV2='oh-edo-walk-2',keyV3='oh-edo-walk-3',keyV4='oh-edo-walk-4',keyV5='oh-edo-walk-5';
 function boot(raw=null,legacy=null,v2=null,v3=null,v4=null){
  const data=new Map([[keyV5,raw],[keyV4,v4],[keyV3,v3],[keyV2,v2],[keyV1,legacy]]);
  const nodes=new Map([...html.split('<script>',1)[0].matchAll(/\sid="([^"]+)"/g)].map(([,id])=>[id,node()]));
  nodes.set('wayLine',node());
  const by=id=>nodes.get(id),window=node();
  const document=Object.assign(node(),{getElementById:by,createElement:node,hidden:false});
  const stage=Object.assign(by('stage'),{clientWidth:420,clientHeight:800});
  const pad=by('pad'),box=by('box');
  let clock=100,serial=0;
  const frames=new Map();
  const ctx=vm.createContext({
   window,document,performance:{now:()=>clock},matchMedia:()=>({matches:false}),
   localStorage:{getItem:k=>data.get(k)??null,setItem:(k,value)=>data.set(k,value)},
   setTimeout(){},clearTimeout(){},
   requestAnimationFrame(fn){frames.set(++serial,fn);return serial},
   cancelAnimationFrame(id){frames.delete(id)}
  });
  for(const {file,code} of scripts)vm.runInContext(code,ctx,{filename:file});
  return {by,stage,pad,box,window,document,frames,data,getRaw:()=>data.get(keyV5),
   now:()=>clock,skip:n=>clock+=n};
 }
 const {by,stage,pad,box,window,document,frames,now,skip,getRaw}=boot();
 const saved=()=>JSON.parse(getRaw());
 function advance(count){
  for(let i=0;i<count;i++){
   skip(16);
   assert.equal(frames.size,1,'移動中の予約は一つ');
   const [[id,fn]]=frames;
   frames.delete(id);fn(now());
  }
 }
 function rest(limit=2){
  for(let i=0;i<limit&&frames.size;i++)advance(1);
  assert.equal(frames.size,0,'停止中は次のフレームを予約しない');
 }
 const key=(type,key='ArrowRight')=>window.fire(type,{key});
 const pointer=(el,type,x,y)=>el.fire('pointer'+type,{clientX:x,clientY:y,pointerId:1,isPrimary:true,button:0});

 assert.equal(frames.size,0,'起動直後は待機');
 const start=saved().pos;
 key('keydown');key('keydown');advance(6);key('keyup');rest();
 const first=saved().pos;
 assert(first.x>start.x&&first.y===start.y);
 skip(60000);
 key('keydown');advance(2);key('keyup');rest();
 const second=saved().pos;
 assert(second.x>first.x&&second.x-first.x<7,'長い待機時間を歩行に加算しない');

 // この画面では縮尺1、足元は(210,464)。通り沿いに40px先を押す。
 pointer(stage,'down',250,464);pointer(stage,'up',250,464);
 assert.equal(by('destination').hidden,false);
 rest(30);
 assert.equal(by('destination').hidden,true);
 const tapped=saved().pos;
 assert(Math.abs(tapped.x-second.x-40)<.01);
 pointer(pad,'down',50,50);pointer(pad,'move',13,50);
 advance(5);pointer(pad,'up',13,50);rest();
 assert(saved().pos.x<tapped.x);

 const beforeHide=saved().pos;
 key('keydown');advance(4);
 document.hidden=true;document.fire('visibilitychange');
 assert.equal(frames.size,0,'非表示ではブラウザの次のフレームを待たずに止める');
 assert(saved().pos.x>beforeHide.x);
 skip(60000);
 document.hidden=false;document.fire('visibilitychange');rest();
 const beforeMenu=saved().pos;
 key('keydown','ArrowLeft');advance(4);by('menu').onclick();rest();
 assert(box.open);
 key('keydown');assert.equal(frames.size,0,'メニューで歩かない');
 by('close').onclick();rest();
 assert(saved().pos.x<beforeMenu.x,'移動中にメニューを開いても位置を保存');

 // 地面へのタップとは別に、住人のところまで歩いて会話に入る。
 stage.fire('click',{detail:0,target:{closest:()=>({dataset:{id:'child'}})}});
 rest(100);
 assert(box.open&&saved().state.met.includes('child'));
 const reload=boot(getRaw()),{x,y}=saved().pos;
 assert.equal(reload.by('hero').style.translate,x+'px '+y+'px');
 assert.deepEqual(JSON.parse(reload.getRaw()),saved());
 reload.by('menu').onclick();
 assert.match(reload.by('body').innerHTML,/このブラウザに自動保存中/);
 assert(reload.box.open&&reload.frames.size===0);

 // First launch imports old progress, leaving the old app its own copy.
 const old=saved();delete old.state.ways;
 const v1=JSON.stringify(old),migration=boot(null,v1);
 assert.equal(migration.data.get(keyV1),v1);
 assert.deepEqual(JSON.parse(migration.getRaw()),saved());
 const v2=boot(null,'{corrupt v1 save',getRaw());
 assert.equal(v2.data.get(keyV2),getRaw());
 assert.deepEqual(JSON.parse(v2.getRaw()),saved());
 const v3=boot(null,null,'{corrupt v2',getRaw());
 assert.equal(v3.data.get(keyV3),getRaw());
 assert.deepEqual(JSON.parse(v3.getRaw()),saved());
 const resumed=boot(getRaw(),'{corrupt older save','{corrupt v2 save');
 assert.equal(resumed.by('hero').style.translate,x+'px '+y+'px');
 // Start from a real 0.9 errand settlement. Exercise actual in-game buttons and paths.
 const m=require('./meet.js'),town=m.initial();
 m.speak(town,'child');assert(m.accept(town,'water'));m.speak(town,'osumi');
 m.settle(town,'osumi','tie');m.next(town);
 const oldTown=JSON.stringify({state:m.pack(town),pos:start,sound:false});
 const sim=boot(null,null,null,oldTown);
 const body=()=>sim.by('body').innerHTML;
 function clickOp(prefix){
  const op=Array.from(body().matchAll(/data-op="([^"]+)"/g),match=>match[1]).find(op=>op.startsWith(prefix));
  assert(op,prefix+' / '+body().slice(-600));
  sim.box.fire('click',{target:{closest:()=>({isConnected:true,dataset:{op}})}});
  for(let i=0;i<900&&sim.frames.size;i++){
   const [[id,fn]]=sim.frames;sim.frames.delete(id);sim.skip(16);fn(sim.now());
  }
  assert(sim.box.open,'arrived at '+prefix);
 }
 sim.by('atlas').onclick();clickOp('referral:monk');
 assert.match(body(),/お澄の話/);
 for(const [n,id] of ['patron','meetPartner','ventureCare','ventureFound'].entries())
  clickOp('chooseWay:monk@'+n+'@'+id);
 assert.match(body(),/施米所/);
 assert.equal(sim.data.get(keyV3),oldTown);
 const resumedTown=boot(null,null,null,null,sim.getRaw());
 assert.equal(resumedTown.data.get(keyV4),sim.getRaw());
 assert.equal(JSON.parse(resumedTown.getRaw()).state.coin,13);
 const parsed=m.resume(JSON.parse(resumedTown.getRaw()).state);
 assert.equal(m.ways.profile(parsed).ventures.monk.friend,'osumi');
 // Walk from the new venture to a rival, then reconcile in a town incident.
 function sleep(){
  sim.by('menu').onclick();clickOp('rest');
  sim.box.fire('click',{target:{closest:()=>({isConnected:true,dataset:{op:'morning'}})}});
  assert(!sim.box.open);
 }
 sleep();sim.by('atlas').onclick();clickOp('pupil:monk');
 clickOp('chooseWay:monk@4@pupilStart');clickOp('chooseWay:monk@5@standAlone');
 assert.match(body(),/井戸端の読み手/);
 sleep();sleep();sim.by('atlas').onclick();clickOp('pupil:monk');
 clickOp('chooseWay:monk@6@crossroads');
 assert(['rain','market','festival'].includes(sim.by('field').dataset.event));
 clickOp('chooseWay:monk@7@teamUp');clickOp('chooseWay:monk@8@tryTown');
 clickOp('chooseWay:monk@8@resolveTown');
 assert.equal(sim.by('field').dataset.event,'');
 assert.match(body(),/町の世話頭/);
 sleep();sim.by('atlas').onclick();assert.match(body(),/源太の推薦/);
 const final=boot(sim.getRaw());
 assert.deepEqual(JSON.parse(final.getRaw()),JSON.parse(sim.getRaw()));
 // Another window has saved this version. Neither key may be overwritten.
 migration.data.set(keyV5,'newer record');
 migration.window.fire('keydown',{key:'ArrowLeft'});
 for(let i=0;i<3;i++){
  const [[id,fn]]=migration.frames;migration.frames.delete(id);
  migration.skip(16);fn(migration.now());
 }
 migration.window.fire('blur');
 assert.equal(migration.getRaw(),'newer record');
 assert.equal(migration.data.get(keyV1),v1);
 migration.by('menu').onclick();
 assert.match(migration.by('body').innerHTML,/別の画面に新しい記録/);
}
module.exports=verify;
if(require.main===module){
 verify(read('walk.html'));
 console.log('PASS 分割版の待機・再開、キー・タップ・パッド、非表示、メニュー、会話、保存と再起動');
}
