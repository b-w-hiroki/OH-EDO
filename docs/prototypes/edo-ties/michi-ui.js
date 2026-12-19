'use strict';
function createMichiUI({state,display,btn,face,go,draw,sound,label,nearby,place}){
 const D=Meet.michi,meta=D.routes;
 const log=k=>D.log(state(),k);
 const done=k=>D.done(state(),k);
 const next=k=>D.targets(state(),k);
 const artist=()=>log('press')[0];
 const subject=()=>D.prints[artist()];
 const plate=k=>k==='study'&&done(k)?log(k)[4]:k==='press'||k==='guide'?artist()||'child':k;
 const painting=(kind,cls='')=>'<i class="woodcut '+kind+' '+cls+'" aria-hidden="true"></i>';
 const banner=(kind,caption='')=>'<div class="picture">'+painting(kind)+(caption?'<b>'+caption+'</b>':'')+'</div>';
 const sign=(k,id,text=actionName(k,id))=>btn('path:'+k+'@'+id,painting(plate(k))+'<b>'+text+'</b>','›','path-link');
 const names={study:'試し畑の相談を聞く',cloth:'反物を切り売りする',press:'絵師を見つける',survey:'町の道を測る',guide:'絵入りの道中図を刷る'};
 const short={study:'芋',cloth:'商',press:'絵',survey:'測',guide:'図'};
 function actionName(k,id){
  const a=log(k),n=a.length;
  if(!n)return names[k];
  if(k==='study')return n===3?'収穫を比べる':n===4?'芋の使い道を決める':label(id)+'と苗を植える';
  if(k==='cloth'){
   const b=D.bolts[a[0]];
   return b.items[n-1]+'の布を渡す';
  }
  if(k==='press')return n===1?'下絵を見せてもらう':'ここで絵を売り出す';
  return id==='pin'?label('pin')+'を測る':'測った道を見せる';
 }
 const at=id=>D.potential(state(),id);
 function entry(k){
  const id=next(k)[0];
  if(!id)return '';
  if(k==='press'&&log(k).length===2)return btn('outlets','絵を置いてくれる店を探す','二軒');
  return sign(k,id);
 }
 function hints(){
  return D.keys.filter(k=>(log(k).length||k==='guide')&&next(k).length).map(entry).join('');
 }
 function newWork(job){
  const k=({water:'study',soup:'study',fish:'cloth',proof:'press',letter:'survey',ice:'survey'})[job];
  return k&&!log(k).length?entry(k):'';
 }
 function shelf(){
  const clue={
   study:['child','源太の水か、熊さんのあら汁をお澄へ'],
   cloth:['kuma','熊さんの鯛をお滝へ'],
   press:['news',Meet.known(state(),'news')?'橋の瓦版を拾う頼み':Meet.evening(state())?'明朝、井戸の小路へ':state().guest?'先に新六と顔を合わせよう':'井戸の小路で声を待つ'],
   survey:['boat','辰の氷か、新六の文を届ける']
  };
  let body='';
  for(const k of D.keys){
   if(!D.unlocked(state(),k)&&k==='guide')continue;
   const a=log(k),id=next(k)[0],ready=done(k);
   const [host,tip]=clue[k]||[];
   const who=ready?'':id||host;
   const waiting=k==='study'&&a.length===3&&!id;
   const note=waiting?'明朝、お澄と収穫比べ':ready?caption(k):id?(a.length===2&&k==='press'?'売り出す店を選ぶ':(id==='pin'?'':(k==='study'&&a.length&&a.length<3?'':label(id)+'　'))+actionName(k,id)):tip;
   const op=waiting?'harvest':ready?'view:'+k:id?'nextpath:'+k:Meet.known(state(),who)?'go:'+who:'search';
   body+=btn(op,painting(plate(k))+'<div>'+(ready?meta[k].role:meta[k].name)+'<small>'+note+'</small></div>',ready?'印':'›','entry'+(ready?' sealed':''));
  }
  return body;
 }
 function book(){
  display('paths','身を立てる道',shelf()+
   '<details><summary>江戸の人に学ぶ</summary><p>三井高利の越後屋は、欲しい長さだけ布を売った。蔦屋重三郎は、絵師の才を見つけて世に送り出した。伊能忠敬は家督を譲ってから測量に打ち込んだ。青木昆陽は魚商の家から学問に進み、甘藷を試作した。</p><p>時代の違う四人から着想した町の物語。どの道も、途中で別の道と行き来できる。</p></details>',false,true);
 }
 const route=()=>D.pins[log('survey')[0]];
 function trace(){
  if(!route())return '';
  const a=route();
  const start=Meet.people.boat;
  const points=[start,...Roads.route(start,a[0]),...Roads.route(a[0],a[1])];
  const line=points.map(p=>p.x+','+p.y).join(' ');
  return '<svg class="trace" viewBox="0 0 1536 1024" aria-hidden="true">'+
   '<polyline points="'+line+'" fill="none" stroke="#fff3c6" stroke-width="26"/>'+
   '<polyline points="'+line+'" fill="none" stroke="#b32d1d" stroke-dasharray="36 12" stroke-width="16"/>'+
   a.map((p,i)=>'<circle cx="'+p.x+'" cy="'+p.y+'" r="36" stroke="#733219" stroke-width="9" fill="'+(i+1<=log('survey').length?'#ffc349':'#fffcea')+'"/>').join('')+'</svg>';
 }
 function chart(illustrated=false){
  return '<div class="survey-map" role="img" aria-label="船着き場から'+route().map(p=>p.name).join('を通り')+'へ">'+trace()+
   (illustrated?painting(artist(),'inset'):'')+'</div>';
 }
 function caption(k){
  if(k==='study')return log(k)[4]==='share'?'茶屋で朝の芋粥':'井戸端で種芋の番';
  if(k==='cloth')return D.bolts[log(k)[0]].buyers.map(label).join('と')+'の得意先帳';
  if(k==='press')return label(artist())+'画「'+subject()+'」　'+Meet.people[log(k)[2]].where;
  if(k==='survey')return route().map(p=>p.name).join(' → ');
  return subject()+'の道中図';
 }
 function prize(k){
  const a=log(k);
  const text={
   study:a[4]==='share'?'これからは朝、源太がお澄と茶屋で芋粥を配る。ほかに約束のある日はそちらが先だ。':'これからは朝、お澄が源太と井戸端で種芋を守る。ほかに約束のある日はそちらが先だ。',
   cloth:'自分の屋台に顔なじみを呼べる。明日から、布を買った二人は一串にもう一文。',
   press:(a[2]==='osumi'?'お茶の客':'魚を買いに来た客')+'が絵を抱えて帰ったよ。朝の町絵図から飛脚か瓦版屋を呼べるよ。',
   survey:'辰が道を覚えた。明日からも使える絵図ができたよ。人や店への案内が速くなる。',
   guide:'旅人が絵を片手に歩きだす。自分で測った道と、見つけた絵師の一枚が、ひとつの本になった。'
  };
  return text[k];
 }
 function view(k,fresh=false){
  const art=k==='survey'||k==='guide'?chart(k==='guide'):banner(plate(k),k==='press'?subject():'');
  let buttons='';
  if(next('guide').length&&(k==='press'||k==='survey'))buttons=entry('guide');
  const dest=k==='study'?btn('go:'+(log(k)[4]==='share'?'osumi':'child'),'二人の仕事場へ','›'):k==='cloth'?btn('go:stall','団子屋台へ','›'):k==='guide'?btn('go:'+log('press')[2],'絵を置いた店へ','›'):btn('map','町絵図を開く','›');
  display('view',meta[k].role+(fresh?'になった！':''),art+
   '<div class="imprint"><b>'+caption(k)+'</b><p>'+prize(k)+'</p></div>'+buttons+dest+btn('close','町を歩く','','main'));
 }
 const choose=(key,id,action,text,hint='',cls='')=>btn('work:'+key+'@'+id+'@'+action,text,hint,cls);
 function cloth(id){
  const a=log('cloth'),b=D.bolts[a[0]];
  if(!a.length){
   const cuts=D.choices(state(),'cloth');
   display('work','お滝の反物　六尺',banner('cloth')+
    '<p>一人じゃ買えない六尺、どこで切る？　売上は店に、得意先はあんたに。</p>'+
    '<div class="fabric" aria-hidden="true">'+'<i></i>'.repeat(6)+'</div>'+
    cuts.map(op=>{
     const cut=D.bolts[op],n=cut.length;
     return choose('cloth',id,op,n+'尺と'+(6-n)+'尺に切る',cut.buyers.map(label).join('・'),'cut');
    }).join('')+(cuts.length===3?'<p class="small">熊さんの口利きで風呂敷の注文も入った。</p>':''));
   return;
  }
  const n=a.length===1?b.length:6-b.length;
  const line={child:'走ってもほどけない鉢巻がほしい！',kinu:'これで店に立つ日の前掛けを縫えるね。',osumi:'台所で使う手拭いが要るんだよ。',boat:'舟を漕ぐと、汗をかくんでな。',sue:'市の荷物を包みたくてね。',kuma:'これでびしっと頭を締めて店に出るぜ。'};
  display('work',label(id)+'の'+b.items[a.length-1],'<div class="say">'+face(id,'avatar')+'<p>'+line[id]+'</p></div>'+
   '<div class="fabric" aria-hidden="true">'+'<i></i>'.repeat(n)+'<i class="empty"></i>'.repeat(6-n)+'</div>'+
   choose('cloth',id,id,n+'尺を渡す',a.length+'人目','main'),true);
 }
 function outlets(){
  display('outlets','どの店で売り出す？',banner(artist(),subject())+'<p>'+label(artist())+'の初めての一枚。誰の目に留めたい？</p>'+
   ['kuma','osumi'].map(w=>sign('press',w,w==='kuma'?'魚屋で河岸の衆に':'茶屋で花見客に')).join(''));
 }
 function press(id){
  const a=log('press');
  if(!a.length){
   display('work','瓦版屋の見立て','<p>いい絵を描く二人がいる。最初の一枚、誰に任せる？</p>'+
    '<div class="prints">'+Object.entries(D.prints).map(([who,what])=>choose('press',id,who,painting(who)+'<b>'+label(who)+'</b><small>'+what+'</small>')).join('')+'</div>');
  }else if(a.length===1){
   display('work',label(id)+'の下絵',banner(id,subject())+'<p>'+(id==='child'?'熊さんの鯛が、舟より高く跳ねたんだ！':'三毛が花びらを追いかけてね。袖の柄にするつもりだったの。')+'</p>'+
    choose('press',id,'sketch','この絵を世に出そう','版元になる','main'));
  }else{
   const reaction=id==='kuma'?(artist()==='child'?'こいつは俺より鯛を知ってるな！':'魚を盗られそうだ。こいつはいいや！'):
    (artist()==='child'?'お茶を飲む手が止まるねえ。':'まあ、うちの茶屋まで描いてくれたの？');
   display('work',label(id)+'の店先',banner(artist(),subject())+'<p>'+reaction+'</p>'+
    choose('press',id,id,'ここに絵を飾る',Meet.people[id].where,'main')+btn('outlets','もう一軒も見てみる'));
  }
 }
 function survey(id){
  const a=log('survey');
  if(!a.length){
   const late=Meet.yatai.level(state())===3;
   display('work','辰の頼み　道を測る',banner('survey')+
    '<p>'+(late?'店も軌道に乗ったろ。今度は道を測ってみないかい？':'初めての客も迷わないよう、船着き場からの道を測ってくれ。')+'</p>'+
    choose('survey',id,'west','西へ　井戸から鳥居へ','二か所')+
    choose('survey',id,'east','東へ　橋から市へ','二か所'));
  }else if(a.length===1){
   display('work',label('pin'),chart()+'<p>金の印が今いる辻。白い印はどっち？</p>'+
    '<div class="directions">'+['北','東','南','西'].map((name,i)=>btn('bearing:'+i,name)).join('')+'</div>'+
    '<p id="bearingHint" class="small" role="status">絵図の上が北だよ。</p>');
  }else if(a.length===2){
   display('work',label('pin'),chart()+'<p>二つの印がつながった。'+(a[0]==='west'?'井戸から北へ、鳥居まで。':'橋から東へ、市の外れまで。')+'</p>'+
    choose('survey',id,'pin2','ここに道標を立てる','二本目','main'));
  }else{
   display('work','辰に絵図を渡す',chart()+'<p>いい道だ。こいつがあれば、降りた客に教えてやれる。</p>'+
    choose('survey',id,'boat','測った道を書き入れる','町絵図','main'));
  }
 }
 function waitForHarvest(){
  const rest=state().active?btn('go:'+Meet.locate(state()),'今の頼みに戻る','›'):
   Meet.evening(state())?btn('morning','翌朝へ','›','main'):btn('rest','今日は休む','翌朝へ');
  display('travel','二つの試し畑','<p>二か所に植えたよ。明朝、お澄のところで収穫を見比べよう。</p>'+rest+btn('close','町を歩く'),true);
 }
 function garden(id){
  const a=log('study'),g=D.harvest(state());
  const plant=(v,t,h)=>choose('study',id,v,t,h,'main');
  if(!a.length){
   display('work','お澄の相談　試し畑',banner('study')+
    '<p>米が足りない時に備えたいね。二つの畑に同じ数の苗を植えて、どれだけ粥を作れるか比べておくれ。</p>'+
    plant('record','芋の育ちを帳面に記す','二か所'));
  }else if(a.length<3){
   const text=id==='child'?'おいらが水をくむよ。井戸のそばに植えよう！':'表通りの裏に、少し土の空いたところがあるよ。';
   display('work',label(id)+'の畑','<div class="say">'+face(id,'avatar')+'<p>'+text+'</p></div>'+
    plant(id,'苗を植える',a.length+'か所目'),true);
  }else if(a.length===3&&g){
   const plot=(who,title,key)=>{
    const [large,small]=g[who];
    const roots='<i></i>'.repeat(large)+'<i class="tiny"></i>'.repeat(small);
    return btn('yield:'+key,'<b>'+title+'</b><div class="potatoes" aria-hidden="true">'+roots+'</div><small>大 '+large+'本　小 '+small+'本</small>');
   };
   display('work','お澄と収穫比べ',banner('harvest')+
    '<p>大きな芋なら二膳、小さな芋なら一膳。より多くの人に粥を出せるのは？</p>'+
    '<div class="prints harvest">'+plot('child','井戸端','well')+plot('sue','表通り','row')+'</div>'+
    '<p class="small" id="cropHint" role="status">畑を一つ選ぼう。</p>');
  }else if(a.length===4){
   display('work','町の備えを任された','<p>二つの畑で十三膳分だ。余った芋は、どうしようかね？</p>'+
    '<div class="prints">'+
    choose('study',id,'share',painting('share')+'<b>粥を配る</b><small>源太が茶屋へ</small>')+
    choose('study',id,'store',painting('store')+'<b>種芋を残す</b><small>お澄が井戸へ</small>')+'</div>');
  }
 }
 function work(k,id){
  if(!next(k).includes(id)||!nearby(id))return;
  if(k==='study')garden(id);
  if(k==='cloth')cloth(id);
  if(k==='press')press(id);
  if(k==='survey')survey(id);
  if(k==='guide')display('work','絵師と測り手の合作',chart(true)+'<p>'+label(artist())+'の「'+subject()+'」を表紙に、あんたの絵図を刷らせてくれ。</p>'+
   choose(k,id,'news','二人の名を入れて刷る','江戸道中図','main'));
 }
 function advance(k,id,action){
  if(!nearby(id)||!next(k).includes(id)||(next(k).length>1&&id!==action)||!D.step(state(),k,action))return;
  draw();sound(done(k));
  if(done(k)){view(k,true);return}
  if(k==='study'){
   if(log(k).length===1){
    display('travel','どちらから植える？',next(k).map(w=>sign(k,w)).join('')+btn('close','自分で歩く'),true);return;
   }
   if(log(k).length===3){waitForHarvest();return}
   if(log(k).length===4){garden(id);return}
  }
  if(k==='press'&&action==='sketch'){outlets();return}
  const dest=next(k)[0];
  const text=k==='study'?'もう一つの畑は'+label(dest)+'に頼もう。':k==='cloth'?(log(k).length===1?'二人に届けよう。まずは'+label(dest)+'の分だ。':'残りは'+label(dest)+'が待ってるよ。'):
   k==='press'?label(dest)+'の下絵を見に行こう。':dest==='pin'?label(dest)+'に印をつけよう。':'辰に絵図を届けよう。';
  display('travel',meta[k].name,'<p>'+text+'</p>'+btn('path:'+k+'@'+dest,place(dest).where+'の'+label(dest)+'へ','›','main')+btn('close','自分で歩く'),true);
 }
 function act(cmd,arg,shown){
  const [k,id,action]=(arg||'').split('@');
  if(cmd==='paths')book();
  else if(cmd==='harvest')waitForHarvest();
  else if(cmd==='yield'&&shown==='work'&&document.getElementById('cropHint')){
   if(D.winner(state())===arg)advance('study','osumi',arg);
   else{
    const h=D.harvest(state()),meals=([l,sm])=>2*l+sm;
    document.getElementById('cropHint').textContent='井戸端は'+meals(h.child)+'膳、表通りは'+meals(h.sue)+'膳。もう一度！';
    Oto.play('miss');
   }
  }
  else if(cmd==='view'&&done(k))view(k);
  else if(cmd==='outlets')outlets();
  else if(cmd==='nextpath')return act(log(k).length===2&&k==='press'?'outlets':'path',k+'@'+next(k)[0],shown);
  else if(cmd==='path'&&next(k).includes(id)){
   if(nearby(id)){if(Meet.people[id]){Meet.speak(state(),id);draw()}work(k,id)}
   else go(id,k);
  }else if(cmd==='work'&&shown==='work')advance(k,id,action);
  else if(cmd==='bearing'&&shown==='work'&&document.getElementById('bearingHint')){
   const west=log('survey')[0]==='west';
   if(+arg===(west?0:1))advance('survey','pin','pin1');
   else{
    document.getElementById('bearingHint').textContent=west?'印は真上。北の方角だ。':'印は右手。東の方角だ。';
    Oto.play('miss');
   }
  }else return false;
  return true;
 }
 return {at,act,work,sign,short,hints,newWork,trace,painting,artist,entry};
}
