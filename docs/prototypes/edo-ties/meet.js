'use strict';
// The same face can be a stranger, an introduction, a customer, or a partner.
const Meet=(()=>{
 const person=(name,job,x,y,where,first,again)=>({name,job,x,y,where,first,again});
 const people={
  child:person('源太','長屋の子',618,625,'井戸端','おいらの背じゃ、桶が重くてさ。','兄ちゃん、もう迷わずに来られたね！'),
  osumi:person('お澄','煮売り屋',484,900,'茶屋','井戸の源太、まだかねえ。','あんたの分、味見に取っといたよ。'),
  kuma:person('熊さん','魚屋',912,621,'魚屋','へい、今朝の鯛だ。どこへ卸そうか。','手つきが板についてきたな！'),
  kinu:person('きぬ','縫い物の師匠',1142,279,'長屋','針に糸が通るうちは、何でも縫うよ。','また来たね。そこの座布団へお座り。'),
  news:person('瓦版屋','町の聞き役',348,292,'神社前','おっと、風に一枚さらわれた！','あんたの話なら、裏を取ってから刷るよ。'),
  otaki:person('お滝','荷主',1224,620,'市の店先','魚は熊さん、舟は船頭さんに聞きな。','あんたなら帳面の中まで見せられるね。'),
  shin:person('新六','飛脚',886,872,'大橋','危ねえ！　文を落とすところだった。','その足、隣町でも通じるぜ。'),
  sue:person('おかみさん','長屋の世話人',684,282,'表通り','この辺で三毛を見なかったかい？','たろう、今日はいい顔してるね。'),
  boat:person('船頭の辰','渡し守',1022,870,'船着き場','次の風まで、ちいと間がある。','よう、今朝の潮の色、分かるかい。')
 };
 const spots={
  cat:{name:'三毛',where:'神社前',x:165,y:270,find:'三毛の首に、赤い鈴が揺れている。',take:'鈴をほどく'},
  paper:{name:'飛んだ瓦版',where:'大橋',x:774,y:735,find:'橋のたもとに一枚。魚の値が逆さまだ。',take:'瓦版を拾う'},
  silk:{name:'反物',where:'長屋の庭先',x:1359,y:270,find:'桜の下に、きぬの印の反物が干してある。',take:'畳んで包む'}
 };
 const encounters={
  west:{x:420,y:651,where:'井戸の小路'},east:{x:1070,y:665,where:'市の裏口'},
  north:{x:767,y:434,where:'表通りの路地'},south:{x:767,y:838,where:'橋のたもと'}
 };
 // Alternative commissions are unlocked by the way the preceding job was settled.
 const jobs={};
 function job(id,from,to,title,ask,reward,thanks,pact,requires=[],via=''){
  jobs[id]={id,from,to,title,ask,reward,thanks,pact,requires,via};
 }
 job('water','child','osumi','茶屋へ水を運ぶ','お澄さんに、井戸の水を届けてよ。',4,'いい水だね。明日もあんたに朝粥を頼みたいよ。','次からは源太と小桶で運ぶよ。あんたは店の口利きを頼むね。');
 job('fish','kuma','otaki','お滝に鯛を見せる','お滝に、こいつの値を聞いちゃくれねえか。',6,'鯛の目の見方を教えよう。明日も来な。','熊さんと直に値を決めるよ。次は舟の手配を頼むね。');
 job('soup','kuma','osumi','あら汁を売り込む','お澄に、あら汁を勧めてくれねえか。',3,'今夜の鍋は決まり。朝粥もあんたに任せたいね。','熊さんに鍋の分を頼めるね。次はお客を呼ぼう。');
 job('bell','sue','child','三毛の鈴を探す','神社の三毛から鈴を外して、源太に返しておくれ。',4,'その音だ！　井戸の手伝いも頼める？','おかみさんと三毛の世話をするよ。水汲みも一緒にね。',[],'cat');
 job('ice','boat','kuma','氷の着荷を知らせる','熊さんに、氷が届いたと一声頼む。',5,'これで鯛がもつ。あとで店に寄ってくれよ。','辰さんの舟に氷を積んでもらうよ。さて、鯛の売り先だ。');
 job('letter','shin','kinu','きぬに文を渡す','きぬさんに、娘さんからの文だ。',7,'娘が祭りに帰るのかい。明日は仕立てを手伝っておくれ。','次から新六さんが直接来るのね。着物の相談はあんたに頼むよ。');
 job('proof','news','kuma','瓦版の間違いを探す','橋に落ちた瓦版、魚の値を熊さんに確かめて！',5,'一尾一文じゃ大損だ。よく気づいたな！','刷る前に俺が確かめてやろう。あんたには魚を頼む。',[],'paper');
 job('porridge','osumi','kinu','朝粥を届ける','たろう、今朝も頼むよ。きぬさんに温かいうちにね。',8,'あんたが朝粥を？　針仕事にも興味はあるかい。','お澄ちゃんと器を返し合うよ。あんたには仕立てを頼もうね。',['water:pay','soup:pay']);
 job('banquet','osumi','sue','花見の席を取り持つ','仕込みに手が回るよ。おかみさんに花見の膳を勧めておくれ。',6,'長屋のみんなの分を予約するよ。','来年からはお澄さんと花見を開くよ。世話役はあんただ。',['water:tie','soup:tie']);
 job('judge','otaki','boat','一番舟の魚を選ぶ','鯛は目の澄んだやつだ。辰さんに一番舟を押さえてもらいな。',10,'お滝の目利きが来たな。いい舟を寄せとくぜ。','これからお滝の荷は俺が預かる。お前さんは河岸の顔だ。',['fish:pay']);
 job('berth','otaki','boat','空き舟を借り切る','魚の値はもう決まった。辰さんの空き舟で市を開こう。',7,'舟を丸ごと？　あんたも大きく出たな。','お滝と舟市を始めるぜ。差配を任せた。',['fish:tie']);
 job('sew','kinu','sue','晴れ着を仕立てる','庭の反物を畳んで、おかみさんに娘の袖丈を聞いてきて。',9,'この柄なら、目を閉じたってあの子だと分かるね。','きぬさんと縫い物の会を始めるよ。あんたが最初の弟子だ。',['letter','porridge'],'silk');
 job('fair','sue','otaki','長屋の市を開く','あんたの顔で、お滝に一軒分の店先を借りてくれないかい。',12,'あんたの初店だ。暖簾を大きく出しな！','長屋と市がつながった。明日から店の差配はあんただよ。',['banquet','sew']);
 job('loads','boat','sue','舟の荷を長屋へ回す','今度は大荷物だ。おかみさんに人足の手配を頼んでくれ。',11,'あんたの船荷なら、みんなで運ぶよ。','辰さんの舟と長屋で荷を回すよ。あんたが橋渡し役だ。',['judge','berth']);
 job('print','news','osumi','茶屋の評判を聞く','今度の一面は食べ歩きだ。お澄さんに売りを聞いてくれ。',6,'名物は井戸水で炊く朝粥だよ。','瓦版屋さんに献立を知らせるよ。これで客が増えるね。',['proof']);
 job('express','shin','otaki','隣町の注文を取る','隣町からの大口だ。お滝に納め日を聞いてきてくれ。',9,'隣町にまで名が通ったのかい。','新六の便を毎朝使うよ。あんたには次の市を任せたいね。',['letter']);
 const michi=(typeof module==='undefined'?createMichi:require('./michi.js'))();
 const yatai=(typeof module==='undefined'?createYatai:require('./yatai.js'))(people,jobs,michi);
 const emaki=(typeof module==='undefined'?createEmaki:require('./emaki.js'))(jobs,yatai,michi);
 const ways=(typeof module==='undefined'?createWays:require('./ways.js'))(people);
 const initial=()=>({day:1,coin:10,met:[],guest:null,active:null,history:[],market:[],michi:[],emaki:[],volumes:[],ways:[]});
 const evening=s=>s.history.at(-1)?.day===s.day;
 const known=(s,id)=>Object.hasOwn(people,id)&&(!['news','shin'].includes(id)||s.guest?.id===id||s.met.includes(id));
 // A pair that agreed yesterday meets at the customer's door today.
 const visits={
  osumi:[554,902],sue:[593,278],boat:[1114,868],otaki:[1148,618],
  child:[536,627],kinu:[1056,288],kuma:[995,619]
 };
 function visit(s){
  const h=s.history.find(h=>h.day===s.day-1&&h.how==='tie');
  return h?jobs[h.id]:michi.assembly(s);
 }
 function position(s,id){
  if(id==='stall')return yatai.place;
  const pair=visit(s);
  if(pair&&id===pair.from){
   const [x,y]=visits[pair.to];
   return {x,y,where:people[pair.to].where};
  }
  return s.guest?.id===id?encounters[s.guest.at]:people[id]||spots[id];
 }
 function locate(s){
  const j=jobs[s.active?.id];
  return j?(j.via&&!s.active.took?j.via:j.to):'';
 }
 function offers(s,who){
  if(!known(s,who)||s.active||evening(s))return [];
  return Object.values(jobs).filter(j=>j.from===who&&!s.history.some(h=>h.id===j.id)&&
   (!j.requires.length||j.requires.some(need=>{
    const [id,how]=need.split(':');
    return s.history.some(h=>h.id===id&&(!how||h.how===how));
   }))).sort((a,b)=>b.requires.length-a.requires.length);
 }
 function intro(s,id){
  return s.history.filter(h=>jobs[h.id].to===id).at(-1);
 }
 function title(s){
  const role=ways.profile(s).title;
  if(role)return role;
  if(michi.role(s))return michi.role(s);
  const record=s.history, ties=record.filter(h=>h.how==='tie').length;
  if(record.some(h=>h.id==='fair'))return '市の差配人';
  if(record.some(h=>h.id==='loads'))return '河岸の顔役';
  if(yatai.level(s)>=3)return '団子の名人';
  if(yatai.owned(s))return '団子屋の主';
  if(ties>=3)return '町の世話役';
  if(record.length>=3)return '御用聞き';
  return ties?'縁結び':record.length?'町の顔なじみ':'よそ者';
 }
 const remember=(s,id)=>{if(!s.met.includes(id))s.met.push(id)};
 // Walk into a crossing, once per morning. A passer-by waits for a conversation.
 function encounter(s,p,roll,destination=''){
  if(s.guest||evening(s))return;
  const at=Object.keys(encounters).find(key=>Math.hypot(p.x-encounters[key].x,p.y-encounters[key].y)<88);
  if(!at)return;
  const ids=(at==='south'||at==='east'?['shin','news']:['news','shin']).filter(id=>!s.met.includes(id));
  if(!ids.length){
   if((!s.history.length&&!s.market.length)||yatai.sale(s))return;
   const busy=[destination,jobs[s.active?.id]?.from,visit(s)?.from];
   const friends=['news','shin'].filter(id=>!busy.includes(id));
   if(!friends.length)return;
   const id=friends.length===1||roll<.5?friends[0]:friends[1];
   s.guest={id,at,returning:true,heard:false};
   return id;
  }
  const id=ids.length>1&&roll>=.7?ids[1]:ids[0];
  s.guest={id,at};
  return id;
 }
 // A publisher can arrange a meeting at the northern crossing before the day's chance encounter.
 function canInvite(s,id){
  if(!michi.done(s,'press')||s.guest||evening(s)||!['news','shin'].includes(id))return false;
  if(visit(s)?.from===id||jobs[s.active?.id]?.from===id)return false;
  return !s.met.includes(id)||!yatai.sale(s);
 }
 function invite(s,id){
  if(!canInvite(s,id))return false;
  s.guest={id,at:'north'};
  if(s.met.includes(id))Object.assign(s.guest,{returning:true,heard:false});
  return true;
 }
 function speak(s,id){
  if(!known(s,id))return;
  const p=people[id],first=!s.met.includes(id),h=intro(s,id),from=h&&people[jobs[h.id].from];
  remember(s,id);
  const job=jobs[s.active?.id];
  if(job&&locate(s)===id)return {line:people[job.from].name+'から？　'+({
   water:'ちょうど釜が空いたよ。明日からも頼めるかい？',fish:'こりゃ見事。毎朝こんな鯛が来るのかい？',
   soup:'そりゃいいねえ。毎朝、あらが要るよ。',bell:'おいらの鈴だ！　これからは誰に頼ろう？',
   letter:'娘の字だねえ。返事も出したいんだよ。',proof:'その瓦版、一文と十文が逆じゃねえか。',
   ice:'氷が来たか！　こいつで夕方まで鯛がもつぞ。',
   porridge:'まあ、まだ湯気が立ってる。縫いかけの袖を置くとしようかね。',
   banquet:'花見の膳かい。ひとつ、歯の弱い爺さまにも頼めるかね。',
   judge:'鯛なら明け六つだ。いい目をしたやつをよけとくかい？',
   berth:'舟を丸ごと市に？　面白え。両岸から客を呼べるぞ。',
   sew:'あの子の袖丈かい。去年より指二本ぶん伸びてるよ。',
   fair:'ちょうど角の一軒が空くよ。誰の暖簾を掛けようか？',
   loads:'舟の荷なら、うちの若い衆に声をかけよう。何人いるかね。',
   print:'名物？　そりゃあ井戸水で炊いた朝粥さ。ひと口どうだい。',
   express:'隣町の分まで？　明日の一番舟なら間に合うよ。'
  }[job.id]||'助かったよ。これからも頼りにしていいかい？'),finish:job};
  if(job&&job.from===id)return {line:position(s,locate(s)).where+'の'+(people[locate(s)]||spots[locate(s)]).name+'を頼んだよ。'};
  if(s.guest?.id===id&&s.guest.returning)s.guest.heard=true;
  const options=offers(s,id);
  if(options.length){
   let line=options.length===1?options[0].ask:id==='kuma'?p.first:'たろう、どっちの仕事を頼もうかね？';
   if(s.guest?.id===id&&first)line=p.first+'　'+line;
   if(h&&h.day<s.day&&options[0].requires.length===0)line=from.name+'の紹介だったね。'+line;
   if(id==='child'||id==='osumi'||id==='kuma')line=ways.memory(s,id,true)||line;
   return {line,options};
  }
  const today=s.history.at(-1);
  if(evening(s)&&jobs[today.id].from===id){
   const other=people[jobs[today.id].to];
   return {line:today.how==='tie'?'明日は'+other.where+'で'+other.name+'と一緒だ。ありがとよ！':'届けてくれたんだね。おかげで助かったよ。'};
  }
  if(s.guest?.id===id&&s.guest.returning){
   return {line:yatai.sale(s)?'次の一本も楽しみにしてるよ。':'表通りの団子が恋しくてね。一本作ってくれないかい？'};
  }
  if(s.guest?.id===id&&(job||evening(s))){
   const favor=id==='shin'?'文を一通、託したいんだ。':'瓦版を一枚、探してくれないか。';
   return {line:favor+'明日は'+p.where+'で待ってるよ。'};
  }
  const pair=visit(s);
  if(pair?.study&&[pair.from,pair.to].includes(id))return {line:pair.to==='osumi'?
   (id==='child'?'おいらも芋粥を運ぶよ。一杯ずつ、こぼさずにね。':'今朝も源太と芋粥を配ったよ。あんたのおかげだね。'):
   (id==='child'?'お澄さんと種芋の番だ。春が待ち遠しいなあ。':'ここに源太と種芋を取ってあるよ。次に植えるときの分さ。')};
  if(pair?.from===id)return {line:people[pair.to].name+'と一緒なら、もう大丈夫。お前さんのおかげだよ。'};
  const memory=(ways.profile(s).heat?ways.memory(s,id):'')||ways.ventureTalk(s,id)||ways.memory(s,id)||michi.memory(s,id);
  if(memory)return {line:memory};
  if(h)return {line:h.how==='tie'?from.name+'とは、もう二人でやれるよ。たろうのおかげだね。':from.name+'の使いで来た、たろうだね。'+p.again};
  const tip={osumi:'井戸の源太、桶を抱えて困っていたよ。',otaki:'熊さんが売り先を探していたよ。',kinu:'橋や路地で飛脚を見かけたら、声をかけておくれ。'};
  return {line:!job&&!evening(s)&&!s.history.some(h=>jobs[h.id].from===id)&&tip[id]|| (first?p.first:p.again)};
 }
 function accept(s,id){
  const j=jobs[id];
  if(!j||!s.met.includes(j.from)||!offers(s,j.from).includes(j))return false;
  s.active={id,took:false};
  return true;
 }
 function take(s,spot){
  if(!spots[spot]||locate(s)!==spot)return false;
  s.active.took=true;
  return true;
 }
 function settle(s,id,how){
  const j=jobs[s.active?.id];
  if(!j||id!==j.to||locate(s)!==id||!s.met.includes(id)||!['pay','tie'].includes(how))return false;
  const earned=how==='pay'?j.reward:0;
  const record={id:j.id,how,earned,day:s.day};
  s.coin+=earned;s.active=null;s.history.push(record);
  return record;
 }
 // An earlier errand may have already used the same introduction.
 function reply(s,h){
  const j=jobs[h.id],tie=h.how==='tie';
  const done=id=>s.history.some(item=>item.day<h.day&&item.id===id);
  if(['water','soup'].includes(h.id)&&done(tie?'banquet':'porridge')){
   return tie?people[j.from].name+'と明日から仕込みだね。花見のときも助かったよ。':'あんたのおかげで、あの朝粥の味を守れるよ。';
  }
  if(['letter','porridge'].includes(h.id)&&done('sew')){
   return tie?people[j.from].name+'に明日直接お礼を言うよ。':'あの晴れ着、娘によく似合ったよ。今日もありがとね。';
  }
  if(h.id==='bell'&&done('water'))return tie?'おかみさんと三毛の世話をするよ。':'あの時の水汲みも、今日の鈴も、ありがとね！';
  return tie?j.pact:j.thanks;
 }
 function release(s){
  if(!s.active)return false;
  s.active=null;
  return true;
 }
 function next(s){
  if(s.active)return false;
  s.day++;s.guest=null;return true;
 }
 const pack=s=>({...s,ways:ways.pack(s.ways||[])});
 // Only replay valid decisions from local storage. Never use saved labels or balances.
 function resume(raw){
  if(!raw||!Number.isSafeInteger(raw.day)||raw.day<1||raw.day>100000||!Array.isArray(raw.met)||!Array.isArray(raw.history))throw Error('歩みが読めません');
  const s=initial();
  for(const id of raw.met)if(Object.hasOwn(people,id))remember(s,id);
  for(const h of raw.history){
   if(!Number.isInteger(h.day)||h.day<s.day||h.day>raw.day||!Object.hasOwn(jobs,h.id))throw Error('記録にない日');
   s.day=h.day;
   const j=jobs[h.id];
   if(!accept(s,j.id))throw Error('記録にない仕事');
   if(j.via)take(s,j.via);
   if(!settle(s,j.to,h.how))throw Error('記録にない縁');
  }
  s.day=raw.day;
  if(raw.guest&&raw.guest.id!==visit(s)?.from&&['shin','news'].includes(raw.guest.id)&&Object.hasOwn(encounters,raw.guest.at))s.guest={id:raw.guest.id,at:raw.guest.at};
  ways.replay(s,raw.ways,raw.market);
  yatai.replay(s,raw.market);
  michi.replay(s,raw.michi);
  yatai.restoreTips(s);
  emaki.replay(s,raw.emaki,raw.volumes);
  if(s.guest&&raw.guest.returning===true&&s.met.includes(s.guest.id)){
   s.guest.returning=true;s.guest.heard=raw.guest.heard===true;
  }
  if(raw.active){
   if(!Object.hasOwn(jobs,raw.active.id)||!accept(s,raw.active.id))throw Error('先約の記録');
   if(raw.active.took===true)take(s,jobs[s.active.id].via);
  }
  return s;
 }
 return {people,spots,jobs,yatai,michi,emaki,ways,invite,canInvite,encounters,initial,known,evening,visit,reply,release,position,locate,offers,intro,title,encounter,speak,accept,take,settle,next,pack,resume};
})();
if(typeof module!=='undefined')module.exports=Meet;
