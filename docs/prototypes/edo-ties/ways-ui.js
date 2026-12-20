'use strict';
// The player can enter through a conversation, the folded map, or the illustrated menu.
function createWaysUI({state,display,btn,face,go,draw,label,nearby,place,prompt,sound}){
 const W=Meet.ways;
 const tips={merchant:'塩と茶の相場',monk:'寺の鐘を鳴らす',ronin:'護衛か襲撃か',dojo:'流派を興す',
  courier:'町を駆ける',clerk:'蔵を預かる',evil:'袖の下',hero:'消えたお救い米'};
 const action={merchant:'問屋で商いをする',monk:'寺で鐘をつく',ronin:'峠の荷車を追う',dojo:'道場を開く',
  courier:'飛脚の便を受ける',clerk:'役所に仕える',evil:'菓子折りの話を聞く',hero:'悪代官の噂を聞く'};
 const atHost={otaki:'merchant',kinu:'monk',boat:'ronin',kuma:'dojo',osumi:'courier',sue:'clerk',child:'hero'};
 const stage=k=>W.stage(state(),k);
 const stats=()=>W.profile(state());
 const short={merchant:'商',monk:'鐘',ronin:'峠',dojo:'稽',courier:'走',clerk:'役',evil:'賄',hero:'訴'};
 const art=k=>'<i aria-hidden="true" class="role-art rpic'+W.keys.indexOf(k)+'"></i>';
 const banner=(k,text)=>'<div class="role-scene">'+art(k)+'<b>'+text+'</b></div>';
 const link=(k,text,hint='›')=>btn('calling:'+k,art(k)+'<b>'+text+'</b>',hint,'role-link');
 const track=(k,r)=>link(k,(r?r.title:W.names[k]),r?label(r.at):'›');
 function progress(id){
  const p=stats();
  return W.keys.find(k=>p.runs[k]&&stage(k)?.at===id);
 }
 const ventures=()=>['merchant','dojo','monk'].flatMap(k=>{
  const a=W.pupilOffer(state(),k),b=W.ventureOffer(state(),k);
  return [a,a&&b?.mode==='work'?null:b].filter(Boolean);
 });
 const ventureAt=id=>ventures().find(v=>v.at===id);
 const ventureHint=v=>v.mode==='pupil'?label(v.friend)+'の相談':v.mode==='return'?'あの日の続き':v.mode==='continue'?'続き':v.mode==='work'?'今日の仕事':'新しい相談';
 const ventureCard=v=>btn((v.mode==='pupil'?'pupil:':v.friend?'referral:':'calling:')+v.key,art(v.key)+'<div class="venture-copy"><b>'+v.title+'</b><small>'+label(v.at)+' · '+ventureHint(v)+'</small></div>','›','venture-card');
 function ventureList(){
  const options=ventures(),owned=stats().ventures;
  const rows=options.map(ventureCard).join('');
  const built=Object.values(owned).map(v=>'<div class="venture-note">'+v.name+'　'+label(v.host)+' × '+label(v.partner)+'</div>').join('');
  display('ventures','縁から広がる仕事','<div class="venture-list">'+(rows||'<p class="small">今日は新しい相談がありません。</p>')+built+'</div>'+btn('ways','生き方の一覧へ'),false,true);
 }
 function at(id){
  const offer=ventureAt(id);
  const ordinary=atOrdinary(id);
  // New opportunity is visible on the street through the who/where of the offer.
  return offer&&offer.mode!=='continue'?ventureCard(offer)+ordinary:ordinary;
 }
 function atOrdinary(id){
  const next=progress(id);
  if(id==='otaki'){
   const links=next?[track(next,stage(next))]:[];
   for(const k of ['merchant','evil']){
    if(k!==next&&stage(k)?.at===id)links.push(link(k,action[k]));
   }
   return links.join('');
  }
  if(next)return track(next,stage(next));
  const k=atHost[id];
  if(!k||stats().last[k]?.day===state().day)return '';
  if(k==='hero'||stage(k)?.at===id)return link(k,k==='dojo'&&stats().school?'門下生に稽古をつける':action[k]);
  return '';
 }
 function hints(){
  const p=stats();
  return W.keys.filter(k=>p.runs[k]&&stage(k)).map(k=>track(k,stage(k))).join('');
 }
 function shelf(){
  const s=state(),p=stats();
  const tiles=W.keys.map(k=>{
   const done=p.last[k]?.day===s.day;
   const offer=W.ventureOffer(s,k);
   const news=done?'済':p.runs[k]&&stage(k)?'続':k==='hero'&&stage(k)?'訴':offer?.mode==='start'?'縁':'';
   const hint=done?'本日はおしまい':news==='続'?label(stage(k).at)+'へ':k==='evil'&&!stage(k)?p.heat>=3?'詮議中':'仕官から':
    offer?offer.title:k==='hero'?'証拠 '+p.proof.length+'種':k==='dojo'&&p.school?W.schools[p.school].split('・')[1]:tips[k];
   return btn('calling:'+k,art(k)+'<strong>'+W.names[k]+'<small>'+hint+'</small></strong>'+(news?'<em>'+news+'</em>':''),'','role-tile');
  }).join('');
  const detail=p.heat?'疑い '+p.heat+'/3':s.day+'日目';
  display('ways','身を立てる道<small>'+detail+'</small>','<div class="role-grid">'+tiles+'</div>'+
   (ventures().length||Object.keys(p.ventures).length?btn('ventures','縁から広がる仕事',ventures().length?ventures().length+'件':'›','crafts'):'')+
   btn('paths','切り売り・版元・測量・試し畑','›','crafts'),false,true);
 }
 function proofStrip(p){
  return '<div class="proof-strip">'+Object.entries(W.evidence).map(([k,v])=>
   '<b class="'+(p.proof.includes(k)?'found':'')+'">'+(p.proof.includes(k)?'✓ ':'')+v+'</b>').join('')+'</div>';
 }
 function nextDay(){
  return state().active?btn('go:'+Meet.locate(state()),'先約を済ませる','›'):btn('morning','翌朝へ','›');
 }
 function dossier(){
  const p=stats(),lord=W.scandal(p).lord;
  const trails={books:[['clerk','蔵を調べる'],['merchant','おかみさんの帳簿を写す']],
   voice:[['monk','鐘を鳴らして話を聞く'],['courier','町の便を走る']],
   cargo:[['ronin','荷車を守る'],['courier','河岸の便を走る']]};
  const used=new Set();
  const leads=Object.entries(trails).map(([kind,items])=>{
   if(p.proof.includes(kind))return '';
   const row=items.find(([k])=>!used.has(k)&&stage(k)&&!p.runs[k]);
   if(!row)return '';
   used.add(row[0]);return link(row[0],row[1],W.evidence[kind]);
  }).join('');
  const buttons=stage('hero')?btn('gotoWay:hero','源太と策を練る','›','main'):leads+(leads?'':hints()+nextDay());
  display('dossier','消えたお救い米',banner('hero','悪代官退治')+proofStrip(p)+
   '<p>「'+lord+'が米を抜いたんだ。'+(stage('hero')?'証拠はそろったよ！':'証拠を二つ集めておくれ！')+'」</p>'+buttons+btn('ways','生き方の一覧へ'),false,true);
 }
 function locked(k){
  const p=stats(),last=p.last[k];
  if(last?.day===state().day){
   display('wayDone',W.names[k],banner(k,last.role)+'<p>今日の分はおしまい。また明日、別の仕事が待っている。</p>'+
    (k!=='hero'&&last.proof?link('hero','消えたお救い米','証拠 '+p.proof.length+'種'):'')+nextDay()+btn('ways','生き方の一覧へ'),false,true);return;
  }
  if(k==='hero'){dossier();return}
  if(k!=='evil')return;
  const wanted=p.heat>=3;
  const text=wanted?'疑いが深まり、役所の見回りが来た。帳簿を正すか、白洲で罪を明かそう。':'「お役人さまにだけ、特別なお菓子を」。まずは役所勤めか、悪代官退治で名を上げよう。';
  display('dossier','悪代官への道',banner(k,wanted?'詮議中':'山吹色の菓子')+'<p>'+text+'</p>'+
   link('clerk',wanted?'帳簿を正す':'役所に仕える',stage('clerk')?'›':'明日')+link('hero',wanted?'自分の罪も明かす':'悪代官を退治する')+btn('ways','生き方の一覧へ'),false,true);
 }
 function referral(k,pupil=false){
  const v=pupil?W.pupilOffer(state(),k):W.ventureOffer(state(),k);
  if(!v?.friend)return;
  if(!nearby(v.at)){go(v.at,(pupil?'pupil-':'ref-')+k);return}
  Meet.speak(state(),v.at);draw();
  const action=v.action;
  const text=pupil?(action==='crossroads'?'「急いで。あんたの力を借りたいんだ」':'「あんたが看板を出すのを見て、私も始めたいことができたんだ」'):action==='patron'?'「'+label(v.friend)+'から、あんたの話を聞いたよ。一緒にやってみないかい？」':'「'+label(v.friend)+'から相談だよ。あんたの看板を見て訪ねてきたんだ」';
  display('way',label(v.at),banner(k,v.title)+'<div class="way-play"><div class="say">'+face(v.friend,'avatar')+'<p>'+text+'</p></div>'+
   btn('chooseWay:'+k+'@'+state().ways.length+'@'+action,label(v.friend)+'の話を聞く','›','main')+btn('close','また今度')+'</div>',false,true);
 }
 function enter(k){
  if(!W.keys.includes(k))return;
  const r=stage(k);
  if(!r){locked(k);return}
  if(nearby(r.at)){
   Meet.speak(state(),r.at);draw();show(k,r.at);
  }else go(r.at,'way-'+k);
 }
 function show(k,id){
  const r=stage(k);
  if(!r||r.at!==id||!nearby(id))return;
  const lead=banner(k,r.title);
  const person=['meetPartner','takeContract','shareRoof','teamUp'].includes(r.options[0]?.id)?face(id,'avatar'):'';
  const options=r.options.map(o=>btn('chooseWay:'+k+'@'+state().ways.length+'@'+o.id,o.label,o.hint,'way-choice')).join('');
  display('way',W.names[k]+'<small>'+place(id).where+'・'+label(id)+'</small>',
   lead+'<div class="way-play">'+(person?'<div class="say">'+person:'')+'<p id="wayLine" role="status">'+r.text+'</p>'+(person?'</div>':'')+(r.html||'')+
   '<div class="way-options'+(r.options.every(o=>!o.hint&&o.label.length<=6)?' inline':'')+'">'+options+'</div></div>',false,true);
 }
 function finish(k,end,rec){
  const p=stats(),s=state();
  const tag=[rec.earned?'＋'+rec.earned+'文':'',rec.proof?W.evidence[rec.proof]+'を入手':'',p.heat?'疑い '+p.heat+'/3':''].filter(Boolean);
  let more='';
  if(rec.pupil||rec.turn){
   const id=p.ventures[k].pupil;
   more+='<div class="say">'+face(id,'avatar')+'<p>'+W.companion(s,id)+'</p></div>';
  }
  if(rec.legacy)more+='<div class="venture-note">'+(rec.legacy==='cash'?'金の印　以後の稼ぎ＋2文':'結びの印　以後の人助け＋2文')+'</div>';
  if(rec.venture?.friend)more+='<div class="venture-note">'+label(rec.venture.friend)+'「二日後、また相談に来るよ」</div>';
  if(rec.venture)more+='<div class="venture-note">'+p.ventures[k].name+'　町に看板が掛かった。</div>';
  if(k==='clerk'&&stage('evil'))more+=link('evil','菓子折りの誘い','悪代官');
  if(k!=='hero'&&(p.proof.length||p.heat)&&p.last.hero?.day!==s.day)
   more+=link('hero',stage('hero')?'白洲へ訴える':'消えたお救い米','証拠 '+p.proof.length+'種');
  if(k==='hero'&&stage('evil'))more+=link('evil','山吹屋からの誘い');
  if(k==='merchant'&&!Meet.yatai.owned(s)&&s.coin>=Meet.yatai.cost(s))more+=btn('go:stall','稼ぎで団子屋を開く','屋台へ');
  display('wayDone',W.names[k]+'<small>'+s.day+'日目</small>',banner(rec.action==='deal'?'evil':k,rec.role)+'<div class="way-play">'+
   (tag.length?'<strong class="way-reward">'+tag.join('　')+'</strong>':'')+'<p>'+end.line+'</p>'+
   more+prompt()+btn('close','町に戻って歩く','›','main')+btn('ways','ほかの生き方を見る','›')+'</div>',false,true);
 }
 function choose(data){
  const [k,num,id]=data.split('@'),s=state(),r=stage(k);
  if(!r||+num!==s.ways.length||!nearby(r.at))return;
  const o=r.options.find(o=>o.id===id);
  if(!o)return;
  if(k==='monk'&&['short','long'].includes(id))sound(id==='long'?'bellLong':'bellShort');
  if(o.miss){
   const message=document.getElementById('wayLine');
   message.textContent=id==='tryTown'?r.text+'　'+o.miss:o.miss;message.classList.add('retry');sound('miss');return;
  }
  const rec=W.step(s,k,id,r.at);
  if(!rec)return;
  draw();
  if(k==='dojo'||k==='ronin'||k==='hero'&&id.startsWith('win'))sound('bamboo');
  else if(['clerk','evil','hero'].includes(k))sound('seal');
  else if(rec.role)sound('coin');
  if(rec.role){finish(k,o.risk&&rec.lot<o.risk?o.bust:o.end,rec);return}
  const next=stage(k);
  if(next?.at===r.at)show(k,r.at);
  else enter(k);
 }
 function act(cmd,arg,shown){
  if(cmd==='ways')shelf();
  else if(cmd==='pupil'&&W.keys.includes(arg))referral(arg,true);
  else if(cmd==='referral'&&W.keys.includes(arg))referral(arg);
  else if(cmd==='ventures')ventureList();
  else if(cmd==='calling'&&W.keys.includes(arg)){
   if(arg==='hero'&&!stats().runs.hero&&stats().last.hero?.day!==state().day)dossier();
   else enter(arg);
  }else if(cmd==='gotoWay'&&shown==='dossier')enter(arg);
  else if(cmd==='chooseWay'&&shown==='way')choose(arg);
  else return false;
  return true;
 }
 return {act,at,hints,show,short,progress,referral,ventures,ventureAt,ventureCard};
}
