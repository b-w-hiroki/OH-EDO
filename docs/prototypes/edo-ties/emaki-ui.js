'use strict';
// Walk in the present, then open a page of one possible future. Only choices become ink.
function createEmakiUI({state,display,btn,face,go,draw,sound,label,nearby,place}){
 const {emaki:E,yatai:Y,michi:D}=Meet;
 const ages=['十八歳','三十歳','四十五歳','六十四歳','その後'];
 const captions=['春の約束','花火の晩','一本の傘','雪の縁側','町に残るもの'];
 const pictures=['桜の橋を江戸へ渡る、赤い鉢巻のたろう','夜店の提灯と打ち上げ花火を仰ぐたろう','秋雨の中、たろうが番傘を差し出す','雪の大橋を背に、白髪のたろうが茶をすする'];
 const ends={
  shop:{art:0,name:'暖簾',where:'表通り',x:903,y:285,alt:'弟子が店先に藍の暖簾を掛ける',give:'暖簾をなつに譲る'},
  table:{art:1,name:'長い食卓',where:'茶屋',x:345,y:896,alt:'近所の老若男女が大鍋の粥を囲む',give:'誰でも座れる膳を置く'},
  map:{art:2,name:'道中図',where:'大橋',x:766,y:913,alt:'道中図を開き橋を渡る旅人',give:'旅人に道中図を渡す'},
  print:{art:3,name:'錦絵',where:'神社前',x:90,y:284,alt:'店先に並ぶ三毛と鯛の絵を見上げる子どもたち',give:'子どもに絵を刷って配る'}
 };
 const tokens={water:'水桶',fish:'鯛',soup:'あら汁',ice:'氷',letter:'娘の文',proof:'瓦版',bell:'三毛の鈴',dango:'団子',
  porridge:'朝粥',banquet:'花見の膳',judge:'一番舟',berth:'舟市',sew:'晴れ着',fair:'長屋の市',loads:'船荷',print:'茶屋の評判',express:'隣町の注文'};
 const echoes={
  child:'「もう、肩車はいらないよ」',osumi:'「今日は店、早じまいにしたよ」',kuma:'「今夜の鯛は売らずにとっといた」',
  kinu:'「ほら、あんたの分も縫えたよ」',shin:'「今夜は走らずに済みそうだ」',sue:'「とびきりの席を取ったよ」',
  otaki:'「今夜くらい帳面は閉じようよ」',boat:'「川の真ん中で見ようぜ」',news:'「今夜は見る方に回るよ」'
 };
 // Give old friends their own lives between meetings.
 const summers={
  child:'源太が俺の肩を越した。今は見物の子を肩車して、空を指さしてる。',
  osumi:'お澄と橋で絵を描いた。弁当の底に焦げた卵焼き。「あんた、端っこが好きだろ」',
  kuma:'熊さんが鯛を焼いてくれた。絵の端に脂が染みた。「これも花火だ」って二人で笑った。',
  kinu:'俺の花火の絵を、きぬが帯に縫った。娘がその帯を締めて、孫の手を引いてきた。',
  shin:'新六が草鞋を脱いだ。橋に腰かけ、互いの足の豆を数えるうちに、最後の一発が上がった。',
  sue:'おかみさんが敷いた筵は、橋の一等席。毎年少しずつ長くなる。新しい店子の分だ。',
  otaki:'お滝と帳面の裏に花火を描いた。見習いの頃の赤字が、赤い火の粉に化けた。',
  boat:'辰の舟から描く花火は、上と下に二つ咲く。帰りは俺が櫓を握った。',
  news:'瓦版屋と一枚ずつ花火を描いた。二枚とも、真ん中に描いてあったのは隣の顔だ。'
 };
 const keepsakes={
  child:'源太が孫に、小さな桶を作ってやった。',osumi:'お澄の卵焼きは、今も端から売り切れる。',
  kuma:'熊さん直伝の鯛の焼き方が、河岸じゅうに広まった。',kinu:'きぬの縫った花火が、孫の帯にも咲いた。',
  shin:'新六の弟子が、走らずに橋の月を見ている。',sue:'おかみさんの筵は、もう橋の端まで届きそうだ。',
  otaki:'お滝の店の帳面には、毎年一枚、絵が挟まる。',boat:'辰に習った櫓の音。孫が漕いでも同じ音だ。',
  news:'あの日の二枚だけは、とうとう売りに出さなかった。'
 };
 const tasks={water:'水汲み',fish:'鯛の値踏み',soup:'あら汁の売り込み',bell:'鈴探し',ice:'氷の手配',letter:'文の配達',proof:'瓦版の見直し',
  porridge:'朝粥の配達',banquet:'花見の席の世話',judge:'魚の目利き',berth:'舟の手配',sew:'晴れ着の仕立て',fair:'市の切り盛り',loads:'船荷の差配',
  print:'聞き込み',express:'注文取り',dango:'団子を一串こしらえるの',cloth:'反物の商い',survey:'町の測量',press:'絵の出版',guide:'道中図作り',study:'芋作り',
  merchant:'行商',monk:'お寺の鐘つき',ronin:'街道の仕事',dojo:'道場の稽古',courier:'飛脚の仕事',clerk:'帳面の見直し',evil:'菓子折りの受け渡し',hero:'悪事の聞き込み'};
 const actions={stay:'舟を見送り、二人で花火を見る',work:'一人で舟に乗る',share:'三人で荷を分け、明日の舟へ',
  teach:'なつを弟子にする',home:'うちの長屋に迎える',mend:'なつと一緒に詫びに行く'};
 const log=()=>state().emaki;
 const friend=()=>log()[0]?.action;
 const ending=()=>ends[log()[3]?.action];
 const ready=()=>E.choices(state()).length>0;
 function site(){
  if(log().length===2&&ready())return {name:'雨宿りの文',where:'大橋',x:766,y:915};
  return ending();
 }
 function target(){
  return log().length===1||log().length===3?friend():site()?'post':'';
 }
 function art(k,mini=false,keepsake=ending()){
  const final=k===4,item=final?keepsake:null,i=final?item.art:k;
  const fx=final||mini?'':Array.from({length:k===2?22:10},(_,n)=>
   '<i style="left:'+((n*41)%103)+'%;animation-delay:-'+(n*.73)+'s"></i>').join('');
  return '<div class="scroll-art quadrant'+i+(final?' inheritance':'')+(mini?' vignette':'')+'" '+
   (mini?'aria-hidden="true"':'role="img" aria-label="'+(item?.alt||pictures[i])+'"')+'>'+fx+'</div>';
 }
 function entry(){
  const k=log().length;
  return btn('emaki',art(k,true)+'人生絵巻',k===4?ending().name:k===2&&!ready()?'ひと仕事':ages[k],'scroll-link');
 }
 function prompt(){
  const k=log().length;
  if(!k&&ready())return entry();
  return k===2&&ready()?travel():'';
 }
 function travel(){
  const k=log().length,id=target();
  if(!id)return '';
  const dest=id==='post'?(k===2?'大橋で文を拾う':site().where+'の'+site().name+'へ'):place(id).where+'の'+label(id)+'に会う';
  return btn('turnpage',dest,k===4?'後日談':ages[k],'main');
 }
 function hint(){
  const id=target();
  return id&&log().length<4?btn('turnpage','絵巻　'+(id==='post'?'大橋の文を拾う':label(id)+'に会う'),ages[log().length]):'';
 }
 function at(id){
  if(id===target())return btn('turnpage',art(log().length,true)+(log().length===1?'花火の約束':'あの春の手拭い'),ages[log().length],'scroll-link');
  const n=state().volumes.findIndex(p=>p[0].action===id);
  if(n<0&&!(id===friend()&&log().length===4))return '';
  const item=n<0?ending():ends[state().volumes[n][3].action];
  return btn(n<0?'current':'archive:'+n+'@0',art(4,true,item)+label(id)+'の巻',item.name,'scroll-link');
 }
 function decision(k,action){
  const text=k===0?face(action)+label(action)+'と約束する':k===3?ends[action].give:actions[action];
  const badge=action==='share'?'縁':action==='mend'?'再会':'';
  return btn('inscribe:'+k+'@'+action,text,badge,'inscribe');
 }
 function chapter(k,pages){
  const s=state(),[spring,summer,autumn,winter]=pages;
  const picked=pages[k]?.action,first=E.beginning(E.scene(s,spring),spring?.action);
  const name=spring&&label(spring.action),token=tokens[first?.id];
  if(k===0){
   if(!first)return '風呂敷ひとつで江戸へ来た。初めての仕事を、誰としよう。';
   const opening=first.role?'初めて「'+first.role+'」と呼ばれた日。'+(first.earned>0?'懐で'+first.earned+'文が鳴った。':''):
    first.tie?token+'が取り持った、'+first.who.map(label).join('と')+'の縁。':
    token+'で稼いだ最初の'+first.earned+'文。';
   return opening+(picked?name+'と赤い手拭いを半分ずつ。毎年、花火は一緒に見よう。':'「来年も、その先も、花火は一緒に見ようよ」');
  }
  if(k===1){
   if(!picked)return name+echoes[spring.action]+' そこへ旅商いの誘い。舟は今夜出る。';
   if(picked==='work')return '舟の上でひとり、花火を聞いた。'+name+'の分の団扇を、売れた荷の帳面にはさんだ。';
   if(picked==='share')return first.who.map(label).join('と')+'と俺。三人なら明日の舟でも間に合う。初めて三人で花火を見た。';
   return summers[spring.action];
  }
  if(k===2){
   const work=E.workSince(E.scene(s,autumn),summer);
   const voice='雨宿りの子が聞いた。「'+tasks[work]+'、あたしにもできる？」';
   const trade=work==='dango'?'団子作り':tasks[work];
   if(!picked)return voice+' 名は、なつ。'+(summer.action==='work'?'懐に、渡せずじまいの団扇がある。':'');
   if(picked==='mend')return 'なつに背を押され、十五年遅れの団扇を届けた。'+name+'の家の戸が、少し開いた。';
   if(picked==='home')return 'なつの箸を買った。'+trade+'から戻ると、戸を開ける前から「おかえり」が聞こえる。';
   return '「'+trade+'なら、まず見てな」なつに傘を預けた。師匠と呼ばれたのは、その日が初めてだ。';
  }
  if(k===3){
   const line=autumn.action==='mend'?'なつが、あの晩の団扇を持ってきた。裏に「また来年」の四文字。':
    autumn.action==='home'?'なつと暮らして十九年。今朝は小さな箸がもう一膳、食卓に並んだ。':
    '「師匠、今度は私が教える番だよ」なつの後ろに、緊張した顔が二つ。';
   const back=summer.action==='work'&&autumn.action!=='mend'?'渡せなかった団扇を、そっと開いた。':name+'と分けた手拭いは、もう薄桃色だ。';
   return line+(picked?'町に残すのは、'+ends[winter.action].name+'に決めた。':summer.action==='stay'?keepsakes[spring.action]:back);
  }
  const old=E.scene(s,winter);
  const way=E.legacy(old,winter.action);
  if(way){
   const name='「'+way.role+'」';
   const memory={
    merchant:'藍の暖簾の下で、なつが算盤を弾く。'+name+'だった俺と、指の癖までそっくりだ。',
    monk:'寺の鐘が鳴る。'+name+'の俺がいつも座った席に、なつが旅人の膳を置いた。',
    ronin:name+'の俺が歩いた道。なつの道中図には、雨宿りのできる軒が一つずつ描き込まれた。',
    dojo:'暖簾に染め抜かれた'+name+'の文字。道場の奥から、なつの号令と子どもらの足音が響く。',
    courier:name+'の俺が走った道を、若い飛脚が指でたどる。「この坂で、いつも月が出るんだよ」',
    clerk:name+'の俺が帳面に書き残した町。なつの錦絵には、あの日の一軒一軒に灯がともっていた。',
    evil:way.action==='return'?'菓子折りを突き返した日の錦絵だ。'+name+'の袖から、帳簿が少しのぞいている。':
     '錦絵の真ん中で、小判を抱えた'+name+'が笑う。子どもが指をさした。「たろうさんにそっくりだ」',
    hero:way.action==='deal'?'なつの錦絵には、空っぽの米蔵がある。戸の向こうで杯を交わすのは、'+name+'の俺だ。':'なつが刷った'+name+'の錦絵。悪事を訴えた町の衆が、俺よりずっと大きく描いてある。'
   };
   return memory[way.key];
  }
  const link=autumn.action==='mend'?'あの晩と同じ笑顔で、なつが':autumn.action==='teach'?'師匠になったなつが、':'家族になったなつが、';
  const farewell={
   table:(D.done(old,'study')?'あの畑の芋で炊いた粥。':'湯気の向こうに、空いた席がひとつ。')+'「おいでよ」'+link+'見知らぬ旅人を手招いた。',
   shop:(D.done(old,'cloth')?'得意先みんなの端切れで縫った暖簾。':Y.owned(old)?'団子屋の暖簾が風にはためいた。':'軒に真新しい暖簾が揺れる。')+'「お客さんだよ、たろうさん」今朝は俺が客だ。',
   map:(D.done(old,'guide')?'二人の名を入れて刷った道中図。':D.done(old,'survey')?'自分の足で測った道。':'旅商いで覚えた道。')+'初めて江戸へ来た若者が、地図の端に自分の故郷を描き足した。',
   print:(D.done(old,'press')?'あの「'+D.prints[D.log(old,'press')[0]]+'」が子どもたちの手に渡った。':'刷りたての紙を、子どもたちが広げた。')+'一人が裏に描いたのは、橋の上の俺たちだ。'
  };
  return farewell[winter.action];
 }
 function nextStep(){
  const s=state(),k=log().length;
  if(!k)return btn('go:'+(Meet.locate(s)||'child'),s.active?'引き受けた頼みへ':'源太を訪ねる','›','main')+btn('go:stall','屋台を手伝う','›');
  if(target())return travel();
  const goal=Meet.locate(s);
  const step=!Y.sale(s)?btn('go:stall','団子を一串作る','›','main'):goal?btn('go:'+goal,label(goal)+'のところへ','›','main'):
   btn('morning','翌朝へ','›','main');
  return '<p class="scroll-note">町でもうひと仕事すると、大橋に文が届く。</p>'+step+btn('close','自分で町を歩く');
 }
 function shelf(){
  const s=state(),k=log().length;
  const current=btn('current',art(k,true)+label(friend())+'の巻',k===4?'結び':ages[k],'scroll-link');
  const volumes=s.volumes.map((pages,n)=>{
   const item=ends[pages[3].action];
   return btn('archive:'+n+'@0',art(4,true,item)+label(pages[0].action)+'の巻',item.name,'scroll-link');
  }).reverse().join('');
  const more=E.candidates(s);
  const add=k<4?'':more.length?btn('others','もう一つの人生を描く',more.length+'人','main'):
   s.volumes.length<8?'<p class="small">新しい人と頼みや役目を果たすか、団子を売ると、別の一生も描ける。</p>':'';
  display('shelf','人生絵巻<small>全'+(s.volumes.length+1)+'巻</small>',current+add+volumes,false,true);
 }
 function others(){
  const s=state();
  const choices=E.candidates(s).map(id=>{
   const start=E.beginning(s,id);
   return btn('volume:'+id,face(id)+label(id)+'と約束する',start.role||tokens[start.id],'inscribe');
  }).join('');
  display('others','もう一つの人生','<p>あの春、誰と花火の約束をする？　町の暮らしと前の絵巻は残ります。</p>'+choices+btn('shelf','絵巻に戻る'),false,true);
 }
 function open(k=log().length,arrived=false,index=-1){
  const past=index!==-1,pages=past?state().volumes[index]:log();
  if(!pages)return;
  const len=pages.length,item=ends[pages[3]?.action];
  const page=n=>past?'archive:'+index+'@'+n:'readpage:'+n;
  if(!Number.isInteger(k)||k<0||k>len)return;
  if(k&&k===len&&!arrived&&!past)k--;
  const current=k===len&&k<4;
  const choices=current?E.choices(state()):[];
  const options=choices.map(action=>decision(k,action)).join('');
  let buttons=options;
  if(k===4)buttons=(past?btn('shelf','絵巻の一覧へ','›','main'):btn('close','この先も町を歩く','›','main')+
    (E.candidates(state()).length?btn('others','もう一つの人生を描く','›'):''))+btn(page(0),'春から読み返す');
  else if(past||k<len-1)buttons=btn(page(k+1),captions[k+1]+'へ',ages[k+1],'main');
  else if(!options)buttons=nextStep();
  const seal=k===4?item.name:ages[k];
  const earlier=k?btn(page(k-1),'‹　'+captions[k-1]+'を読み返す','','previous'):'';
  const tip=!k&&current?'<p class="scroll-note">町の暦はそのままに、たろうの一生を描く。</p>':'';
  const finale=k===4?'<p class="dedication">あの春、'+label(pages[0].action)+'と分けた手拭いを結んで。</p>':'';
  display('scroll','人生絵巻<small>たろう</small>',
   '<div class="leaf">'+art(k,false,item)+'<div class="inscription"><b>'+seal+'</b>'+captions[k]+'</div></div>'+
   '<div class="prose"><p>'+chapter(k,pages)+'</p>'+finale+buttons+tip+earlier+'</div>',false,true);
 }
 function arrive(id){
  if(!id||id!==target()||!nearby(id))return;
  sound();open(log().length,true);
 }
 function act(cmd,arg,shown){
  if(cmd==='emaki'){
   if(state().volumes.length||log().length===4)shelf();else open();
  }
  else if(cmd==='shelf')shelf();
  else if(cmd==='current'&&(shown==='shelf'||shown==='talk'))open();
  else if(cmd==='others'&&E.candidates(state()).length)others();
  else if(cmd==='volume'&&shown==='others'&&E.newVolume(state(),arg)){
   draw();sound(true);open(0);
  }
  else if(cmd==='archive'){
   const [i,k]=arg.split('@').map(Number);
   if(Number.isInteger(i)&&i>=0)open(k,false,i);
  }
  else if(cmd==='readpage'&&shown==='scroll')open(+arg);
  else if(cmd==='turnpage'){
   const id=target();
   if(id){if(nearby(id))arrive(id);else go(id,'emaki')}
  }else if(cmd==='inscribe'&&shown==='scroll'){
   const [n,action]=arg.split('@'),k=log().length;
   if(+n===k&&(!k||nearby(target()))&&E.step(state(),action)){
    draw();sound(true);open(k);
   }
  }else return false;
  return true;
 }
 return {act,at,arrive,entry,prompt,hint,site,target,art};
}
