'use strict';
const assert=require('node:assert/strict');
const M=require('./meet.js'),E=M.emaki,Y=M.yatai;
const copy=s=>JSON.parse(JSON.stringify(s));
function reload(s){
 const restored=M.resume(copy(s));
 assert.deepEqual(restored,s,'前の巻と描きかけの巻を両方復元する');
 return restored;
}
function job(s,id,how='pay'){
 const {from,to,via}=M.jobs[id];
 if(!M.known(s,from)){
  const at=from==='shin'?'south':'west';
  assert.equal(M.encounter(s,M.encounters[at],0),from);
 }
 M.speak(s,from);assert(M.accept(s,id));
 if(via)assert(M.take(s,via));
 M.speak(s,to);assert(M.settle(s,to,how));
}
function sell(s){
 const sale=Y.serve(s,Y.order(s).colors);
 assert(sale);return sale.who;
}
function pages(s,...actions){
 for(const action of actions)assert(E.step(s,action),action);
 return reload(s);
}
function candidates(s,ids){
 const before=copy(s);
 assert.deepEqual([...E.candidates(s)].sort(),[...ids].sort());
 assert.deepEqual(s,before);
}
function refuse(s,who){
 const before=copy(s);
 assert.equal(E.newVolume(s,who),false);
 assert.deepEqual(s,before);
}
function begin(s,who){
 const expected=copy(s);
 expected.volumes.push(expected.emaki);
 expected.emaki=[{action:who,day:s.day,jobs:s.history.length,market:s.market.length,michi:s.michi.length}];
 assert.equal(E.newVolume(s,who),true);
 assert.deepEqual(s,expected,'人物の選択で町や財布の状態を動かさない');
 refuse(s,who);
 return reload(s);
}
function invalid(s,edit){
 const raw=copy(s);edit(raw);
 assert.throws(()=>M.resume(raw));
}

// 同じ日に同じお澄と会っても、団子の客だったのか水汲みの紹介先だったのかを区別する。
const water={id:'water',who:['child','osumi'],earned:0,tie:true};
const after=M.initial();
assert.deepEqual(after.volumes,[]);refuse(after,'child');
job(after,'water','tie');assert.equal(sell(after),'osumi');
assert.deepEqual(E.beginning(after,'osumi'),water);
let s=M.initial();
M.speak(s,'osumi');assert.equal(sell(s),'osumi');
s=pages(s,'osumi','stay');
job(s,'water','tie');
assert.deepEqual(E.beginning(s,'osumi'),{id:'dango',who:['osumi'],earned:2});
assert.deepEqual(E.beginning(s,'child'),water);
refuse(s,'child');
s=pages(s,'home','table');
const initialBook=copy(s.emaki);
const legacy=copy(s);delete legacy.volumes;
assert.deepEqual(M.resume(legacy),s);
M.speak(s,'sue');candidates(s,['child']);
for(const id of ['osumi','sue','constructor','__proto__'])refuse(s,id);

// 同日でも、後から関わった源太の巻だけに紹介が残る。別の仕事を終えると候補が増える。
s=begin(s,'child');assert(E.choices(s).includes('share'));
s=pages(s,'share');assert.deepEqual(E.choices(s),[]);
assert(M.michi.step(s,'study','record'));
s=pages(s,'teach','shop');candidates(s,[]);
assert(M.next(s));job(s,'fish');candidates(s,['kuma','otaki']);
assert.deepEqual(E.beginning(s,'otaki'),{id:'fish',who:['kuma','otaki'],earned:6,tie:false});
assert(M.next(s));M.speak(s,'sue');assert(M.accept(s,'bell'));assert(M.take(s,'cat'));
s=begin(s,'otaki');assert(!E.choices(s).includes('share'));
s=pages(s,'work');assert.equal(sell(s),'otaki');
s=pages(s,'home','map');candidates(s,['kuma']);
assert.equal(M.locate(s),'child');
assert.deepEqual(s.volumes[0],initialBook);
assert.deepEqual(E.beginning(E.scene(s,initialBook[0]),'osumi'),{id:'dango',who:['osumi'],earned:2});
for(const edit of [
 raw=>raw.volumes={},
 raw=>raw.volumes[0].pop(),
 raw=>raw.volumes[0][1].action='share',
 raw=>raw.volumes[1][0].action='osumi',
 raw=>raw.volumes[1][0].action='kuma',
 raw=>raw.volumes[1][0].jobs=0,
 raw=>raw.volumes[1][1].market=0,
 raw=>raw.volumes[1][2].michi=0,
 raw=>raw.emaki[0].action='child',
 raw=>raw.emaki[0].action='sue',
 raw=>raw.emaki[0].jobs=1,
 raw=>raw.emaki=[],
 raw=>raw.volumes.reverse()
])invalid(s,edit);

