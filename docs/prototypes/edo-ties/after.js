// OH！EDO！ 0.2　十日目の決定を受け取る、三日間の試作。
const Next=(()=>{
 const E=typeof module!=='undefined'?require('./rules.js'):Edo;
 const work={
   trade:['熊さん','荷を仕分ける','店先の仕分け','荷主のお滝','小口の仕入れ','傷む前に荷を分けたい'],
   care:['おかみさん','長屋の注文を取る','戸別の注文取り','煮売り屋のお澄','長屋の取り置き','朝に並べない家がある'],
   press:['瓦版屋','辻で町の声を拾う','辻での聞き取り','摺師の弥吉','町の声を載せる夕刷り','店の人の言い分も聞いてほしい'],
   watch:['火消し頭','通りの火元を見て回る','火元の見回り','鳶の伊助','夜番の引き継ぎ','一人で回るには路地が多すぎる']
 };
 const trust={
   care:['trade','注文帳','届け先を空けなかったお前さんなら任せられる。お滝さんにも、この帳面を見せておくれ。'],
   trade:['care','掛けの札','勘定を最後まで見届けてくれたね。うちの名で一籠、お澄さんに預けておくれ。'],
   watch:['press','夜番の道順絵図','片づけまで帰らなかったな。弥吉にこの道筋を渡してくれ。'],
   press:['watch','刷り上がる前の一枚','間違いを探してくれた目、もう一度貸してくれ。伊助に路地の名を聞きに行こう。']
 };
 const routes={
 'care+trade':['長屋への朝の一籠','注文札を一枚ずつ突き合わせる','空の籠に結んだ札だけで、次の朝も長屋へ一籠が届いた。','戸口の籠','並べない家の魚が一日遅れる','裏長屋にも一軒、朝に並べない家がある。'],
 'care+watch':['路地の水桶当番','桶の場所と担当の家を確かめる','夜番と住人が交替で水を汲んだ。井戸から遠い路地にも満杯の桶が並んでいる。','水の張られた桶','路地の奥の桶が一つ空く','橋のたもとにも火の粉が飛んでいる。'],
 'care+press':['井戸端の頼み事の貼り紙','名前を伏せて頼み事を書き写す','貼り紙の余白で頼み手と引き受け手が出会った。仕立て直しの話が一つ決まった。','墨で足された返事','仕立ての頼みが一件伝わらない','一人暮らしの家が、薬を取りに行く人を探している。'],
 'press+trade':['河岸の入荷知らせ','各店の荷の着く刻を聞く','舟の着く刻を荷主が知らせ、店先に新しい入荷札が出た。空振りの客が減った。','掛け替わった入荷札','舟を待つ客が店先に残る','別の河岸に早く着いた荷がある。'],
 'trade+watch':['荷車の通る時刻の取り決め','市の刻と夜番の道をすり合わせる','夜番の合図で荷車が通り、店は迷わず軒先を空けた。井戸への道も通れる。','通れるようになった路地','荷車一台が角で足止めされる','別の市で屋台の移動に手が足りない。'],
 'press+watch':['夜道の道案内','井戸への近道を一つずつ確かめる','夜番が通れない路地を知らせ、刷り直した絵図が辻に掛かった。旅人が井戸へたどり着いた。','辻に掛かった新しい絵図','古い絵図を見た旅人が遠回りする','橋の架け替えで、新しい迂回路が要る。']
 };
 const reactions={
  care:['朝の列から外れた家に品が届いた。店先では、先に来た客が説明を待っている。','先着と取り置きの札が二列に並んだ。最後の一軒へは自分で届けた。'],
  trade:['夜店は品を切らさずに済んだ。朝の常連が空の籠を見つめている。','長屋の二籠は確保できた。屋台からの追加の注文を断った。'],
  watch:['路地の幅が戻った。店を出せなかった二軒が場所を探している。','夜番を交替したおかげで屋台は開けた。自分の夜の商いは一晩休んだ。'],
  press:['長屋の声が一面に載った。店主が自分の言い分も聞いてくれとやってきた。','両方の言い分が紙に並んだ。刷り終えた時には朝売りが終わっていた。']
 };
 function offer(id,title,note,money=0){return {id,title,note,money}}
 function select(opts,id){
   const v=opts.find(x=>x.id===id);if(!v)throw Error('inactive '+id);
   return v;
 }
 function scene(s){
  const p=E.resolve(s),pick=s.pick??0,together=pick===2;
  const r=p.full?p.r:pick===0?'trade':'care',w=work[r];
  const field=E.roles[r],caller=p.full?p.source:w[0];
  const morning=together?p.joint.after:p.full?reactions[r][pick]:p.effect;
  const debt=p.status==='debt';
  const [other,token,quote]=trust[p.o.r];
  const first=p.peer,second=E.roles[other].peer,personalKey=[p.o.r,other].sort().join('+');
  const oldPromise=p.o.pledge?first+'への約束「'+p.o.pledge+'」':'';
  const m={p,r,caller,morning,token:'',clue:'',debt,oldPromise,balance:p.purse,edges:[],visitor:Object.keys(E.people).find(k=>E.people[k]===caller)||'',people:[],met:false,linked:false,relation:'',place:'',witness:'',attend:'',otherWork:'',keepsake:'',loss:'',otherLine:'',records:[]};
  function trace(a,b,how){if(a&&b&&a!==b)m.edges.push({a,b,how})}
  if(p.o.pledge){
   if(s.c!=='chance')trace(E.people[p.o.n],first,'8日目に口添え');
   trace('自分',first,({kept:'約束を自ら果たした',repair:'代役に引き継いだ',debt:'返していない仕事がある'})[p.status]);
  }
  if(p.full)trace(p.source,'自分',p.byPeer?'10日目の推薦':'働きぶりを認めた');
  if(together)trace(p.source,p.cosign,'一度だけ連名で試した');
  const eleven=[];
  if(p.status==='kept'){
   m.token=token;m.clue=quote;
   eleven.push(offer('trust',first+'から'+token+'を預かる',second+'に会い、'+routes[personalKey][0]+'の話を進める。今日は手間賃なし。'));
  }
  if(together)eleven.push(offer('team','連名の二人に次の相談をする',p.source+'と'+p.cosign+'に、'+routes[p.joint.key][0]+'を明日も続けたいと持ちかける。'));
  if(debt)eleven.push(offer('repay',first+'のところへ詫びに行く','一日働いて借りを返す。あのときの推薦は戻らない。'));
  eleven.push(offer('work',p.full?w[1]:pick===0?'店の片づけに出る':'長屋で声を集める',caller+'の頼みを自分で引き受ける。'+(debt?'先約は残る。':'次は働き先を広げることもできる。'),4));
  m.eleven=eleven;
  function record(day,opts,key){
   const x=select(opts,key);m.balance+=x.money;
   m.records.push({day,...x,balance:m.balance});
  }
  if(s.x===undefined)return m;
  record(11,eleven,s.x);
  if(s.x==='trust'||s.x==='team'){
    const personal=s.x==='trust',key=personal?personalKey:p.joint.key;
    m.people=personal?[first,second]:[p.source,p.cosign];
    m.met=true;
    [m.relation,m.attend,m.witness,m.place,m.loss,m.otherLine]=routes[key];m.pair=key;
    if(personal){
     trace(first,second,'託された'+token+'を持って会った');
     trace('自分',second,'11日目に相談した');
     m.keepsake=token;
    }
    m.today=personal?first+'に託された'+token+'を手に、'+second+'を訪ねた。':m.people.join('と')+'が、もう一度顔をそろえた。';
    m.today+='「あんたが毎回来られなくなったら、どうする？」';
  }else{
    m.debt=debt&&s.x!=='repay';
    const v=s.x==='repay'?work[p.o.r]:w;
    const who=s.x==='repay'?first:caller;
    m.people=[who,who===v[3]?v[0]:v[3]];
    m.relation=v[4];m.attend=v[2]+'を続ける';m.loss='頼まれた一件が明日に延びる';
    m.today=s.x==='repay'?first+'の仕事を一件手伝って、借りを返した。「次からは先に言っておくれよ」':who+'から手間賃を受け取った。「'+v[5]+'。明日も頼めるかい」';
    trace('自分',who,s.x==='repay'?'11日目に一件返した':'11日目の仕事');
  }
  const [left,right]=m.people;
  const twelve=[offer('self',m.attend,'明朝もあなたの手が必要になる。',6)];
  if(m.met)twelve.push(offer('bridge','二人で続ける段取りを作る',left+'と'+right+'の双方に確かめる。今日の手間賃は手放す。'));
  else if(m.debt)twelve.push(offer('late',first+'に一件働いて返す','今日は無給。次の頼みを受けられるようになる。'));
  else twelve.push(offer('meet',right+'と次の仕事の話をする',left+'と一緒に条件を確かめる。今日は手間賃を受け取らない。'));
  m.twelve=twelve;
  if(s.y===undefined)return m;
  record(12,twelve,s.y);
  if(s.y==='late'){m.debt=false;trace('自分',first,'12日目に一件返した');m.noon=first+'の仕事を一つ返した。次の仕事で信用を積み直せる。'}
  if(s.y==='bridge'){
   m.linked=true;trace(left,right,'双方が明日から直接続けると決めた');
   m.noon=left+'と'+right+'が取り決めを交わした。二人だけで続くのか、明日の朝を待とう。';
  }
  if(s.y==='meet'){
    m.met=true;trace('自分',right,'12日目に相談した');m.noon=right+'が試しに一件任せてくれた。定期の取り決めにはもう一日かかる。';
  }
  if(s.y==='self')m.noon='今日の一件を自分の手で終え、手間賃を受け取った。次も自分宛てに頼みが来た。';
  const available=m.linked||s.y==='late';
  m.otherLine=m.otherLine||'隣町の朝市で、店を開ける手が足りない。';
  const thirteen=[offer('away','隣町の飛脚、新六の頼みに応じる',(available?'今の仕事を空けても困る人はいない。':'自分が離れると、'+m.loss+'。')+'新六と顔をつなげる。',4)];
  if(m.linked)thirteen.push(offer('teach','次の家にも段取りを教える','今日の稼ぎはないが、町にもう一人、引き継げる人が増える。'));
  else thirteen.push(offer('stay',s.y==='late'?'返した相手の仕事を改めて請ける':'引き続き自分で受け持つ','目の前の一件を自分で終える。別の頼みは引き受けられない。',6));
  if(m.debt)thirteen.push(offer('repay',first+'への借りを返す','今朝の頼みと別の仕事を断り、借りを残さない。'));
  if(s.y==='meet')thirteen.push(offer('agree','二人で続ける約束を取りつける','今日は交渉に一日使う。二人だけで初めて動くのは明日。'));
  m.thirteen=thirteen;
  if(s.z===undefined)return m;
  record(13,thirteen,s.z);
  if(s.z==='repay'){m.debt=false;trace('自分',first,'13日目に一件返した')}
  if(s.z==='agree')trace(left,right,'明日からの取り決め');
  if(s.z==='away')trace('自分','隣町の飛脚・新六','次の朝市に誘われた');
  if(s.z==='teach')trace('自分','隣のきぬ','段取りを伝えた');
  m.headline=({away:m.linked?'自分がいない朝にも、町は動いた':available?'借りを返し、新しい働き口へ':'新しい一件と、待たせた一件',stay:'明日も、あなたに頼みたい',teach:'仕事のやり方が次の家へ',repay:'ようやく、相手の顔を見られた',agree:'二人で決めた、明日からの仕事'})[s.z];
  m.end=({away:m.linked?m.relation+'を二人に任せ、新しい働き口へ向かった。':available?'一件をきちんと返した後、別の働き口で四文を稼いだ。':m.loss+'。別の働き口で四文を稼いだ。',stay:(s.y==='late'?first:left)+'からまた声がかかった。手間賃は手に残り、新たな頼みは誰かに譲った。',teach:'二人のやり方を隣にも伝えた。やり方を知る人は増えたが、今日は稼ぎを持ち帰れない。',repay:first+'の仕事を終え、借りを返した。ほかの二件は今日は引き受けられなかった。',agree:left+'と'+right+'が明日の段取りを決めた。まだ仕事が回るところは見ていない。'})[s.z];
  m.future=m.debt?first+'への借りが残った。次の一件を返すまで、同じ口の紹介は止まる。':m.linked?'残ったものは'+m.place+'。次に困る人が出たとき、相談できる相手が二人いる。':s.z==='agree'?'明日の初仕事を見届けたい。':'また頼まれるかどうかは、次の働き次第だ。';
  if(s.z==='away')m.end+=' 帰り際、新六から「次の朝市、手が空いたらうちに寄りな」と声がかかった。';
  if(s.z==='teach')m.end+=' 隣のきぬが手順を覚えてくれた。';
  return m;
 }
 return {scene,work,routes,trust};
})();
if(typeof module!=='undefined')module.exports=Next;
