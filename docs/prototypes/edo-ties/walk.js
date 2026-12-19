'use strict';
(()=>{
 const $=id=>document.getElementById(id),field=$('field'),stage=$('stage'),world=$('world');
 const hero=$('hero'),avatar=hero.querySelector('i'),pad=$('pad'),stick=pad.querySelector('i');
 const destination=$('destination'),box=$('box'),talk=$('talk'),line=$('lead');
 const {people,spots,jobs}=Meet,ids=Object.keys(people);
 const cast=new Map(),anchors=new Map();
 const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
 const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
 const label=id=>(people[id]||spots[id]).name;
 const speaker=id=>Meet.position(game,id);
 const keys=new Set(),reduced=matchMedia('(prefers-reduced-motion:reduce)').matches;
 const origin=()=>({x:766,y:666});
 let game=Meet.initial(),player=origin(),sound=false,storeOK=true,audio=null,saveError='';
 let pointer=null,axis={x:0,y:0},path=[],target='',near='',facing=0,walked=0,prev=0;
 let lastTransform='',camX=0,camY=0,width=0,height=0,scale=1,shown='',noticeTimer,dirty=false;
 const storage='oh-edo-walk-1';
 try{
  const saved=JSON.parse(localStorage.getItem(storage));
  if(saved){
   game=Meet.resume(saved.state);
   if(saved.pos&&Number.isFinite(saved.pos.x)&&Number.isFinite(saved.pos.y)&&Roads.inside(saved.pos))player={x:saved.pos.x,y:saved.pos.y};
   sound=saved.sound===true;
  }
 }catch{
  storeOK=false;
  saveError='記録を開けません。この画面の中だけで遊べます。';
 }
 function save(){
  dirty=false;
  if(!storeOK)return;
  try{localStorage.setItem(storage,JSON.stringify({state:game,pos:player,sound}))}
  catch{
   storeOK=false;
   saveError='このブラウザでは、閉じると記録が消えます。';
  }
 }
 function chime(high=false){
  if(!sound)return;
  try{
   audio??=new AudioContext();
   if(audio.state==='suspended')audio.resume().catch(()=>{});
   const t=audio.currentTime;
   for(const [i,hz] of (high?[659,880,1108]:[554,659]).entries()){
    const osc=audio.createOscillator(),gain=audio.createGain(),at=t+i*.087;
    osc.type='sine';osc.frequency.value=hz;
    gain.gain.setValueAtTime(.045,at);gain.gain.exponentialRampToValueAtTime(.0001,at+.4);
    osc.connect(gain).connect(audio.destination);osc.start(at);osc.stop(at+.43);
   }
  }catch{sound=false}
 }
 function toast(text,ms=2600){
  clearTimeout(noticeTimer);$('hail').hidden=true;
  $('toast').textContent=text;$('toast').hidden=!text;
  if(text)noticeTimer=setTimeout(()=>$('toast').hidden=true,ms);
 }
 const pose=id=>'--col:'+(ids.indexOf(id)%3)*50+'%;--row:'+Math.floor(ids.indexOf(id)/3)*50+'%';
 const face=(id,cls='mini')=>people[id]?'<i aria-hidden="true" class="'+cls+'"><i class="face" style="'+pose(id)+'"></i></i>':'';
 const xy=(el,p)=>{el.style.left=p.x+'px';el.style.top=p.y+'px'};
 function district(p){
  if(p.y>790)return p.x<725?'茶屋':p.x>905?'船着き場':'大橋';
  if(p.y<355)return p.x<342?'神社前':p.x>925?'長屋':'表通り';
  if(p.y<591)return '小路';
  return p.x<700?'井戸端':p.x>845?'魚河岸':'辻の広場';
 }
 function drawActor(id){
  const p=speaker(id),task=Meet.locate(game)===id;
  const visitor=game.guest?.id===id&&!game.met.includes(id);
  const joined=Meet.visit(game),linked=joined&&[joined.from,joined.to].includes(id);
  const ready=Meet.offers(game,id).length>0;
  const size=id==='cat'?77:spots[id]?66:id==='child'?76:id==='kuma'?96:88;
  const el=document.createElement('button');
  el.type='button';el.dataset.id=id;el.className='resident';el.tabIndex=-1;
  el.setAttribute('aria-label',label(id)+(spots[id]?'を調べる':'に話しかける'));
  el.style.cssText='--size:'+size+'px;'+(people[id]?pose(id):'');
  xy(el,p);el.style.zIndex=Math.round(p.y);
  const icon=task?'ここ！':visitor?'おーい！':linked?'縁':ready&&game.met.includes(id)?'！':'•••';
  const kind=task?'aim':visitor?'new':linked?'partner':icon==='！'?'new':'quiet';
  const sprite=spots[id]&&id!=='cat'?'<i class="parcel">'+(id==='paper'?'瓦版':'反物')+'</i>':'<i class="sprite"></i>';
  el.innerHTML=sprite+'<span class="call '+kind+'" aria-hidden="true">'+icon+'</span>';
  world.append(el);cast.set(id,el);anchors.set(id,{x:p.x,y:p.y});
 }
 function draw(){
  for(const el of cast.values())el.remove();
  cast.clear();anchors.clear();
  for(const id of ids)if(Meet.known(game,id))drawActor(id);
  const task=Meet.locate(game);
  if(spots[task])drawActor(task);
  $('day').textContent=game.day+'日目';
  $('coins').textContent=game.coin+'文';
  field.classList.toggle('dusk',Meet.evening(game));
  $('tomorrow').hidden=!Meet.evening(game);
  line.hidden=!task;
  if(task){
   const text=speaker(task).where+'の'+label(task)+'へ';
   line.innerHTML=face(task)+text+'<em aria-hidden="true">›</em>';
   line.setAttribute('aria-label',text+'歩く');
  }
  near='';updateNear();save();
 }
 function updateNear(){
  let best='',limit=91;
  for(const [id,p] of anchors){
   const d=distance(player,p);
   if(d<limit){limit=d;best=id}
  }
  if(near!==best||(!best&&!talk.hidden)){
   near=best;talk.hidden=!near;
   if(near)talk.innerHTML='<svg viewBox="0 0 26 26" aria-hidden="true"><path fill="#fff6d9" d="M3 4h20v15H12l-6 5v-5H3z"/><path stroke="#a33724" stroke-width="2.5" stroke-dasharray="2 2" d="M8 12h11"/></svg>'+label(near)+(people[near]?'と話す':'を調べる');
  }
  const place=district(player);
  if($('place').textContent!==place)$('place').textContent=place;
 }
 function showArrival(id){
  if(!id)return;
  const el=cast.get(id),p=anchors.get(id);
  // The visitor comes in along the same street. The clickable position settles before play continues.
  if(!reduced){
   const vertical=['north','south'].includes(game.guest.at);
   const shift=(vertical?p.y>600:p.x>700)?65:-65;
   el.animate([{translate:vertical?'0 '+shift+'px':shift+'px 0',opacity:.15},{translate:'0 0',opacity:1}],{duration:480,easing:'ease-out'});
  }
  toast('',0);
  const call=$('hail');
  call.innerHTML=face(id)+label(id)+'「ちょいと！」　›';
  call.hidden=false;
  call.onclick=()=>seek(id);
  chime();
  noticeTimer=setTimeout(()=>call.hidden=true,4500);
 }
 function resize(){
  width=stage.clientWidth;height=stage.clientHeight;
  scale=Math.max(width/1536,height/1024,Math.min(1.34,Math.max(.78,width/420)),Math.min(1.54,width/980));
  camera(1);
 }
 function camera(factor){
  const speaking=box.open&&box.classList.contains('speaking');
  const sideways=height<=500&&width>=580;
  const up=speaking&&!sideways&&height-(1024-player.y)*scale>height-box.offsetHeight-40;
  if(speaking){
   box.classList.toggle('upper',up);
   box.classList.toggle('left',sideways&&player.x*scale>1536*scale-width*.47);
  }
  const focusX=speaking&&sideways?(box.classList.contains('left') ? .73 : .27):.5;
  const focusY=speaking&&!sideways&&!up?Math.min(height*.58,height-box.offsetHeight-46):height*.58;
  const x=clamp(width*focusX-player.x*scale,width-1536*scale,0);
  const y=clamp(focusY-player.y*scale,height-1024*scale,0);
  camX+=factor*(x-camX);camY+=factor*(y-camY);
  if(Math.abs(x-camX)<.06)camX=x;
  if(Math.abs(y-camY)<.06)camY=y;
  const transform='translate3d('+camX+'px,'+camY+'px,0) scale('+scale+')';
  if(transform!==lastTransform){lastTransform=transform;world.style.transform=transform}
  $('toast').classList.toggle('high',player.y*scale+camY>height-115);

 }
 function look(dx,dy){
  if(Math.abs(dx)>Math.abs(dy))return dx>0?1:3;
  return dy>0?0:2;
 }
 function paintPlayer(moving){
  xy(hero,player);hero.style.zIndex=Math.round(player.y)+1;
  const frame=moving?[0,1,2,1][Math.floor(walked/15)%4]:1;
  avatar.style.backgroundPosition=(frame*50)+'% '+(facing*100/3)+'%';
 }
 function stop(){
  path=[];target='';destination.hidden=true;
  keys.clear();releasePad();paintPlayer(false);
 }
 function moveTo(point,id=''){
  if(box.open)return;
  stop();toast('');
  path=Roads.route(player,point);
  if(!path.length)return;
  target=id;destination.hidden=!!id;
  xy(destination,path.at(-1));
 }
 function seek(id){
  const p=anchors.get(id);if(!p)return;
  if(box.open)closeBox();
  moveTo(Roads.beside(player,p,[...anchors.values()]),id);
 }
 function releasePad(){
  pointer=null;axis={x:0,y:0};stick.style.transform='';pad.classList.remove('pressed');
 }
 function steer(dx,dy){
  const d=Math.hypot(dx,dy),value=d<6?0:Math.min(1,d/31);
  axis={x:dx/(d||1)*value,y:dy/(d||1)*value};
  stick.style.transform='translate('+axis.x*25+'px,'+axis.y*25+'px)';
 }
 function press(e){
  if(pointer||box.open||!e.isPrimary||e.button!==0)return;
  stop();toast('');
  const isPad=e.currentTarget===pad,rect=pad.getBoundingClientRect();
  pointer={id:e.pointerId,x:isPad?rect.left+rect.width/2:e.clientX,y:isPad?rect.top+rect.height/2:e.clientY,
   idAtTap:e.target.closest('.resident')?.dataset.id,drag:isPad};
  e.currentTarget.setPointerCapture(e.pointerId);
  if(isPad){pad.classList.add('pressed');steer(e.clientX-pointer.x,e.clientY-pointer.y)}
 }
 function drag(e){
  if(!pointer||pointer.id!==e.pointerId)return;
  const dx=e.clientX-pointer.x,dy=e.clientY-pointer.y;
  if(!pointer.drag&&Math.hypot(dx,dy)>10){pointer.drag=true;pad.classList.add('pressed')}
  if(pointer.drag)steer(dx,dy);
 }
 function lift(e){
  if(!pointer||pointer.id!==e.pointerId)return;
  const last=pointer;releasePad();
  if(last.drag||e.type!=='pointerup')return;
  if(last.idAtTap)seek(last.idAtTap);
  else moveTo({x:(last.x-camX)/scale,y:(last.y-camY)/scale});
 }
 for(const el of [stage,pad]){
  el.addEventListener('pointerdown',press);el.addEventListener('pointermove',drag);
  for(const k of ['pointerup','pointercancel','lostpointercapture'])el.addEventListener(k,lift);
  el.addEventListener('contextmenu',e=>e.preventDefault());
 }
 stage.addEventListener('click',e=>{
  const id=e.target.closest('.resident')?.dataset.id;
  if(id&&e.detail===0)seek(id);
 });
 const directions={arrowleft:'l',a:'l',arrowright:'r',d:'r',w:'u',arrowup:'u',s:'d',arrowdown:'d'};
 window.addEventListener('keydown',e=>{
  if(box.open||e.ctrlKey||e.altKey||e.metaKey||e.isComposing)return;
  const key=e.key.toLowerCase(),direction=directions[key];
  if(direction){
   e.preventDefault();
   if(!keys.size){stop();toast('');stage.focus({preventScroll:true})}
   keys.add(direction);
  }else if(!e.repeat){
   if(key==='escape'){stop();panel('menu')}
   if(key==='m')panel('map');
   if(key==='e'||((key===' '||key==='enter')&&e.target.tagName!=='BUTTON')){
    e.preventDefault();
    if(near)converse(near);else toast('人のそばで話せるよ。');
   }
  }
 });
 window.addEventListener('keyup',e=>keys.delete(directions[e.key.toLowerCase()]));
 window.addEventListener('blur',()=>{stop();save()});
 document.addEventListener('visibilitychange',()=>{prev=0;if(document.hidden){stop();save()}});
 window.addEventListener('pagehide',save);
 function follow(step){
  let reached='';
  while(path.length&&step>0){
   const p=path[0],d=distance(player,p);
   if(d>.001){
    facing=look(p.x-player.x,p.y-player.y);
    const n=Math.min(d,step);
    player={x:player.x+(p.x-player.x)*n/d,y:player.y+(p.y-player.y)*n/d};
    step-=n;
    if(d-n>.001)break;
   }
   path.shift();
   if(!path.length){
    reached=target;target='';destination.hidden=true;
    if(reached){const end=anchors.get(reached);facing=look(end.x-player.x,end.y-player.y)}
   }
  }
  return reached;
 }
 let walking=false;
 function tick(time){
  // Handle slow frames in short steps so the player can't skip an encounter.
  let elapsed=prev?Math.min(path.length ? .8 : .14,(time-prev)/1000):0;prev=time;
  while(elapsed>0&&!box.open&&!document.hidden){
   const delta=Math.min(.05,elapsed);elapsed-=delta;
   let reached='';
   const old=player;
   if(keys.size||axis.x||axis.y){
    const dx=keys.size?Number(keys.has('r'))-Number(keys.has('l')):axis.x;
    const dy=keys.size?Number(keys.has('d'))-Number(keys.has('u')):axis.y;
    const step=delta*178/Math.max(1,Math.hypot(dx,dy));
    player=Roads.move(old,dx*step,dy*step);
    if(dx||dy)facing=look(dx,dy);
   }else if(path.length)reached=follow(delta*203);
   const d=distance(old,player);
   if(d>.001){
    walked+=d;dirty=true;
    if(!game.guest&&!Meet.evening(game)){
     const id=Meet.encounter(game,player,Math.random());
     if(id){
      drawActor(id);showArrival(id);save();
      // A passer-by may have just occupied the chosen stopping point.
      if(target&&distance(anchors.get(id),path.at(-1))<60){
       path=Roads.route(player,Roads.beside(player,anchors.get(target),[...anchors.values()]));
      }
     }
    }
    updateNear();
   }else if(dirty)save();
   if(d||walking||reached)paintPlayer(d>.001);
   if(d||walking||reached)camera(reduced||!d||reached?1:1-Math.exp(-delta*14));
   walking=d>.001;
   if(reached)converse(reached);
  }
  requestAnimationFrame(tick);
 }

 const btn=(what,text,hint='',cls='')=>'<button class="'+cls+'" data-op="'+what+'">'+text+(hint?'<span>'+hint+'</span>':'')+'</button>';
 function display(id,title,body,speaking=false,back=false){
  stop();toast('');shown=id;
  $('heading').innerHTML=title;
  $('body').innerHTML=body;
  $('back').hidden=!back;
  box.classList.toggle('speaking',speaking);
  if(!box.open)box.showModal();
  if(speaking)camera(1);
  box.scrollTop=0;$('close').focus({preventScroll:true});
 }
 function closeBox(){
  if(box.open)box.close();
  shown='';camera(1);stage.focus({preventScroll:true});
 }
 function say(id,text,buttons='',title=''){
  const name=label(id),role=people[id]?.job||spots[id].where;
  display('talk',title||name+'<small>'+role+'</small>','<div class="say">'+face(id,'avatar')+'<p>'+text+'</p></div>'+buttons,true);
 }
 const pairNames=j=>people[j.from].name+'と'+people[j.to].name;
 function converse(id){
  if(!anchors.has(id)||distance(player,anchors.get(id))>92)return;
  stop();
  if(spots[id]){
   if(Meet.locate(game)===id)say(id,spots[id].find,btn('take:'+id,spots[id].take,'','main'));
   return;
  }
  const first=!game.met.includes(id);
  const r=Meet.speak(game,id);
  if(!r)return;
  const j=r.finish;
  let actions='';
  if(j){
   actions=btn('pay:'+id,'自分の手間賃をもらう','＋'+j.reward+'文','main')+
    btn('tie:'+id,pairNames(j)+'を結ぶ','0文');
  }else if(r.options){
   actions=r.options.map((o,i)=>btn('accept:'+o.id,o.title,o.reward+'文 または縁',i===0?'main':'')).join('');
  }else if(game.active){
   const goal=Meet.locate(game);
   actions=btn('go:'+goal,speaker(goal).where+'の'+label(goal)+'へ歩く','›');
  }else if(!Meet.evening(game)){
   const lead=({osumi:'child',otaki:'kuma',kinu:'shin'})[id];
   if(lead&&Meet.known(game,lead)&&Meet.offers(game,lead).length)actions=btn('go:'+lead,label(lead)+'に会いに行く','›');
  }
  if(!actions)actions=btn('close','またね');
  say(id,r.line,actions);
  draw();if(first)chime();
 }
 function directionsTo(id){
  return btn('go:'+id,speaker(id).where+'の'+label(id)+'へ歩く','›','main')+btn('close','自分で探す');
 }
 function accepted(id){
  const job=jobs[id];
  if(!job||!Meet.accept(game,id))return;
  draw();chime();
  const goal=Meet.locate(game);
  const cue=job.via?job.ask:'まずは'+speaker(goal).where+'の'+label(goal)+'に声をかけておくれ。';
  say(job.from,cue,directionsTo(goal),'引き受けた　'+job.title);
 }
 function result(id,how){
  const h=Meet.settle(game,id,how);
  if(!h)return;
  const j=jobs[h.id],gift=h.how==='tie';
  draw();chime(true);
  const summary=gift?pairNames(j)+'に縁ができた':'手間賃　＋'+h.earned+'文';
  say(id,Meet.reply(game,h),btn('morning','翌朝へ','›','main')+btn('close','夕暮れの町を歩く'),summary);
 }
 function morning(){
  if(!Meet.next(game))return;
  const j=Meet.visit(game),last=game.history.at(-1);
  if(j&&distance(player,speaker(j.from))<61){
   const shop=speaker(j.to);
   player=Roads.beside(player,shop,roster().map(speaker));
   facing=look(shop.x-player.x,shop.y-player.y);
   paintPlayer(false);
  }
  closeBox();draw();chime();
  if(j){
   toast(speaker(j.to).where+'で'+pairNames(j)+'が一緒に働いている。',4300);
  }else if(last?.day===game.day-1){
   const to=jobs[last.id].to;
   toast(Meet.offers(game,to).length?label(to)+'が、またあんたに頼みたいって。':'新しい朝。今日は誰に会おう？',3200);
  }else toast('風の気持ちいい朝だ。');
 }
 function roster(){
  return ids.filter(id=>Meet.known(game,id));
 }
 function mapHtml(){
  const goal=Meet.locate(game),positions=Array.from(anchors.keys());
  const dot=(p,cls)=>'<i class="'+cls+'" style="left:'+(p.x*100/1536)+'%;top:'+(p.y*100/1024)+'%"></i>';
  return '<div id="chart" role="img" aria-label="町の絵図、現在地は'+district(player)+'">'+
   positions.map(id=>dot(anchors.get(id),goal===id?'mark':'')).join('')+dot(player,'here')+'</div>'+
   '<p class="small">赤が現在地。会いたい人を選んで歩こう。</p>'+
   (game.guest&&!game.met.includes(game.guest.id)?btn('go:'+game.guest.id,'呼んでいた'+label(game.guest.id)+'のところへ','›'):'')+
   (goal?btn('go:'+goal,'今の頼み　'+label(goal)+'へ','›','main'):'')+
   '<div class="townsfolk">'+roster().map(id=>btn('go:'+id,face(id)+'<div>'+label(id)+
    '<small>'+speaker(id).where+(Meet.offers(game,id).length?'　頼み':'')+'</small></div>')).join('')+'</div>';
 }
 function ledger(){
  const header='<h2>'+Meet.title(game)+'　たろう</h2>';
  const list='<div class="chain">'+game.met.map(id=>btn('go:'+id,face(id)+label(id))).join('')+'</div>';
  const current=game.active?'<h2>今の頼み</h2>'+btn('go:'+Meet.locate(game),jobs[game.active.id].title,'案内')+btn('cancel','頼みを返す'):'';
  const log=game.history.slice().reverse().map(h=>{
   const j=jobs[h.id],isPair=h.how==='tie';
   return '<section class="log">'+h.day+'日目　'+j.title+'<b>'+face(j.from)+label(j.from)+(isPair?' × ':' → ')+face(j.to)+label(j.to)+'</b>'+
    '<p class="small">'+(isPair?'二人で続ける縁':'手間賃 '+h.earned+'文')+'　'+Meet.reply(game,h)+'</p></section>';
  }).join('');
  return header+(game.met.length?list:'<p>気になる人に声をかけよう。</p>')+current+log;
 }
 function panel(id){
  if(id==='menu'){
   display(id,'町を歩けば',
    btn('ledger','縁の帳面',game.met.length+'人')+btn('map','町絵図','›')+
    (game.active?btn('cancel','頼みを返す'):!Meet.evening(game)?btn('rest','今日は休む','翌朝へ'):btn('morning','翌朝へ','›'))+
    btn('sound','出会いの音',sound?'入':'切')+
    '<details><summary>遊び方</summary><p>道を押して歩き、人を押して話す。押したまま指を動かしても歩けます。町絵図からも人に会いに行けます。</p><p>PCは矢印・WASDで移動、E・スペースで会話、Mで町絵図、Escで開閉。</p><p>一日一件。銭をもらうか、人を結ぶかは届け先で決めます。道で呼び止められたら、声の主を探してみましょう。</p></details>'+
    '<p class="small">'+(storeOK?'このブラウザに自動保存中。ほかの試作とは別の記録です。':saveError)+'</p>'+
    btn('reset','最初から遊ぶ','','danger')+'<p class="small">OH！EDO！　／　birdman studio</p>');
  }
  if(id==='ledger')display(id,'縁の帳面',ledger(),false,true);
  if(id==='map')display(id,'町絵図',mapHtml(),false,true);
  if(id==='rest')display(id,'ひと休み','<p>今日は仕事をせずに翌朝を迎える？</p>'+btn('morning','翌朝へ','›','main')+btn('close','まだ歩く'),false,true);
  if(id==='reset')display(id,'最初から遊ぶ','<p>この町歩きの記録を消して、一日目に戻りますか？</p>'+btn('close','続きから遊ぶ')+btn('clear','記録を消して始める','','danger'),false,true);
  if(id==='cancel'&&game.active)display(id,'頼みを返す','<p>「'+jobs[game.active.id].title+'」を返しますか？　拾った品も元に戻り、今日また引き受けられます。</p>'+btn('release','頼みを返す')+btn('close','続ける'),false,true);
 }
 $('close').onclick=closeBox;
 $('back').onclick=()=>panel('menu');
 $('menu').onclick=()=>panel('menu');
 $('atlas').onclick=()=>panel('map');
 line.onclick=()=>seek(Meet.locate(game));
 talk.onclick=()=>{if(near)converse(near)};
 $('tomorrow').onclick=morning;
 let outside=false;
 box.addEventListener('pointerdown',e=>outside=e.target===box);
 box.addEventListener('click',e=>{
  if(e.target===box&&outside)closeBox();
  const b=e.target.closest('[data-op]');
  if(!b||!b.isConnected||!box.open)return;
  const [cmd,id]=b.dataset.op.split(':');
  if(cmd==='close')closeBox();
  else if(cmd==='go')seek(id);
  else if(cmd==='accept')accepted(id);
  else if(cmd==='pay'||cmd==='tie')result(id,cmd);
  else if(cmd==='take'&&Meet.take(game,id)){
   const goal=Meet.locate(game);draw();chime();
   say(id,'次は'+label(goal)+'のところへ。',directionsTo(goal));
  }else if(cmd==='morning')morning();
  else if(cmd==='sound'){sound=!sound;chime();save();b.querySelector('span').textContent=sound?'入':'切'}
  else if(cmd==='release'&&shown==='cancel'){Meet.release(game);draw();closeBox();toast('頼みを返した。')}
  else if(cmd==='clear'&&shown==='reset'){
   game=Meet.initial();player=origin();facing=0;storeOK=true;closeBox();draw();resize();paintPlayer(false);toast('道を押して歩く　人を押して話す');
  }else panel(cmd);
 });
 box.addEventListener('cancel',e=>{e.preventDefault();closeBox()});
 window.addEventListener('resize',resize);
 for(let i=0;i<16;i++){
  const leaf=document.createElement('i');
  leaf.style.cssText='left:'+((i*41)%115)+'%;animation-duration:'+(10+i%7)+'s;animation-delay:-'+(i*1.73)+'s';
  $('petals').append(leaf);
 }
 hero.insertAdjacentHTML('beforeend','<b></b>');
 resize();draw();paintPlayer(false);
 if(!storeOK)toast(saveError,4200);
 else if(!game.met.length)toast('道を押して歩く　人を押して話す',5200);
 requestAnimationFrame(tick);
})();