// 仕事をせずに屋台だけで知り合った二人も、それぞれの巻に残せる。
const buyer=M.initial();
M.speak(buyer,'kinu');assert.equal(sell(buyer),'kinu');
pages(buyer,'kinu','work');M.speak(buyer,'boat');assert(M.next(buyer));
assert.equal(sell(buyer),'boat');pages(buyer,'home','map');
candidates(buyer,['boat']);
assert.deepEqual(E.beginning(buyer,'boat'),{id:'dango',who:['boat'],earned:2});
begin(buyer,'boat');

// 仕事の依頼主と届け先に重複があっても、一人につき生涯一巻まで。
let full=M.initial();
for(const id of ['water','fish','ice','bell','letter','proof']){
 job(full,id);assert(M.next(full));
}
const all=['child','osumi','kuma','otaki','boat','sue','shin','kinu','news'];
for(const [i,id] of all.entries()){
 full=i?begin(full,id):pages(full,id);
 full=pages(full,'stay');sell(full);
 full=pages(full,'home','table');
 candidates(full,all.slice(i+1));
 for(const used of all.slice(0,i+1))refuse(full,used);
 assert(M.next(full));
}
assert.equal(reload(full).volumes.length,8);
invalid(full,raw=>raw.volumes.push(copy(raw.emaki)));
console.log('PASS 絵巻の続巻。初対面の順、旧版・初巻の再読、先約の保持、異なる九人の九巻と履歴改変の拒否。');

// Exercise the same dialog dispatch as the game without exposing state setters in the browser.
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),roads=require('./roads.js');
const createUI=vm.runInNewContext(fs.readFileSync(path.join(__dirname,'emaki-ui.js'),'utf8')+'\ncreateEmakiUI',{Meet:M});
function harness(game){
 let here='',shown='',body='',going='';
 const ui=createUI({state:()=>game,label:id=>M.people[id].name,face:()=>'',place:id=>M.position(game,id),
  display:(id,title,html)=>{shown=id;body=html},draw:()=>{},sound:()=>{},
  nearby:id=>here===id,go:id=>{going=id},btn:(id,text)=>'<button data-op="'+id+'">'+text+'</button>'});
 const press=(cmd,arg)=>{assert(ui.act(cmd,arg,shown));assert(!body.includes('undefined'))};
 return {ui,press,body:()=>body,walk:id=>{here='';going='';press('turnpage');assert.equal(going,id);here=id;ui.arrive(id)}};
}
const write=M.initial();
job(write,'water','tie');
const screen=harness(write);
screen.press('emaki');
screen.press('inscribe','0@child');
screen.press('inscribe','1@work');assert.equal(write.emaki.length,1,'人から遠い');
screen.walk('child');screen.press('inscribe','1@work');
assert(!screen.ui.site());sell(write);
screen.walk('post');assert.match(screen.body(),/団子/);
screen.press('inscribe','2@teach');
const memory=screen.body().split('<p>')[1].split('</p>')[0];
screen.walk('child');screen.press('inscribe','3@map');screen.walk('post');
const original=screen.body().split('<p>')[1].split('</p>')[0];
screen.press('others');screen.press('volume','osumi');
assert.equal(write.volumes.length,1);
assert(M.next(write));job(write,'fish');
const restored=harness(reload(write));
restored.press('emaki');restored.press('archive','0@2');
assert(restored.body().includes(memory),'後の仕事で秋を書き換えない');
restored.press('archive','0@4');assert(restored.body().includes(original));
restored.press('shelf');restored.press('current');restored.walk('osumi');
restored.press('inscribe','1@stay');assert.match(restored.body(),/卵焼き/);
const pictures=new Set();
for(const final of ['shop','table','map','print']){
 const run=M.initial();job(run,'water','tie');pages(run,'child',final==='map'?'work':'stay');sell(run);pages(run,'teach',final);
 const game=harness(run),site=game.ui.site();
 assert(roads.inside(site));assert(roads.route({x:766,y:666},site).length);
 pictures.add(site.art);game.walk('post');assert(game.body().includes(site.alt));
}
assert.equal(pictures.size,4);
console.log('PASS 絵巻の訪問条件、別の仕事と続巻の後の再読、結末四種の挿絵と道順。');
