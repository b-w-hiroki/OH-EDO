'use strict';
const $=id=>document.getElementById(id),E=Edo, N=Next, K=Object.keys;
const residents={...E.people,osumi:'煮売り屋のお澄',otaki:'荷主のお滝',isuke:'鳶の伊助',yakichi:'摺師の弥吉',shinroku:'隣町の飛脚・新六',kinu:'隣のきぬ',player:'自分'};
const npc=v=>K(residents).find(k=>residents[k]===v);
function portraitsOf(id){
 if(!id||!residents[id])return '';
 const style=portraits[id]?' style="background-image:url('+portraits[id]+')"':'';
 return '<span aria-hidden="true" class="face '+id+'"'+style+'></span>';
}
const faces=group=>group.map(who=>portraitsOf(npc(who))).join('');
const coin=n=>'<span class="amount"><i aria-hidden="true"></i>'+n+'文</span>';
const details=(label,body)=>'<details><summary>'+label+'</summary>'+body+'</details>';
const places={festival:'祭り明けの町',well:'井戸端',firehouse:'火消し小屋',market:'商店通り',nagaya:'長屋',ledger:'河岸',bridge:'大橋',full:'長屋の戸口',empty:'長屋の戸口'};
const district={watch:'firehouse',press:'market',trade:'market',care:'nagaya'};
// 判定済みの約束・当事者だけを絵にする。共同作業を選ぶ前に翌朝の籠は見せない。
function sceneArt(t,k,m){
 if(k==='a')return 'festival';
 if(k==='b')return 'well';
 if(k==='c')return 'market';
 if(k==='j'||k==='repair')return 'firehouse';
 if(k==='role'||k==='pick')return 'nagaya';
 if(k==='x')return district[m.r];
 if(k==='y'){
  const both=m.met&&m.people.includes(residents.osumi)&&m.people.includes(residents.otaki);
  return both?'ledger':district[m.r];
 }
 if(k==='z')return 'bridge';
 if(m.pair==='care+trade'){
  if(m.linked)return 'full';
  if(t.z==='away')return 'empty';
 }
 if(t.z==='away')return 'bridge';
 return district[m.r];
}
function onStage(t,k,m,art){
 const p=m?.p;
 if(['festival','ledger','bridge','full','empty'].includes(art))return [];
 if(k==='b')return ['源太'];
 if(k==='c')return [E.people[hearing||E.days7[t.b][2]]];
 if(k==='j')return ['火消し頭'];
 if(k==='repair')return [E.roles[E.offers(t.a,t.b,t.f)[t.c].r].peer];
 if(k==='role'){const v=E.resolve(t);return v.choices.map(r=>v.nominees[r].source)}
 if(k==='pick')return [E.resolve(t).source||'自分'];
 if(k==='x')return [m.caller];
 if(k==='y')return m.met?m.people:[m.people[0]];
 if(t.z==='repay'||(t.z==='stay'&&t.y==='late'))return [p.peer];
 if(t.z==='teach')return [residents.kinu];
 return m.linked||t.z==='agree'?m.people:[m.people[0]];
}
function illustration(t,k,m,caption='',compact=false){
 const art=sceneArt(t,k,m);
 const cast=onStage(t,k,m,art);
 const extra={full:'魚の入った籠と猫',empty:'空の籠をのぞく猫',ledger:'お澄とお滝が注文帳を囲む',bridge:'橋を渡る飛脚の新六',festival:'提灯の下で手招きするおかみさん'};
 const alt=places[art]+'、'+(extra[art]||cast.join('と'));
 const hud=compact?'':'<div class="hud"><span>'+days[k]+'日目<em></em>'+places[art]+'</span>'+coin(subtotal(t))+'</div>';
 return '<div class="scene"><div class="picture '+art+'" role="img" aria-label="'+alt+'"></div>'+
  (k==='a'?'<button class="catspot" data-do="trail" aria-label="絵の三毛を追う"><b aria-hidden="true">'+(gotBell(t)?'✓':'！')+'</b></button>':'')+
  (cast.length?'<div class="cast">'+faces(cast)+'</div>':'')+hud+caption+'</div>';
}
function speech(who,what){
 return '<div class="speech"><b>'+who+'</b><p>'+what+'</p></div>';
}
function consequence(t,m){
 if(m.linked)return m.witness;
 if(t.z==='away'&&t.y!=='late')return m.loss+'。';
 if(t.z==='agree')return '二人の初仕事は、明日。';
 if(t.z==='repay')return m.p.peer+'への借りを返した。';
 if(t.z==='stay')return (t.y==='late'?m.p.peer:m.people[0])+'からまた指名が来た。';
 return '借りを返し、次の朝市に誘われた。';
}
const names={calm:'いつもの朝',late:'荷船が遅れる',spare:'刷り場が空く'};
const start={a:'cleanup_street',b:'well_carry',f:'calm',c:'intro7'};
const routeA={...start,j:'keep',role:'care',pick:0,x:'trust',y:'bridge',z:'away'};
const routeB={...routeA,y:'self',z:'stay'};
const pivot={...start,j:'watch_stoves',repair:true,role:'watch',pick:2,x:'team',y:'bridge',z:'away'};
const merit={a:'cleanup_merchants',b:'well_queue',f:'calm',c:'market_limit',j:'watch_stoves',role:'care',pick:0,x:'work',y:'meet',z:'agree'};
const trade={a:'cleanup_merchants',b:'well_listen',f:'calm',c:'intro6',j:'keep',role:'trade',pick:2,x:'team',y:'bridge',z:'away'};
const spare={a:'cleanup_street',b:'well_carry',f:'spare',c:'chance',j:'keep',role:'press',pick:2,x:'team',y:'bridge',z:'teach'};
const leftOut={...start,j:'watch_stoves',repair:false,role:'watch',pick:0,x:'repay',y:'meet',z:'agree'};
const samples=[
 ['手仕事と引き継ぎ','自分で運ぶか、二人を結ぶか',routeB,routeA,'11日目まで同じです。12日目に一件の手間賃を取るか、二人に段取りを教えるかで、翌朝の自由が変わります。'],
 ['一手だけ変える','両方の人生で、隣町へ出る',{...routeB,z:'away'},routeA,'変えるのは12日目だけ。新六に会えるのは同じでも、元の長屋で魚を待つ人に違いが出ます。'],
 ['紹介と腕','同じ長屋の世話役へ',routeA,merit,'源太の紹介では、お澄が注文帳を預けに来ます。自分の配分の腕を認められた場合は、おかみさんから注文取りが届きます。'],
 ['本人と代役','同じ先約から、別の役目へ',routeA,pivot,'8日目まで同じです。お澄の頼みを自分で果たすか、代役に託して夜回りを引き受けるかを比べます。'],
 ['借りを返す','転身したあとに残る約束',pivot,leftOut,'火元を見て回るところは同じ。代役に支払うか、後日、自分の一日を使って借りを返すかで町に残るものが変わります。'],
 ['商い一筋','売れ残りを、誰が引き取るか',trade,{...trade,j:'watch_homes',repair:true,pick:0,x:'work',y:'meet',z:'agree'},'荷主との約束を自ら果たすと、お滝がおかみさんに口を利いてくれます。代役を出して戸別に回っても、市の差配人には就けます。'],
 ['運の使い方','同じ始まりから、違う出会いへ',routeA,spare,'6・7日目の働きは同じです。刷り場が空いた朝に、新しい仕事に乗ったときの違いを追います。']
];
const jumps=[
 ['源太の紹介を受けた朝','9日目。お澄との約束と夜回りの間で迷う。',{...start}],
 ['商い一筋で来た朝','9日目。掛けで預かった魚が売れ残った。',{a:trade.a,b:trade.b,f:'calm',c:'intro6'}],
 ['同じ町に巡る三つの朝','8日目。船と刷り場の事情を切り替える。',{a:start.a,b:start.b,f:'late'}],
 ['お澄が戸を叩く朝','11日目。帳面を預かって、荷主に会う。',{...start,j:'keep',role:'care',pick:0}]
];
let s={f:E.draw(Math.floor(Math.random()*10))},historyList=[],swatch=0,mem=[],hearing='';
const days={a:6,b:7,c:8,j:9,repair:9,role:10,pick:10,x:11,y:12,z:13,end:13};
function stage(t){
 for(const k of ['a','b','c','j'])if(t[k]===undefined)return k;
 if(t.j!=='keep'&&E.offers(t.a,t.b,t.f)[t.c].pledge&&t.repair===undefined)return 'repair';
 if(t.role===undefined&&E.resolve(t).choices.length>1)return 'role';
 for(const k of ['pick','x','y','z'])if(t[k]===undefined)return k;
 return 'end';
}
function money(x){return x>0?'＋'+x+'文':x<0?'−'+Math.abs(x)+'文':'手間賃なし'}
function line(title,str){return '<div class="stat"><b>'+title+'</b>'+str+'</div>'}
function why(str){return '<div class="why">'+str+'</div>'}
function voice(id,words,who){return '<div class="voice">'+portraitsOf(id)+'<div><div class="caption">'+(who||E.people[id])+'</div><p>「'+words+'」</p></div></div>'}
function btn(field,v,name,note='',flag='',face=''){
 // Cost, unmet promises and losses stay visible before the player commits.
 const extra=(field==='c'&&v.startsWith('market_'))||
  (field==='z'&&(v==='teach'||v==='stay'))||
  (field==='y'&&v==='bridge');
 return '<button data-field="'+field+'" data-value="'+v+'">'+portraitsOf(face)+'<span>'+(flag?'<span class="flag">'+flag+'</span>':'')+'<strong>'+name+'</strong>'+(note?'<small'+(extra?' class="explanation"':'')+'>'+note+'</small>':'')+'</span></button>';
}
const opt=x=>'<div class="opt">'+x+'</div>';
const button=(cmd,text,cls='mini')=>'<button class="'+cls+'" data-do="'+cmd+'">'+text+'</button>';
function subtotal(t){
 if(!t.c)return 10;if(!t.j)return 10+E.offers(t.a,t.b,t.f)[t.c].coin;
 return t.pick===undefined?E.resolve(t).purse:N.scene(t).balance;
}
const talk={
 fishmonger:['魚は鮮度だ。昼までに売り切るぜ！','屋台に卸せば、夕方に来る常連の分がなくなる。'],
 landlord:['並べない家の分、取っとくれよ。','先に並んだ客には、取り置きの訳を話さないとね。'],
 child:['おばちゃんの家、僕が案内できるよ。','配達に行くと、店の人手が一人減っちゃうね。'],
 firechief:['列をどけねえと、井戸へ走れねえぞ。','荷の置き場を借り直さなきゃな。'],
 newsman:['売り切れだって？　河岸で確かめよう。','裏を取る間に、朝売りが終わっちまうかもね。']
};
function listen(t=s){
 const k=hearing||E.days7[t.b][2];
 const leads=Object.values(E.offers(t.a,t.b,t.f)).filter(o=>o.pledge&&o.n===k);
 const faces=K(talk).map(n=>'<button data-do="hear-'+n+'" aria-pressed="'+(n===k)+
  '" aria-label="'+E.people[n]+'" title="'+E.people[n]+'">'+portraitsOf(n)+'</button>').join('');
 return '<div id="hear"><div class="neighbors" role="group" aria-label="立ち話の相手を選ぶ">'+faces+'</div>'+
 '<details><summary><b>'+E.people[k]+'</b>'+talk[k][0]+'</summary><p>'+talk[k][1]+'</p>'+
 leads.map(o=>line(o.source,o.why)).join('')+'</details></div>';
}
const marketNotes={market_share:'別の役目に就けば、熊さんが助けてくれる',market_fetch:'荷を運んで稼ぐ',market_limit:'一人に売る量を決める'};
const requests={trade:'この十籠、どこへ売る？',care:'取り置きは、どの家からにする？',watch:'屋台の場所と夜番、どうする？',press:'明日の一面、何を載せようか？'};
// 六日目の任意の寄り道。履歴に一緒に残すが、仕事・銭・抽選の入力には使わない。
const lanes={
 well:['井戸端',64,72,'桶のそばに、鈴の赤い糸が落ちてるよ。'],
 market:['商店通り',78,72,'魚より、鈴の音が気になるみたいだ。'],
 nagaya:['長屋',53,61,'三毛が縁の下を気にしてるよ。']
};
let street='',hint=false;
const gotBell=t=>t.tracks?.length===K(lanes).length;
function walk(t){
 const [name,x,y,line]=lanes[street];
 const seen=t.tracks||[],done=gotBell(t),found=seen.includes(street);
 const find='<button class="kitten '+(hint?'point':'')+'" style="left:'+x+'%;top:'+y+'%" data-do="catch-'+street+'" aria-label="三毛を見つけた"></button>';
 const toy=done?'<span class="kitten bell"></span>':found?'<span class="kitten leap"></span>':find;
 const text=done?'僕の鈴だ！　兄ちゃん、ありがとう！':found?line:'僕の鈴を持った三毛、どこかな？';
 return '<div class="chapter walk"><div class="scene"><div class="picture '+street+'"><span class="wanderer" style="background-image:url('+portraits.player+')"></span>'+toy+'</div>'+
  '<div class="hud"><span>寄り道<em></em>'+name+'</span><span>三毛　'+seen.length+' / 3</span></div>'+speech('源太',text)+'</div>'+
  '<div class="sheet"><h2>'+(done?'源太の鈴が戻った！':found?'次はどこへ？':'三毛を探そう')+'</h2>'+
  (done?voice('child','明日は井戸で待ってるよ。'):'<div class="lanes">'+K(lanes).map(id=>'<button data-do="lane-'+id+'" aria-pressed="'+(id===street)+'">'+(seen.includes(id)?'✓ ':'')+lanes[id][0]+'</button>').join('')+'</div>')+
  '<div class="pills">'+(!found?button('hint','ヒント'):'')+button('return','仕事に戻る','main')+'</div><p class="small explanation">日も銭も使わず、いつでも戻れます。</p></div></div>';
}
function wander(cmd,id){
 if(stage(s)!=='a')return;
 const seen=s.tracks||[];
 if(cmd==='trail')street=K(lanes).find(k=>!seen.includes(k))||'well';
 else if(!street)return;
 else if(cmd==='lane'&&K(lanes).includes(id))street=id;
 else if(cmd==='catch'&&id===street&&!seen.includes(id))s={...s,tracks:[...seen,id]};
 else if(cmd==='return')street='';
 else if(cmd!=='hint')return;
 hint=cmd==='hint';
 render();moveTop();
}


