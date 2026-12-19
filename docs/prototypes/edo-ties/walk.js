'use strict';
(()=>{
 const $=id=>document.getElementById(id),field=$('field'),stage=$('stage'),world=$('world');
 const hero=$('hero'),avatar=hero.querySelector('i'),pad=$('pad'),stick=pad.querySelector('i');
 const destination=$('destination'),box=$('box'),talk=$('talk'),line=$('lead');
 const {people,spots,jobs,yatai:Y,michi:D}=Meet,ids=Object.keys(people);
 const cast=new Map(),anchors=new Map();
 const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
 const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
 const label=id=>id==='post'?book.site().name:id==='pin'?D.pin(game).name:id==='stall'?Y.place.name:(people[id]||spots[id]).name;
 const speaker=id=>id==='post'?book.site():id==='pin'?{...D.pin(game),where:'道標'}:Meet.position(game,id);
 const keys=new Set(),reduced=matchMedia('(prefers-reduced-motion:reduce)').matches;
 const origin=()=>({x:766,y:666});
 let game=Meet.initial(),player=origin(),sound=false,storeOK=true,baseline=null,saveError='';
 let pointer=null,axis={x:0,y:0},path=[],target='',near='',facing=0,walked=0,prev=0;
 let visitPath='',customer='';
 let lastTransform='',camX=0,camY=0,width=0,height=0,scale=1,shown='',noticeTimer,dirty=false;
 // Import once. The previous game must never overwrite or reinterpret this version's log.
 const storage='oh-edo-walk-5',legacy=['oh-edo-walk-4','oh-edo-walk-3','oh-edo-walk-2','oh-edo-walk-1'];
 try{
  baseline=localStorage.getItem(storage);
  const saved=JSON.parse(baseline??localStorage.getItem(legacy[0])??localStorage.getItem(legacy[1])??localStorage.getItem(legacy[2])??localStorage.getItem(legacy[3]));
  if(saved){
   game=Meet.resume(saved.state);
   if(saved.pos&&Number.isFinite(saved.pos.x)&&Number.isFinite(saved.pos.y)&&Roads.inside(saved.pos))player={x:saved.pos.x,y:saved.pos.y};
   sound=saved.sound===true;
  }
 }catch{
  storeOK=false;
  saveError='記録を開けません。この画面の中だけで遊べます。';
 }
 function memoryOnly(reason){
  storeOK=false;saveError=reason;
  if($('saveState'))$('saveState').textContent=reason;
  if(!document.hidden)setTimeout(()=>toast(reason,5800),0);
 }
 function save(){
  dirty=false;
  if(!storeOK)return;
  try{
   const raw=JSON.stringify({state:Meet.pack(game),pos:player,sound});
   if(raw===baseline)return;
   if(localStorage.getItem(storage)!==baseline){
    memoryOnly('別の画面に新しい記録があります。ここでの変更は保存されません。再読み込みで最新の記録に戻れます。');
    return;
   }
   localStorage.setItem(storage,raw);baseline=raw;
  }
  catch{
   memoryOnly('このブラウザでは、閉じると記録が消えます。');
  }
 }
 function chime(high=false){Oto.play(high?'win':'meet')}
 function wake(){if(sound&&!Oto.enabled())Oto.enable(true)}
 document.addEventListener('pointerdown',wake,true);
 document.addEventListener('keydown',wake,true);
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
 const unheard=()=>game.guest&&(game.guest.returning?!game.guest.heard:!game.met.includes(game.guest.id));
 function cartPicture(level){
  return '<i class="wagon wagon'+level+'" aria-hidden="true"></i>';
 }
 function drawCart(){
  const p=Y.place,el=document.createElement('button'),level=Y.level(game);
  el.className='resident vendor';el.tabIndex=-1;el.type='button';el.dataset.id='stall';
  el.setAttribute('aria-label','団子屋台を訪ねる');
  el.style.cssText='--size:144px;z-index:'+p.y;
  xy(el,p);
  el.innerHTML=cartPicture(level)+(Y.sale(game)?'':'<span class="call shopFlag" aria-hidden="true">団子</span>');
  world.append(el);cast.set('stall',el);anchors.set('stall',p);
 }
 function landmarks(){
  world.querySelector('.dojo-board')?.remove();
  world.querySelectorAll('.venture-sign').forEach(el=>el.remove());
  for(const v of Meet.ways.ventureSites(game)){
   const el=document.createElement('i'),name=document.createElement('b');
   el.className='venture-sign v-'+v.key+(v.legacy?' seal-'+v.legacy:'');
   el.setAttribute('aria-hidden','true');name.textContent=v.name;
   el.append(name,document.createElement('i'));
   if(v.turn){
    const mark=document.createElement('strong');mark.className='crest '+v.turn;
    mark.textContent=v.turn==='together'?'結':'競';el.append(mark);
   }
   xy(el,v);world.append(el);
  }
  const school=Meet.ways.profile(game).school;
  if(school){
   const sign=document.createElement('i');
   sign.className='dojo-board';sign.textContent=Meet.ways.schools[school].split('・')[1];
   sign.setAttribute('aria-hidden','true');
   xy(sign,{x:819,y:477});world.append(sign);
  }
  const site=book.site();
  if(site){
   const card=document.createElement('button');
   card.type='button';card.tabIndex=-1;card.dataset.id='post';
   card.className='resident message';
   card.setAttribute('aria-label',site.name+'を調べる');
   card.style.zIndex=site.y;
   card.innerHTML=site.give?book.art(4,true):'<i class="envelope"></i>';
   xy(card,site);world.append(card);cast.set('post',card);anchors.set('post',site);
  }
  world.querySelectorAll('.shop-print').forEach(el=>el.remove());
  if(D.done(game,'press')){
   const book=D.log(game,'press'),el=document.createElement('div');
   el.className='shop-print';el.innerHTML=life.painting(book[0]);
   xy(el,book[2]==='kuma'?{x:873,y:483}:{x:410,y:792});
   world.append(el);
  }
  const p=D.pin(game);
  if(!p)return;
  const el=document.createElement('button');
  el.type='button';el.className='resident survey-pin';el.tabIndex=-1;
  el.dataset.id='pin';el.setAttribute('aria-label',p.name+'を測る');
  el.style.zIndex=p.y;
  el.innerHTML='<i aria-hidden="true">測</i>';
  xy(el,p);world.append(el);anchors.set('pin',p);cast.set('pin',el);
 }
 function drawActor(id){
  cast.get(id)?.remove();
  const p=speaker(id),task=Meet.locate(game)===id;
  const visitor=game.guest?.id===id&&unheard();
  const joined=Meet.visit(game),linked=joined&&[joined.from,joined.to].includes(id);
  const ready=Meet.offers(game,id).length>0;
  const size=id==='cat'?77:spots[id]?66:id==='child'?76:id==='kuma'?96:88;
  const el=document.createElement('button');
  el.type='button';el.dataset.id=id;el.className='resident';el.tabIndex=-1;
  el.setAttribute('aria-label',label(id)+(spots[id]?'を調べる':'に話しかける'));
  el.style.cssText='--size:'+size+'px;--phase:'+(-.58*ids.indexOf(id))+'s;'+(people[id]?pose(id):'');
  xy(el,p);el.style.zIndex=Math.round(p.y);
  const route=life.at(id)[0],letter=book.target()===id,trade=ways.progress(id),venture=ways.ventureAt(id);
  const icon=task?'ここ！':visitor?'おーい！':letter?'文':trade?ways.short[trade]:venture?'縁':linked?'縁':route?life.short[route]:ready&&game.met.includes(id)?'！':'•••';
  const kind=task?'aim':visitor?'new':letter?'story':trade?'career':venture?'partner':linked?'partner':route?'career':icon==='！'?'new':'quiet';
  const sprite=spots[id]&&id!=='cat'?'<i class="parcel">'+(id==='paper'?'瓦版':'反物')+'</i>':'<i class="sprite"></i>';
  el.innerHTML=sprite+'<span class="call '+kind+'" aria-hidden="true">'+icon+'</span>';
  world.append(el);cast.set(id,el);anchors.set(id,{x:p.x,y:p.y});
 }
 function draw(){
  for(const el of cast.values())el.remove();
  cast.clear();anchors.clear();
  drawCart();landmarks();
  const linked=Meet.visit(game);
  $('thread')?.remove();
  if(linked){
   const [a,b]=[speaker(linked.from),speaker(linked.to)].sort((l,r)=>l.x-r.x);
   const thread=document.createElement('i');
   thread.id='thread';
   xy(thread,{x:a.x,y:Math.min(a.y,b.y)-115});
   thread.style.width=b.x-a.x+'px';
   world.append(thread);
  }
  for(const id of ids)if(Meet.known(game,id))drawActor(id);
  const task=Meet.locate(game);
  if(spots[task])drawActor(task);
  $('day').textContent=game.day+'日目';
  const oldCoins=parseInt($('coins').textContent,10);
  $('coins').textContent=game.coin+'文';
  if(!reduced&&oldCoins<game.coin)$('coins').animate(
   [{color:'#ffe2a0',scale:1.4},{color:'#fff9e7',scale:1}],{duration:610,easing:'ease-out'});
  field.classList.toggle('dusk',Meet.evening(game));
  const events=Object.values(Meet.ways.profile(game).runs).filter(r=>r.steps[0]==='crossroads');
  const event=events.at(-1);
  field.dataset.event=event?['rain','festival','market'][event.lot]:'';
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
   if(near)talk.innerHTML='<svg viewBox="0 0 26 26" aria-hidden="true"><path fill="#fff6d9" d="M3 4h20v15H12l-6 5v-5H3z"/><path stroke="#a33724" stroke-width="2.5" stroke-dasharray="2 2" d="M8 12h11"/></svg>'+label(near)+(near==='stall'?'へ':people[near]?'と話す':'を調べる');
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
 let poseFrame='',depth=-1;
 function paintPlayer(moving){
  hero.style.translate=player.x+'px '+player.y+'px';
  const z=Math.round(player.y)+1;
  if(z!==depth){depth=z;hero.style.zIndex=z}
  const frame=moving?[0,1,2,1][Math.floor(walked/15)%4]:1;
  const pos=(frame*50)+'% '+(facing*100/3)+'%';
  if(poseFrame!==pos){poseFrame=pos;avatar.style.backgroundPosition=pos}
 }
 // No permanent JS loop. A sleeping clock must not turn idle time into movement.
 let frameId=null,walking=false;
 function requestStep(){
  if(frameId!==null||box.open||document.hidden)return;
  if(!prev)prev=performance.now();
  frameId=requestAnimationFrame(tick);
 }
 function stop(){
  if(frameId!==null)cancelAnimationFrame(frameId);
  frameId=null;prev=0;walking=false;
  path=[];target='';visitPath='';destination.hidden=true;
  keys.clear();releasePad();paintPlayer(false);
  if(dirty)save();
 }
 function moveTo(point,id=''){
  if(box.open)return;
  stop();toast('');
  path=Roads.route(player,point);
  if(!path.length)return;
  target=id;destination.hidden=!!id;
  xy(destination,path.at(-1));
  requestStep();
 }
 function seek(id,route=''){
  const p=anchors.get(id);if(!p)return;
  if(box.open)closeBox();
  const stand=Roads.beside(player,p,[...anchors.values()]);
  moveTo(stand,id);visitPath=route;
 }
 function releasePad(){
  pointer=null;axis={x:0,y:0};stick.style.transform='';pad.classList.remove('pressed');
 }
 function steer(dx,dy){
  const d=Math.hypot(dx,dy),value=d<6?0:Math.min(1,d/31);
  axis={x:dx/(d||1)*value,y:dy/(d||1)*value};
  stick.style.transform='translate('+axis.x*25+'px,'+axis.y*25+'px)';
  if(value)requestStep();
 }
 function press(e){
  if(pointer||box.open||!e.isPrimary||e.button!==0)return;
  stop();toast('');
  const isPad=e.currentTarget===pad,rect=isPad&&pad.getBoundingClientRect();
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
   keys.add(direction);requestStep();
  }else if(!e.repeat){
   if(key==='escape'){stop();panel('menu')}
   if(key==='m')panel('map');
   if(key==='e'||((key===' '||key==='enter')&&e.target.tagName!=='BUTTON')){
    e.preventDefault();
    if(near)seek(near);else toast('人のそばで話せるよ。');
   }
  }
 });
 window.addEventListener('keyup',e=>keys.delete(directions[e.key.toLowerCase()]));
 window.addEventListener('blur',stop);
 document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()});
 window.addEventListener('pagehide',stop);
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
 function tick(time){
  frameId=null;
  if(box.open||document.hidden){stop();return}
  // Handle slow frames in short steps so the player can't skip an encounter.
  let elapsed=clamp((time-prev)/1000,0,path.length ? .8 : .14);prev=time;
  const duration=elapsed;
  let moved=false,reached='';
  while(elapsed>0&&!reached&&(keys.size||axis.x||axis.y||path.length)){
   const delta=Math.min(.05,elapsed);elapsed-=delta;
   const old=player;
   if(keys.size||axis.x||axis.y){
    const dx=keys.size?Number(keys.has('r'))-Number(keys.has('l')):axis.x;
    const dy=keys.size?Number(keys.has('d'))-Number(keys.has('u')):axis.y;
    const step=delta*178/Math.max(1,Math.hypot(dx,dy));
    player=Roads.move(old,dx*step,dy*step);
    if(dx||dy)facing=look(dx,dy);
   }else if(path.length)reached=follow(delta*(visitPath==='way-courier'?394:target&&(D.done(game,'survey')||visitPath.startsWith('way-'))?295:203));
   const d=distance(old,player);
   if(d>.001){
    if(Math.floor((walked+d)/34)!==Math.floor(walked/34)){
     Oto.play('step');
     if(!reduced){
      const puff=document.createElement('i');puff.className='puff';
      xy(puff,old);world.append(puff);
      puff.addEventListener('animationend',()=>puff.remove(),{once:true});
     }
    }
    walked+=d;dirty=true;moved=true;
    if(!game.guest&&!Meet.evening(game)){
     const id=Meet.encounter(game,player,Math.random(),target);
     if(id){
      drawActor(id);showArrival(id);save();
      // A passer-by may have just occupied the chosen stopping point.
      if(target&&distance(anchors.get(id),path.at(-1))<60){
       path=Roads.route(player,Roads.beside(player,anchors.get(target),[...anchors.values()]));
      }
     }
    }
   }
  }
  // Only the final position of a long frame needs to reach the DOM.
  const active=keys.size||axis.x||axis.y||path.length;
  if(moved)updateNear();
  if(moved||walking||reached){
   walking=!!active&&moved;
   paintPlayer(walking);
   camera(reduced||!walking?1:1-Math.exp(-duration*14));
  }
  if(!active||reached)prev=0;
  if(dirty&&(!active||!moved))save();
  if(reached)converse(reached);
  else if(active)requestStep();
 }

 const btn=(what,text,hint='',cls='')=>'<button class="'+cls+'" data-op="'+what+'">'+text+(hint?'<span>'+hint+'</span>':'')+'</button>';
 const nearby=id=>anchors.has(id)&&distance(player,anchors.get(id))<=92;
 const life=createMichiUI({state:()=>game,display,btn,face,go:seek,draw,sound:chime,label,nearby,place:speaker});
 const book=createEmakiUI({state:()=>game,display,btn,face,go:seek,draw,sound:chime,label,nearby,place:speaker});
 const ways=createWaysUI({state:()=>game,display,btn,face,go:seek,draw,label,nearby,place:speaker,prompt:book.prompt,sound:name=>Oto.play(name)});
 function display(id,title,body,speaking=false,back=false){
  box.dataset.view=id;
  box.classList.toggle('scroll',id==='scroll');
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
  const name=label(id),role=Meet.ways.companion(game,id).split('　')[0]||people[id]?.job||spots[id].where;
  display('talk',title||name+'<small>'+role+'</small>','<div class="say">'+face(id,'avatar')+'<p>'+text+'</p></div>'+buttons,true);
 }
 const pairNames=j=>people[j.from].name+'と'+people[j.to].name;
 function converse(id){
  if(!nearby(id))return;
  const route=visitPath;stop();
  if(id==='stall'){customer='';shop();return}
  if(id==='post'){book.arrive(id);return}
  if(id==='pin'){life.work('survey',id);return}
  if(spots[id]){
   if(Meet.locate(game)===id)say(id,spots[id].find,btn('take:'+id,spots[id].take,'','main'));
   return;
  }
  const first=!game.met.includes(id);
  const r=Meet.speak(game,id);
  if(!r)return;
  if(route.startsWith('pupil-')){ways.referral(route.slice(6),true);return}
  if(route.startsWith('ref-')){ways.referral(route.slice(4));return}
  if(route.startsWith('way-')){draw();ways.show(route.slice(4),id);return}
  if(route==='emaki'&&book.target()===id){draw();book.arrive(id);return}
  if(route&&life.at(id).includes(route)){draw();life.work(route,id);return}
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
  const returning=game.guest?.returning&&game.guest.id===id&&!Y.sale(game);
  if(returning)actions=btn('go:stall','団子を一本、作りに行く','›','main')+actions;
  actions+=book.at(id)+ways.at(id)+life.at(id).map(k=>life.sign(k,id)).join('');
  if(!actions)actions=btn('close','またね');
  say(id,returning&&r.options?'表通りで団子を一本頼むよ。仕事の話もあるんだ。':r.line,actions);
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
  const canOpen=!Y.owned(game)&&Y.cost(game)<=game.coin;
  const invite=Y.sale(game)&&!canOpen?'':btn('go:stall','夕暮れの団子屋へ',canOpen?'開店できる':Y.owned(game)?'商い':'手伝い');
  const tip=Meet.ways.tomorrow(game,h);
  say(id,Meet.reply(game,h),(tip?'<div class="venture-note">'+tip+'</div>':'')+book.prompt()+life.newWork(h.id)+btn('morning','翌朝へ','›','main')+invite+btn('close','夕暮れの町を歩く'),summary);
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
  const returning=ways.ventures().find(v=>v.mode==='return'||v.action==='crossroads');
  if(returning){
   toast(label(returning.at)+'「'+returning.title+'の件で、ちょいといいかい？」',4200);
  }else if(j){
   toast(j.study?(j.to==='osumi'?'茶屋で源太とお澄が芋粥を配っている。':'井戸端でお澄と源太が種芋を守っている。'):speaker(j.to).where+'で'+pairNames(j)+'が一緒に働いている。',4300);
  }else if(D.log(game,'study').length===3&&D.harvest(game)){
   toast('芋が掘れた。お澄と二つの畑を比べよう。',4000);
  }else if(last?.day===game.day-1){
   const to=jobs[last.id].to;
   toast(Meet.offers(game,to).length?label(to)+'が、またあんたに頼みたいって。':'新しい朝。今日は誰に会おう？',3200);
  }else {const v=ways.ventures().find(x=>x.mode==='start');
   toast(v?label(v.at)+'「たろう、新しい話があるんだ」':'風の気持ちいい朝だ。',v?4000:2600);
  }
 }
 const flavors=['桜','白','草'];
 const levelName=['屋台の手伝い','たろうの団子屋','評判の団子屋','花の名物屋台'];
 const replies={
  child:'三毛には内緒だよ。おいらの分！',osumi:'ほう、この一串には渋いお茶が合うね。',
  kuma:'塩っ辛い魚のあとに、こいつがいいんだ。',kinu:'この色合わせ、帯の柄にしようかね。',
  news:'一面に載せたい味だ。絵も描いとくよ。',otaki:'明日も市の帰りに寄らせてもらうよ。',
  shin:'よし、もうひとっ走りだ！',sue:'長屋の子らにも、今度持って帰るよ。',boat:'舟の上でひと息つくかね。'
 };
 let skewer=[];
 function ball(color){
  return '<i class="dumpling c'+color+'" aria-hidden="true"><b></b></i>';
 }
 function shopSummary(){
  const level=Y.level(game);
  const hint=level?'累計 '+Y.total(game)+'串':'開店資金 '+Y.cost(game)+'文';
  return btn('go:stall',cartPicture(level)+levelName[level],hint,'storeLink');
 }
 function acquire(){
  const pay=Y.cost(game);
  if(Y.owned(game))return '';
  return game.coin>=pay?btn('buy','自分の店を持つ',pay?pay+'文で開店':'二組の口利き') :
   '<p class="small cost">開店まであと'+(pay-game.coin)+'文　／　縁一組で10文引き</p>';
 }
 function confirmStall(){
  const pay=Y.cost(game);
  if(Y.owned(game)||game.coin<pay)return;
  const help=game.history.filter(h=>h.how==='tie').slice(0,2);
  const names=help.map(h=>pairNames(jobs[h.id])).join('、');
  const line=help.length?names+'が'+(20-pay)+'文出してくれる。':'初めての店は自分の稼ぎで。';
  display('confirm-stall','表通りで店を出す',
   '<div class="counter">'+cartPicture(1)+'<p>'+line+'<strong>手持ち '+game.coin+'文 → '+(game.coin-pay)+'文</strong></p></div>'+
   btn('purchase',pay?pay+'文払って開店':'口利きで開店','自分の店','main')+btn('stall','今はやめておく'),true);
 }
 function shop(title=''){
  if(shown!=='confirm-stall')skewer=[];
  const level=Y.level(game),o=Y.order(game,customer);
  if(!o){receipt(Y.sale(game),title||'本日の団子は売り切れ',true);return}
  const pay=level?(o.bonus?7:5)+(o.patron?1:0):2;
  const line=o.repeat?'おかわり':'ご注文';
  const order=o.colors.map(c=>flavors[c]).join('、');
  display('stall',(title||levelName[level])+'<small>一串 ＋'+pay+'文</small>',
   '<div class="order">'+face(o.who,'customer')+'<div><span>'+label(o.who)+'の'+line+'</span>'+
    '<div class="skewer" aria-label="注文　'+order+'" role="img">'+o.colors.map(ball).join('')+'</div></div>'+
    cartPicture(level||1)+'</div>'+
   '<div class="worktop"><div id="bamboo" class="skewer">'+skewer.map(ball).join('')+ball(3).repeat(3-skewer.length)+'</div>'+
    '<p id="guide" aria-live="polite">'+(skewer.length?'あと'+(3-skewer.length)+'つ':'左から順に、団子を選ぼう')+'</p></div>'+
   '<div class="flavors">'+flavors.map((f,i)=>btn('flavor:'+i,ball(i)+f)).join('')+'</div>'+acquire()+(Y.canPick(game)?btn('guestbook','得意先帳から客を呼ぶ','店主'):'')+(!D.log(game,'survey').length&&level===3?life.entry('survey'):''),true);
 }
 function guestbook(){
  if(!Y.canPick(game))return;
  const buyers=Y.clients(game);
  const guests=[...buyers,...game.met.filter(w=>!buyers.includes(w))].map(w=>{
   const note=buyers.includes(w)?'<small>布の得意先　'+(Y.order(game,w).patron?'＋1文':'明日から')+'</small>':'';
   return btn('patron:'+w,face(w)+'<div>'+label(w)+note+'</div>');
  }).join('');
  display('guestbook','今日の一串は誰に？','<div class="townsfolk">'+guests+'</div>'+btn('stall','注文に戻る'));
 }
 function addBall(n,button){
  const o=Y.order(game,customer);
  if(!o||skewer.length>=3)return;
  const next=o.colors[skewer.length];
  if(next!==n){
   $('guide').textContent='次は「'+flavors[next]+'」。もう一度！';
   if(!reduced)button.animate([{translate:'-4px'},{translate:'4px'},{translate:'0'}],{duration:160});
   Oto.play('miss');return;
  }
  skewer.push(n);Oto.play('dango',skewer.length-1);
  const slot=$('bamboo').children[skewer.length-1];
  slot.className='dumpling c'+n+' fresh';
  $('guide').textContent=skewer.length===3?'へい、お待ち！':'あと'+(3-skewer.length)+'つ';
  if(skewer.length<3)return;
  const level=Y.level(game),ticket=Y.serve(game,skewer,customer);
  if(!ticket)return;
  draw();
  // Commit before the flourish, even when the player closes the dialog immediately.
  const board=$('bamboo');
  for(const b of $('body').querySelectorAll('button'))b.disabled=true;
  setTimeout(()=>{
   if(!box.open||shown!=='stall'||board!==$('bamboo'))return;
   const moved=Y.level(game)>level;
   Oto.play(moved?'win':'coin');
   receipt(ticket,moved?levelName[Y.level(game)]+'になった！':'');
  },reduced?0:420);
 }
 function receipt(ticket,title,revisit=false){
  const id=ticket.who,level=Y.level(game);
  const next=Meet.offers(game,id)[0];
  const lead=game.active?directionsTo(Meet.locate(game)):next?btn('go:'+id,label(id)+'の頼みを聞く','›','main'):'';
  const end=Meet.evening(game)?btn('morning','翌朝へ','›','main'):'';
  const n=Y.total(game),more=level===1?'赤い暖簾まであと'+(2-n)+'串':level===2?'花の屋台まであと'+(4-n)+'串':level?'名物の三色団子　累計'+n+'串':'本日の手伝いはおしまい';
  const stamp=[ticket.earned>=7?'心付け2文':'',ticket.patron?'得意先の礼1文':''].filter(Boolean).join('・');
  const note=revisit?label(id)+'に本日分をお渡し済み。':replies[id];
  const heading=title||label(id)+'に一串　＋'+ticket.earned+'文';
  const detail=revisit?'':(title?'売上 '+ticket.earned+'文　':'')+stamp;
  display('stall',heading,
   '<div class="counter">'+cartPicture(level||1)+'<div><p>'+note+'</p><span class="small">'+more+(detail?'<br>'+detail:'')+'</span></div></div>'+
   book.prompt()+acquire()+(!D.log(game,'survey').length&&level===3?life.entry('survey'):'')+lead+end+(!lead&&!end?btn('close','町を歩く','›','main'):''),true);
 }
 function roster(){
  return ids.filter(id=>Meet.known(game,id));
 }
 function mapHtml(){
  const goal=Meet.locate(game),positions=Array.from(anchors.keys());
  const dot=(p,cls)=>'<i class="'+cls+'" style="left:'+(p.x*100/1536)+'%;top:'+(p.y*100/1024)+'%"></i>';
  const calls=['shin','news'].filter(w=>Meet.canInvite(game,w));
  const request=calls.length?'<div class="townsfolk">'+calls.map(w=>btn('invite:'+w,face(w)+label(w)+'を呼ぶ')).join('')+'</div>':'';
  return '<div id="chart" role="img" aria-label="町の絵図、現在地は'+district(player)+'">'+
   life.trace()+positions.map(id=>dot(anchors.get(id),goal===id||id==='pin'||id==='post'?'mark':'')).join('')+dot(player,'here')+'</div>'+
   '<p class="small">赤が現在地。会いたい人を選んで歩こう。</p>'+
   (unheard()?btn('go:'+game.guest.id,'呼んでいた'+label(game.guest.id)+'のところへ','›'):'')+
   (goal?btn('go:'+goal,'今の頼み　'+label(goal)+'へ','›','main'):'')+
   ways.hints()+ways.ventures().filter(v=>v.mode!=='continue').map(ways.ventureCard).join('')+book.hint()+life.hints()+request+
   '<div class="townsfolk">'+btn('go:stall',cartPicture(Y.level(game))+'<div>団子屋台<small>表通り　'+(Y.sale(game)?'済':Y.owned(game)?'商い':'手伝い')+'</small></div>')+roster().map(id=>btn('go:'+id,face(id)+'<div>'+label(id)+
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
  const built=Object.values(Meet.ways.profile(game).ventures);
  const connections=built.length?'<h2>町に残した仕事</h2><div class="venture-list">'+built.map(v=>
   '<div class="venture-note"><strong>'+v.name+'</strong>'+(v.friend?'　'+label(v.friend)+'の紹介':'')+(v.legacy==='cash'?'・稼ぎ＋2文':v.legacy==='give'?'・人助け＋2文':'')+'<div class="chain">'+btn('go:'+v.host,face(v.host)+label(v.host))+btn('go:'+v.partner,face(v.partner)+label(v.partner))+(v.pupil?btn('go:'+v.pupil,face(v.pupil)+label(v.pupil),v.turn==='together'?'共同':v.turn==='apart'?'独立':v.bond==='shareRoof'?'相棒':'好敵手'):'')+'</div></div>').join('')+'</div>':'';
  return header+shopSummary()+connections+(game.met.length?list:'<p>気になる人に声をかけよう。</p>')+current+log;
 }
 function panel(id){
  if(id==='menu'){
   display(id,'町を歩けば',
    btn('ledger','縁の帳面',game.met.length+'人')+btn('ways','身を立てる道','八つの生き方')+book.entry()+btn('map','町絵図','›')+
    (game.active?btn('cancel','頼みを返す'):!Meet.evening(game)?btn('rest','今日は休む','翌朝へ'):btn('morning','翌朝へ','›'))+
    btn('sound','足音と効果音',sound?'入':'切')+
    '<details><summary>遊び方</summary><p>道を押して歩き、人を押して話す。押したまま指を動かしても歩けます。町絵図からも人に会いに行けます。</p><p>PCは矢印・WASDで移動、E・スペースで会話、Mで町絵図、Escで開閉。</p><p>町の頼みは一日一件。「身を立てる道」の八つの役目はそれぞれ一日一回、掛け持ちできます。銭をもらうか、人を結ぶかは届け先で決めます。道で呼び止められたら、声の主を探してみましょう。</p><p>表通りの団子屋台は毎日一串。仕事の途中でも寄れます。自分の店を持つには20文。結んだ縁一組につき、10文ずつ助けてもらえます。</p></details>'+
    '<p id="saveState" role="status" class="small">'+(storeOK?'このブラウザに自動保存中。ほかの試作とは別の記録です。':saveError)+'</p>'+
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
 talk.onclick=()=>{if(near)seek(near)};
 $('tomorrow').onclick=morning;
 let outside=false;
 box.addEventListener('pointerdown',e=>outside=e.target===box);
 box.addEventListener('click',e=>{
  if(e.target===box&&outside)closeBox();
  const b=e.target.closest('[data-op]');
  if(!b||!b.isConnected||!box.open)return;
  const [cmd,id]=b.dataset.op.split(':');
  if(ways.act(cmd,id,shown)||book.act(cmd,id,shown)||life.act(cmd,id,shown))return;
  if(cmd==='search'&&shown==='paths'){
   closeBox();
   if(Meet.evening(game)){toast('明朝、井戸の小路で待ってみよう。');return}
   if(game.guest){seek(game.guest.id);return}
   const p=Meet.encounters.west;
   const side=player.x<p.x?-1:1;
   moveTo({x:p.x+side*(distance(player,p)<76?79:72),y:p.y});
  }
  else if(cmd==='invite'&&shown==='map'&&Meet.invite(game,id)){
   draw();seek(id);
  }
  else if(cmd==='guestbook'&&shown==='stall')guestbook();
  else if(cmd==='patron'&&shown==='guestbook'&&Y.order(game,id)){
   customer=id;shop();
  }
  else if(cmd==='close')closeBox();
  else if(cmd==='go')seek(id);
  else if(cmd==='accept')accepted(id);
  else if(cmd==='pay'||cmd==='tie')result(id,cmd);
  else if(cmd==='take'&&Meet.take(game,id)){
   const goal=Meet.locate(game);draw();chime();
   say(id,'次は'+label(goal)+'のところへ。',directionsTo(goal));
  }else if(cmd==='morning')morning();
  else if(cmd==='sound'){sound=Oto.enable(!sound);chime();save();b.querySelector('span').textContent=sound?'入':'切'}
  else if(cmd==='flavor'&&shown==='stall')addBall(+id,b);
  else if(cmd==='buy'&&shown==='stall')confirmStall();
  else if(cmd==='stall'&&['confirm-stall','guestbook'].includes(shown))shop();
  else if(cmd==='purchase'&&shown==='confirm-stall'&&Y.open(game)){
   draw();Oto.play('open');shop('たろうの店、開店！');
  }
  else if(cmd==='release'&&shown==='cancel'){Meet.release(game);draw();closeBox();toast('頼みを返した。')}
  else if(cmd==='clear'&&shown==='reset'){
   game=Meet.initial();player=origin();facing=0;closeBox();draw();resize();paintPlayer(false);
   toast(storeOK?'道を押して歩く　人を押して話す':saveError);
  }else panel(cmd);
 });
 box.addEventListener('cancel',e=>{e.preventDefault();closeBox()});
 window.addEventListener('resize',resize);
 if(!reduced)for(let i=0;i<16;i++){
  const leaf=document.createElement('i');
  leaf.style.cssText='left:'+((i*41)%115)+'%;animation-duration:'+(10+i%7)+'s;animation-delay:-'+(i*1.73)+'s';
  $('petals').append(leaf);
 }
 for(const [x,y] of [[115,102],[211,102],[353,213],[552,203],[711,204],[828,208],[1021,207],[846,494],[1092,493],[1265,493],[1380,490],[144,812],[523,805],[1059,795],[1191,791],[1355,799]]){
  const light=document.createElement('i');light.className='light';xy(light,{x,y});world.append(light);
 }
 for(let i=0;i<20;i++){
  const ripple=document.createElement('i');ripple.className='ripple';
  const x=(i*271)%1536;
  if(x<725||x>830){xy(ripple,{x,y:982+i*37%40});ripple.style.animationDelay=(-.79*i)+'s';world.append(ripple)}
 }
 hero.insertAdjacentHTML('beforeend','<b></b>');
 resize();draw();paintPlayer(false);
 if(!storeOK)toast(saveError,4200);
 else if(!game.met.length)toast('道を押して歩く　人を押して話す',5200);
})();
