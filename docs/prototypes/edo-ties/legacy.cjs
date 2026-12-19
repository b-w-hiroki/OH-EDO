// OH！EDO！ | 設計用の比較模型。既存のセーブ・通信・乱数には触れない。
const Edo=(()=>{
const people={fishmonger:'熊さん',landlord:'おかみさん',firechief:'火消し頭',newsman:'瓦版屋',child:'源太'};
const roles={
 trade:{name:'市の差配人',key:'商い',npc:'fishmonger',peer:'荷主のお滝',power:'入荷した十籠の売り先を決める',gain:'夜店を出す場所と仕入れの口を持つ',duty:'売れ残れば自分の掛けで引き取る',amp:'夜店の屋台に先に卸す',soft:'長屋に二籠を取り置く',lost:'朝の常連には品薄が残る',cost:'取り置き分の売り上げを諦める'},
 care:{name:'長屋の世話役',key:'暮らし',npc:'landlord',peer:'煮売り屋のお澄',power:'取り置きの順番を決める',gain:'自分の名で近所の家から注文を預かる',duty:'足りない日の苦情も引き受ける',amp:'来られない家を先に回る',soft:'先着と取り置きを半分ずつにする',lost:'先に並んだ客が待たされる',cost:'最後の一軒には自分が届ける'},
 watch:{name:'夜回りの世話人',key:'防火',npc:'firechief',peer:'鳶の伊助',power:'露店を許す範囲と夜番を決める',gain:'指図を受ける側から若い衆を動かす側へ回る',duty:'巡回に穴が開けば自分が立つ',amp:'抜け道を広く取り、屋台を減らす',soft:'交替の夜番を立てて店数を保つ',lost:'出店を断る店が二軒出る',cost:'自分の夜商いを一晩休む'},
 press:{name:'町の聞き役',key:'知らせ',npc:'newsman',peer:'摺師の弥吉',power:'朝一番に載せる知らせと取材先を決める',gain:'話を聞く側から町の声を預かる側へ回る',duty:'誤りがあれば自分の名で訂正する',amp:'品薄に困る長屋の声を一面に載せる',soft:'店主の反論も並べて刷る',lost:'店主との距離が開く',cost:'裏を取り直す間に朝売りを逃す'}
};
const days6={
cleanup_street:['通りを片づける','watch','firechief','通りの幅を測ったのを見たよ。鳶に一声かけよう。','鳶の伊助と荷を分けて通す','閉店後に荷台を戻す'],
cleanup_lost:['落とし物を返す','press','newsman','持ち主を探す聞き方がいい。摺師のところへ来な。','摺師の弥吉と入荷の貼り紙を出す','明日の朝に訂正を確かめる'],
cleanup_merchants:['店じまいを手伝う','trade','fishmonger','荷の扱いは見た。今度は荷主に口を利いてやる。','荷主のお滝から一籠を掛けで預かる','売れ残りを引き取る']
};
const days7={
well_queue:['順番を決める','care','landlord','その順番札、店でも使えそうだよ。お澄に見せよう。','お澄と順番札で一軒分ずつ取り置く','札を持つ最後の家まで渡す'],
well_listen:['まず話を聞く','trade','fishmonger','あの二人を納得させたのか。お滝も話を聞くぜ。','お滝の仲立ちで店の余りを回す','借りた品を精算する'],
well_carry:['自分で水を運ぶ','care','child','あの家のおばちゃん、列に並べないんだ。お澄さんに話そうよ。','源太の案内でお澄と長屋に届ける','明日も届け先を一緒に確かめる']
};
const basic={
 market_share:['店同士で融通する','trade','fishmonger','二店をつなぐ。別の分野で役目を得た時、熊さんが連名を申し出る。'],
 market_fetch:['河岸まで走る','trade','fishmonger','荷を運んで15文を得る。この仕事自体に連名の特典はない。'],
 market_limit:['売り方を工夫する','care','landlord','店頭で一人分の量を決める。']
};
const fortune={
 calm:['いつもの朝','いつもの船が着く。昨日までの伝手を使える。'],
 late:['荷船が遅れる','魚屋は空の店先、鳶には空いた道。','watch','firechief','伊助と河岸に仮の荷場を組む','日の暮れまでに仮の荷場を空ける'],
 spare:['刷り場が空く','祭りの刷り直しがなくなり、紙が一枚余る。','press','newsman','弥吉と品のある店を一枚に刷る','店名の誤りがないか確かめる']
};
const jobs={watch_stoves:['店の火元を見て回る','watch'],watch_routes:['逃げ道を確認し、荷の道を引き直す','trade'],watch_people:['町人の声を集めて知らせる','press'],watch_homes:['町人に声をかけ、戸別に無事を確かめる','care']};

function offers(a,b,f){
 const out={};
 for(const [id,[title,r,n,why]] of Object.entries(basic))out[id]={title,r,n,why,source:'自力',pledge:'',coin:id==='market_fetch'?15:0};
 for(const [id,item,day] of [['intro6',days6[a],6],['intro7',days7[b],7]]){
  if(!item)continue;
  const [prev,r,n,why,title,pledge]=item;
  out[id]={title,r,n,why,source:day+'日目・'+prev,pledge,coin:0};
 }
 const [event,why,r,n,title,pledge]=fortune[f];
 if(r)out.chance={title,r,n,why,source:'偶然・'+event,pledge,coin:0};
 if(r&&days6[a]?.[1]===r){
   out.chance.warm=true;
   out.chance.title=r==='watch'?'伊助から預かった鍵で裏の荷場を開ける':'弥吉から先刷りを預かり、店主の名を確認する';
   out.chance.why='6日目の口添えが先方に届いていた。先方の手代に引き継ぐ費用が4文に下がる。';
 }
 return out;
}
function draw(x){if(!Number.isInteger(x)||x<0||x>9)throw Error('draw');return x<5?'calm':x<8?'late':'spare'}
function resolve(s){
 const {a,b,f,c,j}=s;
 if(!(a in days6)||!(b in days7)||!(f in fortune))throw Error('input');
 const o=offers(a,b,f)[c];if(!o)throw Error('unavailable');
 const route=[days6[a][1],days7[b][1],o.r];
 if(!jobs[j]&&!(j==='keep'&&o.pledge))throw Error('job');
 const kept=j==='keep', work=kept?o.r:jobs[j][1],task=kept?o.pledge:jobs[j][0];
 const fee=o.warm?4:8, purse=(s.purse??10)+o.coin;
 if(!Number.isSafeInteger(purse)||purse<0)throw Error('purse');
 const status=!o.pledge?'free':kept?'kept':s.repair?'repair':'debt';
 if(status==='repair'&&purse<fee) throw Error('funds');
 const debt=status==='debt',peer=roles[o.r].peer;
 const nominees={};
 for(const [k,v] of Object.entries(roles)){
   const proof=route.flatMap((t,i)=>t===k?[i+6]:[]);
   const byPeer=kept&&k===o.r;
   const bySkill=proof.length>=2||(!kept&&work===k&&proof.length>=1);
   if(!(byPeer||bySkill)||(debt&&k===o.r))continue;
   if(work===k&&!kept)proof.push(9);
   nominees[k]={source:byPeer?peer:people[v.npc],proof,byPeer,bySkill};
 }
 const choices=Object.keys(nominees),full=choices.length>0;
 if(s.role&&!nominees[s.role])throw Error('invalid role');
 const r=s.role||choices[0]||work,dest=roles[r];
 const {source,proof,byPeer,bySkill}=nominees[r]||{source:'',proof:[],byPeer:false,bySkill:false};
 const reason=byPeer?'8日目の引き受けと、9日目の約束の履行を'+peer+'が保証。':bySkill?proof.join('・')+'日目の働きを'+source+'が認めた。':debt?'約束が残る分野は保留。他の分野でもまだ二度の実績がない。':'同じ分野にもう一件の実績が必要。次の一件で腕を示せる。';
 const other=choices.find(k=>k!==r);
 const carried=kept&&c==='intro7'&&b==='well_carry'&&a==='cleanup_street';
 const cosign=debt||!full?'':other?nominees[other].source:(o.r!==r&&(status==='repair'||status==='kept'))?peer:(o.r!==r&&c==='market_share')?'熊さん':carried?'火消し頭':'';
 const support=!!cosign;
 const options=full?[dest.amp,dest.soft]:['商いの案を推す','暮らしと安全の案を推す'];
 if(support)options.push(source+'と'+cosign+'の連名で夜店を一晩試す');
 const pick=s.pick??0;
 if(!Number.isInteger(pick)||!options[pick])throw Error('invalid mandate');
 const effect=pick===2?'夜番は自分持ち。明日の朝の仕入れを一回休み、協力者に報告する。':full?(pick===0?dest.lost:dest.cost):pick===0?'店の片付けを任された。次に熊さんへ実績を示せる。':'長屋の声集めを頼まれた。次におかみさんへ実績を示せる。';
 const follow=debt?peer+'への未済みの約束が残る。次の自由行動で本人に詫び、仕事を一件返すまで同じ口は閉じる。':status==='repair'?'代役に'+fee+'文を渡し、約束を引き継いだ。先方との縁は残る。':kept?peer+'から次の仕事で指名される。':c==='market_share'?'店同士をつないだ熊さんが、他分野での連名に前向きになる。':'紹介を使わず、次も自力で仕事を選べる。';
 return {o,r,full,task,status,proof,source,reason,peer,bySkill,byPeer,support,cosign,carried,nominees,choices,options,effect,follow,fee,purse:purse-(status==='repair'?fee:0),role:full?dest.name:'町の手伝い',title:options[pick],right:full?dest.power:'相談の席で意見を述べる',gift:full?dest.gain:'次の一件で腕を見せる機会を得る',duty:full?dest.duty:'決定は町の世話人に預ける'};
}
return {people,roles,days6,days7,basic,fortune,jobs,offers,draw,resolve};
})();
if(typeof module!=='undefined')module.exports=Edo;