function view(t){
 const k=stage(t),o=t.c?E.offers(t.a,t.b,t.f)[t.c]:null,m=t.pick!==undefined?N.scene(t):null;
 const p=m?.p||((k==='pick'||k==='role')?E.resolve(t):null);
 let title='',body='',options='',caption='';
 if(k==='a'){
  caption=speech('おかみさん','たろう、誰の片づけを手伝う？');
  options=btn(k,'cleanup_street','道を空ける','','火消し頭','firechief')+
   btn(k,'cleanup_merchants','店じまい','','熊さん','fishmonger')+
   btn(k,'cleanup_lost','落とし物を返す','','瓦版屋','newsman');
 }else if(k==='b'){
  caption=speech('源太',(gotBell(t)?'昨日はありがと！　':'')+'家を空けられない人は、並べないよ。');
  options=btn(k,'well_carry','水を届ける','','源太','child')+
   btn(k,'well_queue','順番を決める','','おかみさん','landlord')+
   btn(k,'well_listen','話を聞く','','熊さん','fishmonger');
 }else if(k==='c'){
  title='魚は十籠、誰に回す？';
  const all=E.offers(t.a,t.b,t.f);
  let ties='',solo='';
  body=listen(t);
  for(const id of ['intro7','intro6','chance','market_share','market_fetch','market_limit']){
   const z=all[id];if(!z)continue;
   const from=id==='chance'?names[t.f]+(z.warm?'・代役4文':''):z.pledge?E.people[z.n]+'の紹介':'';
   const note=z.pledge?'明日　'+z.pledge.replace(/^明日[もの]/,''):marketNotes[id];
   if(z.pledge)ties+=btn(k,id,z.title,note,from,id==='chance'?npc(E.roles[z.r].peer):z.n);
   else solo+=btn(k,id,z.title,note,z.coin?money(z.coin):'');
  }
  body+='<div class="work" role="group" aria-label="仕事を探す">'+
   '<button data-do="show-ties" aria-controls="ties" aria-pressed="true">人の縁</button>'+
   '<button data-do="show-solo" aria-controls="solo" aria-pressed="false">自分の腕</button></div>'+
   '<div id="ties" class="opt">'+ties+'</div><div id="solo" class="opt" hidden>'+solo+'</div>';
 }else if(k==='j'||k==='repair'){
  const fee=o.warm?4:8,peer=E.roles[o.r].peer;
  if(k==='j'){
    caption=speech('火消し頭',o.pledge?'夜回りに出るなら、先約はどうする？':'人手が足りねえ。どこを頼める？');
    if(o.pledge)options+=btn(k,'keep','約束を自分で果たす',o.pledge,peer+'との先約',npc(peer));
    for(const [id,[label,r]] of Object.entries(E.jobs))options+=btn(k,id,label,'','夜回り・'+E.roles[r].key);
  }else{
    caption=speech(peer,'夜回りだって？　うちの頼みは？');
    body=line('先約',o.pledge)+line('夜回り',E.jobs[t.j][0]);
    options=btn(k,'yes','手代に引き継ぐ',o.warm?'口添えで代役代は半額。縁は残る。':'代役を頼み、縁を残す。','−'+fee+'文')+
     btn(k,'no','後日、自分で仕事を返す','返すまでこの分野の推薦と連名は保留。','支払いなし');
  }
 }else if(k==='role'){
  title='どちらの頼みを受ける？';
  body=why(p.follow);
  for(const r of p.choices){
   const v=E.resolve({...t,role:r});
   options+=btn(k,r,v.role,v.right+'。'+v.duty+'。',v.source+'の頼み',npc(v.source));
  }
 }else if(k==='pick'){
  title=p.full?p.role+'の初仕事':'町の寄り合いでひと言';
  if(p.full)caption=speech(p.source,requests[p.r]);
  body=p.full?'<p class="small">引き受けた責任　'+p.duty+'。</p>':'<p>どの案を推す？　決めるのは町の世話人だ。</p>';
  if(p.status==='debt')body+=why(p.follow);
  body+='<details class="explanation"><summary>'+(p.full?'声がかかった訳':'役目に就くには')+'</summary>'+
   (p.status!=='debt'?'<p>'+p.follow+'</p>':'')+'<p>'+p.reason+'</p>'+(p.joint?line(p.cosign+'との縁',p.joint.why):'')+'</details>';
  options=p.options.map((v,i)=>i===2?btn(k,i,v,p.joint.cost,p.cosign+'と連名',npc(p.cosign)):btn(k,i,v,E.resolve({...t,pick:i}).effect)).join('');
 }else if(k==='x'||k==='y'||k==='z'){
  const onlyTalk=()=>m.today.split('「').pop().replace('」','');
  if(k==='x'){
   title=m.caller+'が来た';
   body='<p class="shout">'+m.morning+'</p>';
   if(p.status==='kept')body+=details(p.peer+'からの伝言',m.clue);
   if(m.debt)body+=why(m.oldPromise);
  }else if(k==='y'){
   title=m.relation;
   caption=speech(m.people[m.met?1:0],onlyTalk());
   body='<div class="explanation">'+details('昨日のいきさつ',m.today.split('「')[0])+'</div>';
  }else{
   title=m.linked?'町は、もう動いていた':'隣町からの頼み';
   caption=speech('飛脚の新六',m.otherLine);
   body=(m.linked?'<p class="shout">'+m.witness+'</p>':'')+'<div class="explanation">'+details('昨日の返事',m.noon)+'</div>';
  }
  const choices=k==='x'?m.eleven:k==='y'?m.twelve:m.thirteen;
  options=choices.map(v=>{
   const label=money(v.money);
   if(v.id==='bridge')return btn(k,v.id,'二人に任せる',m.people.join('と')+'に段取りを伝える。',label);
   if(v.id==='self')return btn(k,v.id,v.title,'明日の朝も自分で働く。',label);
   if(v.id==='away')return btn(k,v.id,'新六と隣町へ',m.linked||t.y==='late'?'今の仕事は空けられる。':m.loss+'。',label);
   if(v.id==='teach')return btn(k,v.id,'隣の家にも教える','もう一人に仕事が伝わる。',label);
   if(v.id==='stay')return btn(k,v.id,v.title,'隣町の頼みは断る。',label);
   if(v.id==='trust')return btn(k,v.id,v.title,v.note.replace('今日は手間賃なし。',''),label,npc(p.peer));
   if(v.id==='work')return btn(k,v.id,v.title,m.debt?'先約は残る。':m.caller+'の頼み。',label,npc(m.caller));
   if(v.id==='team')return btn(k,v.id,'連名の仕事を続ける',p.source+'と'+p.cosign+'に相談する。',label,npc(p.cosign));
   return btn(k,v.id,v.title,v.note.replace(/今日は無給。|今日は手間賃を受け取らない。/g,''),label,v.id==='meet'?npc(m.people[1]):v.id==='repay'||v.id==='late'?npc(p.peer):'');
  }).join('');
 }else{
  title=m.headline;
  const after=t.z==='away'?speech('飛脚の新六','次の朝市、手が空いたらうちに寄りな。'):'';
  if(after&&sceneArt(t,k,m)==='bridge')caption=after;
  body='<p class="shout">'+consequence(t,m)+'</p>'+
   (after&&!caption?voice('shinroku','次の朝市、手が空いたらうちに寄りな。','飛脚の新六'):'')+
   (m.debt?why(m.future):'')+
   details(p.role+'の歩み',line('町での判断',p.title)+line('縁の行方',m.end)+'<p>'+m.future+'</p>'+
    line('銭の動き',p.purse+'文（10日目） → '+m.records.map(v=>v.balance+'文').join(' → ')))+
   '<div class="pills">'+button('save','この人生を残して比べる','main')+button('again','別の人生を始める')+'</div><p class="small">直近の二件を、この画面を閉じるまで残せます。</p>';
 }
 const reel=illustration(t,k,m,caption);
 return '<div class="chapter at-'+k+'">'+reel+'<div class="sheet">'+
  (title?'<h2>'+title+'</h2>':'')+body+(options?opt(options):'')+'</div></div>';
}
function book(t){
 const rows=[];
 const add=(heading,a,b='')=>rows.push('<li><small>'+heading+'</small><b>'+a+'</b>'+(b?'<div>'+b+'</div>':'')+'</li>');
 if(gotBell(t))add('6日目　寄り道','三毛を追って源太に鈴を返した');
 else if(t.tracks?.length)add('6日目　寄り道','三毛を見つけた場所　'+t.tracks.length+' / 3',t.tracks.map(id=>lanes[id][0]).join(' → '));
 if(t.a)add('6日目　'+E.days6[t.a][0],E.people[E.days6[t.a][2]]+'が見ていた');
 if(t.b)add('7日目　'+E.days7[t.b][0],E.people[E.days7[t.b][2]]+'が覚えている');
 if(t.c){
  const o=E.offers(t.a,t.b,t.f)[t.c];
  add('8日目　'+names[t.f],o.title,o.pledge?'約束　'+o.pledge:'翌日の先約なし');
  if(t.j&&stage(t)!=='repair'){
   const p=E.resolve(t);
   add('9日目　'+({kept:'本人が履行',repair:'代役に'+p.fee+'文',debt:'借りが残る',free:'現場で働いた'})[p.status],p.task);
   if(t.pick!==undefined){
    const m=N.scene(t);
    add('10日目　'+p.role,p.title,p.source?'任せた人　'+p.source:'町内相談で意見を述べた');
    for(const record of m.records)add(record.day+'日目　'+money(record.money),record.title);
   }
  }
 }
 const people=t.pick!==undefined?N.scene(t).edges:[];
 const knots=people.map(e=>'<li><div>'+faces([e.a,e.b])+'</div><div><b>'+e.a+' → '+e.b+'</b><br>'+e.how+'</div></li>').join('');
 return (knots?'<ul class="knots">'+knots+'</ul>':'')+'<ul class="log">'+rows.join('')+'</ul>';
}
function snapshot(u,i,label){
 const m=N.scene(u),p=m.p;
 const action=m.records[1].id==='bridge'?'二人に託した':m.records[1].id==='self'?'自分で働いた':m.records[1].title;
 return '<div class="card snap">'+illustration(u,'end',m,'',true)+'<div class="copy">'+
  '<div class="row"><b>'+label+'　'+p.role+'</b>'+coin(m.balance)+'</div>'+
  '<h3>'+action+'</h3><p class="outcome">'+consequence(u,m)+'</p>'+
  '<div class="pills">'+button('retry-'+i,'9日目から試す')+button('last-'+i,'12日目から試す','main')+'</div>'+
  details('歩みを見る',line('十三日目の瓦版',m.headline)+
 line('6〜8日目　'+names[u.f],E.days6[u.a][0]+' → '+E.days7[u.b][0]+' → '+p.o.title)+line('9日目',p.task+'。'+p.follow)+
 line('10日目　'+(p.source||'町の手伝い'),p.title+'。'+(u.pick===2?p.cosign+'と連名。':'')+p.reason)+
 line('翌朝　'+m.caller+'が来た',m.morning)+m.records.map(x=>line(x.day+'日目　'+money(x.money),x.title)).join('')+
 line('町に残ったもの',m.linked?m.witness:u.z==='agree'?m.future:'自分抜きで続く取り決めはまだない。')+line('自分に返ったもの',m.end)+(m.debt?why(m.future):''))+'</div></div>';
}
function compare(){
 const choices=samples.concat(mem.length?[['あなたの歩み','残した人生',mem[0],mem[1]||routeA,mem.length===1?'二つ目を残すまでは、源太の紹介から引き継いだ見本と比較します。':'最後に残した二つの人生です。']]:[]);
 const active=choices[swatch]||samples[0],[name,title,a,b,lead]=active;
 const subtitle=swatch===1?'12日目だけ、選び直した。':lead;
 $('compare').innerHTML='<div class="pills routes">'+choices.map(([label],i)=>'<button data-do="pair-'+i+'" aria-pressed="'+(active===choices[i])+'">'+label+'</button>').join('')+'</div><h2>'+title+'</h2><p class="intro">'+subtitle+'</p>'+
 '<div class="duo">'+dated(snapshot(a,0,'甲'))+dated(snapshot(b,1,mem.length===1&&swatch===samples.length?'乙・見本':'乙'))+'</div><p class="small">試すと進行中の歩みが入れ替わります。記録は画面を閉じるまで残ります。</p><div class="pills">'+button('home','町に戻る')+'</div>';
}
function dated(txt){
 return txt.replaceAll('明日の朝に訂正を確かめる','9日目の朝に訂正を確かめる').replaceAll('明日も届け先を一緒に確かめる','9日目も届け先を一緒に確かめる').replaceAll('明日の約束は「9日目','約束は「9日目');
}
function render(){
 const k=stage(s);
 $('story').innerHTML=street?walk(s):dated(view(s));
 Menu.dock(document.querySelector('#story .scene'));
 $('book').innerHTML=dated(book(s));
 $('tools').innerHTML=(historyList.length?button('back','一手戻す'):'')+
  (k==='end'?button('rewind','9日目から選び直す'):'')+
  (k==='a'&&!street?button('trail',gotBell(s)?'源太の鈴':'三毛を追う'):'')+
  (k!=='a'||s.tracks?.length?'<button data-pane="book">縁の覚え書き</button>':'')+
  (k==='c'?'<button data-pane="fortune">巡り合わせを変える</button>':'');
 $('tools').hidden=!$('tools').innerHTML;
 $('fortune').innerHTML=k==='c'?'<p>'+E.fortune[s.f][1]+'</p><div class="pills">'+
  K(names).map(f=>'<button data-do="luck-'+f+'" aria-pressed="'+(s.f===f)+'">'+names[f]+'</button>').join('')+'</div>':'';
 $('jump').innerHTML=jumps.map(([name,note],i)=>btn('jump',i,name,note)).join('')+btn('jump','new','6日目からやり直す','巡り合わせを一度だけ引き直す。');
}
function showComparison(){
 compare();
 Menu.open('compare');
}
function rewind(t,day){
 const v={};
 for(const k of K(t))if(k==='f'||k==='tracks'||days[k]<day)v[k]=t[k];
 return v;
}
function act(field,v){
 if(field==='jump'){
  const next=v==='new'?{f:E.draw(Math.floor(Math.random()*10))}:jumps[Number(v)][2];
  loadStory(next);return;
 }
 if(street||stage(s)!==field)return;
 historyList.push({...s});
 s={...s,[field]:field==='repair'?v==='yes':field==='pick'?Number(v):v};
 hearing='';render();moveTop();
}
function loadStory(t){
 street='';hint=false;
 s={...t};historyList=[];hearing='';Menu.close();render();moveTop();
}
function moveTop(){$('story').focus({preventScroll:true});$('tabs').scrollIntoView({block:'start'})}
// 途中再開と通しプレイでキーの並びや単独候補の省略が異なっても、同じ一件。
function lifeKey(t){
 return JSON.stringify([t.a,t.b,t.f,t.c,t.j,Boolean(t.repair),E.resolve(t).r,t.pick,t.x,t.y,t.z]);
}
function command(v){
 const [cmd,index]=v.split('-');
 if(['trail','luck','back'].includes(cmd))Menu.close();
 if(['trail','lane','catch','hint','return'].includes(cmd))return wander(cmd,index);
 if(cmd==='back'&&historyList.length){s=historyList.pop();hearing='';render();moveTop()}
 if(cmd==='show'&&stage(s)==='c'&&(index==='ties'||index==='solo')){
  for(const id of ['ties','solo'])$(id).hidden=id!==index;
  for(const b of document.querySelectorAll('.work button'))b.setAttribute('aria-pressed',String(b.dataset.do===v));
 }
 if(cmd==='hear'){
  hearing=index;$('hear').outerHTML=listen();
  const cast=document.querySelectorAll('#story .cast')[0];
  if(cast){
   cast.innerHTML=portraitsOf(index);
   document.querySelectorAll('#story .picture')[0].setAttribute('aria-label','商店通り、'+E.people[index]);
   document.querySelectorAll('#hear [aria-pressed="true"]')[0].focus({preventScroll:true});
  }
 }
 if(cmd==='luck'){s.f=index;historyList=historyList.map(old=>({...old,f:index}));render();moveTop()}
 if(cmd==='again')loadStory({f:E.draw(Math.floor(Math.random()*10))});
 if(cmd==='duo')showComparison();
 if(cmd==='home')Menu.close();
 if(cmd==='save'&&stage(s)==='end'){
  const key=lifeKey(s);
  mem=[...mem.filter(old=>lifeKey(old)!==key).slice(-1),{...s}];
  swatch=samples.length;showComparison();
 }
 if(cmd==='pair'){
  swatch=Number(index);compare();
  $('drawer').scrollTop=0;
  document.querySelector('#compare [aria-pressed="true"]')?.focus({preventScroll:true});
 }
 if(cmd==='rewind')loadStory(rewind(s,9));
 if(cmd==='last'||cmd==='retry'){
  const t=swatch===samples.length?(mem[Number(index)]||routeA):samples[swatch][2+Number(index)];
  loadStory(rewind(t,cmd==='last'?12:9));
 }
}
document.addEventListener('click',event=>{
 const b=event.target.closest('button');if(!b||!b.isConnected)return;
 if(b.dataset.field)act(b.dataset.field,b.dataset.value);
 if(b.dataset.do)command(b.dataset.do);
});
document.querySelectorAll('table').forEach(table=>{
 const labels=Array.from(table.querySelectorAll('th'),th=>th.textContent);
 table.querySelectorAll('tbody tr').forEach(row=>Array.from(row.cells).forEach((td,i)=>td.dataset.th=labels[i]));
});
render();
