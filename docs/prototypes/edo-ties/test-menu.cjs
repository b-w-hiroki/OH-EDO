'use strict';
// 実際のスクリプトを実行し、操作の伝播だけを模す。ダイアログの描画やタッチは対象外。
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const read=name=>fs.readFileSync(require('node:path').join(__dirname,name),'utf8');
const html=read('town.html');
for(const page of [html,read('index.html')]){
 for(const id of ['opener','drawer','panel-title','panel-back','leave','menu','explain'])
  assert.equal(page.split('id="'+id+'"').length,2,id);
 assert.match(page,/<dialog id="drawer" aria-labelledby="panel-title">/);
 assert.match(page,/id="opener"[^>]*aria-controls="drawer"[^>]*aria-expanded="false"/);
 assert.match(page,/id="panel-back"[^>]*data-pane="menu"/);
 assert.match(page,/id="leave"[^>]*data-exit/);
 assert.match(page,/<script src="menu\.js"><\/script>/);
}
function node(tag=''){
 const handlers={},classes=new Set();
 return {
  id:tag.match(/id="([^"]+)"/)?.[1],hidden:tag.includes(' hidden'),open:false,isConnected:true,
  dataset:Object.fromEntries([...tag.matchAll(/data-(\w+)="([^"]+)"/g)].map(m=>m.slice(1))),
  classList:{toggle:(k,on)=>on?classes.add(k):classes.delete(k),contains:k=>classes.has(k)},
  addEventListener(type,fn){(handlers[type]??=[]).push(fn)},
  fire(type,target=this){for(const fn of handlers[type]||[])fn({target})},
  closest(q){return q==='button'&&tag.startsWith('<button')?this:null},
  showModal(){this.open=true},close(){this.open=false;this.fire('close')},
  focus(){document.activeElement=this},scrollIntoView(){},style:{setProperty(){}},
  setAttribute(k,v){this[k]=v},hasAttribute:k=>tag.includes(' '+k)
 };
}
const nodes=[...html.split('<script')[0].matchAll(/<[\w-]+\s[^>]*>/g)].map(m=>node(m[0]));
const by=id=>nodes.find(n=>n.id===id);
for(const id of ['world','status'])Object.defineProperty(by(id),'innerHTML',{
 set(markup){for(const [tag] of markup.matchAll(/<select [^>]*>/g))nodes.push(node(tag))}
});
const document=Object.assign(node(),{body:node(),getElementById:by,
 querySelectorAll(q){
  if(q==='table')return [];
  assert.equal(q,'#menu [data-nav],#menu [data-pane="past-days"]');
  return nodes.filter(n=>n.dataset.nav==='undo'||n.dataset.pane==='past-days');
 }});
const rain=by('rain'),turn=by('turn'),drawer=by('drawer'),opener=by('opener'),explain=by('explain');
const pages=nodes.filter(n=>n.dataset.page);
drawer.querySelectorAll=q=>q==='[data-page]'?pages:[];
rain.querySelector=q=>q==='.vista'&&rain.innerHTML.includes('class="vista"')?{prepend:b=>assert.equal(b,opener)}:null;
const ctx=vm.createContext({document});
for(const [,file,script] of html.matchAll(/<script(?: src="([^"]+)")?>([\s\S]*?)<\/script>/g))
 vm.runInContext(file?read(file):script,ctx,{filename:file||'town.html'});
function click(target,...parents){
 for(const element of [target,...parents])element.fire('click',target);
}
function action(parent,attr,...parents){
 const tag=[...parent.innerHTML.matchAll(/<button [^>]*>/g)].find(m=>m[0].includes('data-'+attr));
 assert(tag,attr);click(node(tag[0]),parent,...parents);
}
function pane(id){
 if(id==='menu'&&!drawer.open)click(opener,rain);
 else click(nodes.find(n=>n.dataset.pane===id),drawer);
 assert.equal(drawer.open,true);
 assert.equal(opener['aria-expanded'],'true');
 assert.equal(by('panel-title').textContent,by(id).dataset.page);
 assert.deepEqual(pages.filter(n=>!n.hidden).map(n=>n.id),[id]);
}
const history=()=>vm.runInContext('log.join(",")',ctx);
const undo=nodes.find(n=>n.dataset.nav==='undo');
assert(undo.hidden&&!drawer.open);
action(rain,'pick="self"');
const morning=rain.innerHTML;
assert.match(morning,/16文/);
assert(!undo.hidden);
pane('menu');
for(const checked of [true,false]){
 explain.checked=checked;explain.fire('change');document.fire('change',explain);
 assert.equal(document.body.classList.contains('explained'),checked);
}
pane('conditions');
by('place').value='2';document.fire('change',by('place'));
action(turn,'action="work"',drawer);
const result=turn.innerHTML;
assert.match(result,/明日の朝/);
click(node('<button>'),turn,drawer);assert.equal(turn.innerHTML,result);
action(turn,'reset="repeat"',drawer);
assert.equal(by('place').value,'2');
action(turn,'action="roam"',drawer);action(turn,'reset="yes"',drawer);
assert.equal(by('place').value,'0');
pane('menu');pane('read');pane('menu');
click(by('leave'),drawer);
assert(!drawer.open);assert.equal(opener['aria-expanded'],'false');
pane('menu');drawer.fire('pointerdown',by('panel-title'));click(drawer);assert(drawer.open);
drawer.fire('pointerdown');click(drawer);assert(!drawer.open);
click(node('<button>'),rain);
assert.equal(history(),'self');assert.equal(rain.innerHTML,morning);
action(rain,'pick="break"');assert.equal(history(),'self,break');
pane('menu');click(undo,drawer);
assert(!drawer.open);assert.equal(history(),'self');assert.equal(rain.innerHTML,morning);
pane('menu');pane('past-days');
click(nodes.find(n=>n.dataset.nav==='again'),drawer);
assert(!drawer.open&&undo.hidden);assert.equal(history(),'');assert.match(rain.innerHTML,/10文/);
console.log('PASS 共通メニュー、説明、比較と設計帖、進行の保持、一手戻し、前夜への復帰。');
