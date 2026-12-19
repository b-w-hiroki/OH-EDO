'use strict';
const $=id=>document.getElementById(id),E=Edo, N=Next, K=Object.keys;
const portraitsOf=n=>portraits[n]?'<img class="face" alt="" src="'+portraits[n]+'">':'';
const npc=v=>K(E.people).find(k=>E.people[k]===v);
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
let s={f:E.draw(Math.floor(Math.random()*10))},historyList=[],swatch=0,mem=[],hearing='',tab='play';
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
 return '<button data-field="'+field+'" data-value="'+v+'">'+portraitsOf(face)+'<span>'+(flag?'<span class="flag">'+flag+'</span>':'')+'<strong>'+name+'</strong>'+(note?'<small>'+note+'</small>':'')+'</span></button>';
}
const opt=x=>'<div class="opt">'+x+'</div>';
const button=(cmd,text,cls='mini')=>'<button class="'+cls+'" data-do="'+cmd+'">'+text+'</button>';
function subtotal(t){
 if(!t.c)return 10;if(!t.j)return 10+E.offers(t.a,t.b,t.f)[t.c].coin;
 return t.pick===undefined?E.resolve(t).purse:N.scene(t).balance;
}
const talk={
 fishmonger:['昼を越したら、いくら活きがよくたってねえ。屋台に卸しちまおう。','屋台なら売り切れるが、夕方に来る常連には残らない。'],
 landlord:['あんた、先着順じゃ来られない家の分がないよ。','取り置けば、先に並んだ人に理由を話さなければならない。'],
 child:['あそこのおばちゃん、今日は外に出られないんだ。僕、道なら知ってるよ。','届けに行くあいだ、店先で働く人が一人減る。'],
 firechief:['列の先を見な。井戸への道が塞がっちまう。','荷を移すには店の場所を借り直す必要がある。'],
 newsman:['品切れって誰が言った？ まだ船に残ってるか、河岸に確かめよう。','確かめて知らせる間に、朝売りの機会を逃すかもしれない。']
};
function listen(){
 const k=hearing||E.days7[s.b][2];
 const all=E.offers(s.a,s.b,s.f);
 const lead=['intro7','intro6','chance'].find(id=>all[id]?.n===k);
 const angle=lead?'今使える伝手　'+all[lead].title:({fishmonger:'店同士の融通を頼む手がある。',landlord:'一人分を決めて売る方法なら、今からでもできる。',child:'昨日、水を運んだ人なら源太が届け先を教えられる。',firechief:'通りの片づけを手伝った人なら、伊助に荷の通し方を相談できる。',newsman:'貼り紙を頼める知り合いがいなければ、自分で河岸まで走れる。'})[k];
 return '<div id="hear"><div class="pills">'+K(talk).map(n=>'<button data-do="hear-'+n+'" aria-pressed="'+(n===k)+'">'+E.people[n]+'</button>').join('')+'</div>'+voice(k,talk[k][0])+'<p class="small">'+talk[k][1]+'　立ち話で一日は進みません。</p><p class="action">'+angle+'</p></div>';
}
function view(t){
 const k=stage(t),day=days[k],o=t.c?E.offers(t.a,t.b,t.f)[t.c]:null,m=t.pick!==undefined?N.scene(t):null;
 const p=m?.p||((k==='pick'||k==='role')?E.resolve(t):null);
 let title='',body='',options='';
 if(k==='a'){
  title='祭りのあとの、ひと仕事';
  body=voice('landlord','たろう、片づけを手伝っておくれ。あちこちから声がかかってるよ。')+'<p class="small">一日に引き受ける大仕事は一つ。どの頼みから始めますか。</p>';
  options=btn(k,'cleanup_street','通りを片づける','荷台を寄せ、井戸へ走れる幅を空ける。','火消し頭','firechief')+btn(k,'cleanup_merchants','店じまいを手伝う','売り物を傷めないように籠を運ぶ。','熊さん','fishmonger')+btn(k,'cleanup_lost','落とし物を返す','持ち主を捜し、店を一軒ずつ訪ねる。','瓦版屋','newsman');
 }else if(k==='b'){
  title='井戸の列は誰のもの？';
  body='<p class="shout">祭りの翌朝。順番を守れという声と、家を空けられないという声がぶつかっている。</p>'+voice('child','僕よりずっと前から待ってる人もいるよ。どうしたらいいかな。');
  options=btn(k,'well_carry','自分で水を運ぶ','列に並べない人の家を源太に聞く。','源太')+btn(k,'well_queue','順番を決める','札を作って、後から来ても分かるようにする。','おかみさん')+btn(k,'well_listen','まず話を聞く','声を荒らげている二人の仲に入る。','熊さん');
 }else if(k==='c'){
  title='魚は十籠。誰のために動く？';
  const all=E.offers(t.a,t.b,t.f);
  body=why('<b>'+names[t.f]+'</b>　'+E.fortune[t.f][1])+'<p class="small">町の人に話を聞く</p>'+listen()+'<details><summary>同じ過去で巡り合わせを変えてみる</summary><div class="pills">'+K(names).map(f=>'<button data-do="luck-'+f+'" aria-pressed="'+(t.f===f)+'">'+names[f]+'</button>').join('')+'</div></details><h3>今日、引き受ける一件</h3>';
  for(const id of ['intro7','intro6','chance','market_share','market_fetch','market_limit']){
   const z=all[id];if(!z)continue;
   const from=id==='chance'?'偶然':z.pledge?E.people[z.n]+'の紹介':'自力';
   const note=z.pledge?(id==='chance'?z.why:'「'+z.why+'」')+' 明日の約束は「'+z.pledge+'」。':z.why;
   options+=btn(k,id,z.title,note,from+(z.coin?'　＋'+z.coin+'文':''),z.pledge&&id!=='chance'?z.n:'');
  }
 }else if(k==='j'||k==='repair'){
  const fee=o.warm?4:8;
  title=k==='j'?'町内で夜回りの人手が足りない':'先に引き受けた仕事は？';
  if(o.pledge)body=why('<b>'+E.roles[o.r].peer+'との約束</b><br>'+o.pledge);
  if(k==='j'){
    if(o.pledge)options+=btn(k,'keep','約束を自分で果たす','今日は夜回りに出られない。相手に直接、仕事を届ける。','先約を守る');
    body+='<p>火の用心のため、町で手分けして見て回る。'+(o.pledge?'こちらに出るなら、先約の扱いも決めよう。':'')+'</p>';
    for(const [id,[label,r]] of Object.entries(E.jobs))options+=btn(k,id,label,'','現場へ出る　／　'+E.roles[r].key);
  }else{
    body+='<p>今日の現場は「'+E.jobs[t.j][0]+'」。先方に何と伝えよう。</p>';
    options=btn(k,'yes','手代に引き継ぐ','先方に断りを入れ、代役を頼む。'+(o.warm?'6日目の口添えで、費用は半分。':''),'−'+fee+'文')+btn(k,'no','約束を残して現場に出る','今は銭を使わない。先約の分野での推薦と連名は保留になる。','後で仕事を返す');
  }
 }else if(k==='role'){
  title='二人から声がかかった';
  body=why(p.follow)+'<p>町内の相談。引き受ける役目は一つ。どちらの席に座る？</p>';
  for(const r of p.choices){
   const v=E.resolve({...t,role:r});options+=btn(k,r,v.role,v.right+'。'+v.reason,v.source+'の頼み',npc(v.source));
  }
 }else if(k==='pick'){
  title=p.role+'として、何を決める？';
  body='<p class="shout">'+p.right+'。</p>'+why((t.role===undefined?p.follow+' ':'')+p.reason)+(p.full?'<p class="small">責任も伴う。'+p.duty+'。</p>':'');
  options=p.options.map((v,i)=>btn(k,i,v,i===2?p.joint.why+' '+p.joint.cost:E.resolve({...t,pick:i}).effect,i===2?p.source+'と'+p.cosign+'の連名':p.full?p.source+'から託された判断':'町への意見')).join('');
 }else if(k==='x'||k==='y'||k==='z'){
  if(k==='x'){
   title=m.caller+'が戸を叩いた';
   body=why(m.morning)+(p.status==='kept'?voice('',m.clue,p.peer+'からの指名'):p.status==='debt'?why(m.oldPromise+'が残っている。'):'')+'<p>引き受けられるのは今日も一件だけ。</p>';
  }else if(k==='y'){
   title=m.met?'自分の仕事を、誰に渡す？':'もう一日、ここで働く？';
   body=why(m.today)+'<p class="shout">'+m.relation+'をどうするか、返事を待たれている。</p>';
  }else{
   title=m.linked?'二人だけで動いた朝':'隣町からも頼みが来た';
   body=why('<b>昨日のこと</b>　'+m.noon)+(m.linked?'<p class="shout">'+m.witness+'</p>':'')+'<p>'+m.otherLine+'</p>';
  }
  options=(k==='x'?m.eleven:k==='y'?m.twelve:m.thirteen).map(v=>btn(k,v.id,v.title,v.note,money(v.money))).join('');
 }else{
  title=m.headline;
  body='<p class="shout">'+m.end+'</p>'+why(m.future)+line('町での立場',p.role+'　／　'+p.title)+line('縁の行方',m.linked?m.people.join('と')+'が続ける「'+m.relation+'」':t.z==='agree'?m.people.join('と')+'の明日からの取り決め':'今朝までに人に任せた仕事はない')+
   line('銭の動き',p.purse+'文（10日目） → '+m.records.map(v=>v.balance+'文').join(' → '))+
   '<div class="pills">'+button('save','この人生を残して比べる','main')+button('rewind','9日目から選び直す')+button('again','別の人生を始める')+'</div><p class="small">試作はここまでです。画面を閉じるまで、直近の二つの人生を残せます。</p>';
 }
 const progress=Array.from({length:8},(_,i)=>'<i class="'+(i<day-6||k==='end'?'done':i===day-6?'current':'')+'"></i>').join('');
 return '<div class="row"><span class="caption">'+(k==='end'?'十三日目の瓦版':day+'日目　／　'+(day<10?'町で働く':day===10?'町内相談':'町内相談の後'))+'</span><span class="amount">'+subtotal(t)+'文</span></div><div class="progress">'+progress+'</div><h2>'+title+'</h2>'+body+(options?opt(options):'')+
 '<div class="tools">'+(historyList.length?button('back','一手戻す'):button('demo','見本から試す'))+button('duo','人生を比べる')+(day>6&&k!=='end'?button('restart','やり直しを選ぶ'):'')+'</div>';
}
function book(t){
 const rows=[];
 const add=(heading,a,b='')=>rows.push('<li><small>'+heading+'</small><b>'+a+'</b>'+(b?'<div>'+b+'</div>':'')+'</li>');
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
 return '<h3 class="underline">縁の覚え書き</h3>'+(rows.length?'<ul class="log">'+rows.join('')+'</ul>':'<p class="shout">お祭りが終わった朝、手元には十文。町ではまだ、仕事を頼む方も頼まれる方も手探りだ。</p><p class="small">6日目から13日目までの短い試作です。今日の仕事を一つ選んでください。</p>')+
 (people.length?'<div class="area"><b>誰と、どうつながったか</b>'+people.map(e=>'<p class="small"><b>'+e.a+' → '+e.b+'</b><br>'+e.how+'</p>').join('')+'</div>':'');
}
function snapshot(u,i,label){
 const m=N.scene(u),p=m.p;
 return '<div class="card snap"><div class="caption">'+label+'　／　'+m.balance+'文</div><h3>'+p.role+'</h3><p class="outcome">'+m.headline+'</p>'+
 line('6〜8日目　'+names[u.f],E.days6[u.a][0]+' → '+E.days7[u.b][0]+' → '+p.o.title)+line('9日目',p.task+'。'+p.follow)+
 line('10日目　'+(p.source||'町の手伝い'),p.title+'。'+(u.pick===2?p.cosign+'と連名。':'')+p.reason)+
 line('翌朝　'+m.caller+'が来た',m.morning)+m.records.map(x=>line(x.day+'日目　'+money(x.money),x.title)).join('')+
 line('町に残ったもの',m.linked?m.witness:u.z==='agree'?m.future:'自分抜きで続く取り決めはまだない。')+line('自分に返ったもの',m.end)+(m.debt?why(m.future):'')+
 '<div class="pills">'+button('retry-'+i,'9日目から試す')+button('last-'+i,'12日目から試す')+'</div></div>';
}
function compare(){
 const choices=samples.concat(mem.length?[['あなたの歩み','残した人生',mem[0],mem[1]||routeA,mem.length===1?'二つ目を残すまでは、源太の紹介から引き継いだ見本と比較します。':'最後に残した二つの人生です。']]:[]);
 const active=choices[swatch]||samples[0],[name,title,a,b,lead]=active;
 const x=N.scene(a),y=N.scene(b);
 const diff=Math.abs(x.balance-y.balance);
 $('compare').innerHTML='<div class="caption">十三日目の瓦版　／　見本と記録</div><div class="pills">'+choices.map(([label],i)=>'<button data-do="pair-'+i+'" aria-pressed="'+(active===choices[i])+'">'+label+'</button>').join('')+'</div><h2>'+title+'</h2><p class="shout">'+lead+'</p>'+
 why('<b>手元の銭</b>　甲 '+x.balance+'文 ・ 乙 '+y.balance+'文　'+(diff?'（差 '+diff+'文）':'（同額）')+'<br><b>自分がいなくても続いた仕事</b><br>甲　'+(x.linked?x.relation:'まだなし')+'<br>乙　'+(y.linked?y.relation:'まだなし'))+
 '<div class="duo">'+dated(snapshot(a,0,'甲'))+dated(snapshot(b,1,mem.length===1&&swatch===samples.length?'乙・見本':'乙'))+'</div><p class="small">見本の途中から始めると、町で進めていた途中の歩みが入れ替わります。残した記録はこの画面を閉じるまでです。</p><div class="pills">'+button('home','町に戻る')+'</div>';
}
function dated(txt){
 return txt.replaceAll('明日の朝に訂正を確かめる','9日目の朝に訂正を確かめる').replaceAll('明日も届け先を一緒に確かめる','9日目も届け先を一緒に確かめる').replaceAll('明日の約束は「9日目','約束は「9日目');
}
function render(){
 $('story').innerHTML=dated(view(s));$('book').innerHTML=dated(book(s));
 $('jump').innerHTML=jumps.map(([name,note],i)=>btn('jump',i,name,note)).join('')+btn('jump','new','6日目からやり直す','巡り合わせを一度だけ引き直す。');
}
function gotoTab(id,scroll=true){
 tab=id;
 for(const k of ['play','compare','notes'])$(k).hidden=k!==id;
 for(const b of document.querySelectorAll('[data-tab]'))b.setAttribute('aria-current',b.dataset.tab===id);
 if(id==='compare')compare();else if(id==='play')render();
 if(scroll)$('tabs').scrollIntoView({block:'start'});
}
function rewind(t,day){
 const v={};
 for(const k of K(t))if(k==='f'||days[k]<day)v[k]=t[k];
 return v;
}
function act(field,v){
 if(field==='jump'){
  const next=v==='new'?{f:E.draw(Math.floor(Math.random()*10))}:jumps[Number(v)][2];
  loadStory(next);return;
 }
 if(stage(s)!==field)return;
 historyList.push({...s});
 s={...s,[field]:field==='repair'?v==='yes':field==='pick'?Number(v):v};
 hearing='';render();moveTop();
}
function loadStory(t){
 s={...t};historyList=[];hearing='';$('trial').open=false;gotoTab('play',false);moveTop();
}
function moveTop(){$('story').focus({preventScroll:true});$('story').scrollIntoView({block:'start'})}
// 途中再開と通しプレイでキーの並びや単独候補の省略が異なっても、同じ一件。
function lifeKey(t){
 return JSON.stringify([t.a,t.b,t.f,t.c,t.j,Boolean(t.repair),E.resolve(t).r,t.pick,t.x,t.y,t.z]);
}
function command(v){
 const [cmd,index]=v.split('-');
 if(cmd==='back'&&historyList.length){s=historyList.pop();hearing='';render();moveTop()}
 if(cmd==='hear'){hearing=index;$('hear').outerHTML=listen()}
 if(cmd==='luck'){s.f=index;historyList=historyList.map(old=>({...old,f:index}));render();moveTop()}
 if(cmd==='again')loadStory({f:E.draw(Math.floor(Math.random()*10))});
 if(cmd==='demo'||cmd==='restart'){$('trial').open=true;$('trial').scrollIntoView({block:'start'})}
 if(cmd==='duo')gotoTab('compare');
 if(cmd==='home')gotoTab('play');
 if(cmd==='save'&&stage(s)==='end'){
  const key=lifeKey(s);
  mem=[...mem.filter(old=>lifeKey(old)!==key).slice(-1),{...s}];
  swatch=samples.length;gotoTab('compare');
 }
 if(cmd==='pair'){swatch=Number(index);compare();$('compare').scrollIntoView({block:'start'})}
 if(cmd==='rewind')loadStory(rewind(s,9));
 if(cmd==='last'||cmd==='retry'){
  const t=swatch===samples.length?(mem[Number(index)]||routeA):samples[swatch][2+Number(index)];
  loadStory(rewind(t,cmd==='last'?12:9));
 }
}
document.addEventListener('click',event=>{
 const b=event.target.closest('button');if(!b||!b.isConnected)return;
 if(b.dataset.tab)gotoTab(b.dataset.tab);
 if(b.dataset.field)act(b.dataset.field,b.dataset.value);
 if(b.dataset.do)command(b.dataset.do);
});
document.querySelectorAll('table').forEach(table=>{
 const labels=Array.from(table.querySelectorAll('th'),th=>th.textContent);
 table.querySelectorAll('tbody tr').forEach(row=>Array.from(row.cells).forEach((td,i)=>td.dataset.th=labels[i]));
});
gotoTab('play',false);
