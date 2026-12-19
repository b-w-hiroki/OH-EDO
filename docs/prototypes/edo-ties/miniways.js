'use strict';

// A challenge keeps its starting day. The caller commits successful action IDs only.
function createMiniWays(){
 const schools=Object.freeze({
  mizu:'水鏡流・月心館',mizuhana:'水鏡流・花見堂',
  kaze:'風渡流・月心館',kazehana:'風渡流・花見堂'
 });
 const screen=(at,title,text,options)=>({at,title,text,options});
 const finish=(role,line,earned,proof='',heat=0)=>({role,line,earned,proof,heat});
 const pick=(id,label,hint)=>({id,label,hint});
 const last=(id,label,hint,end)=>({id,label,hint,end});
 function trial(id,label,answer,miss,end){
  if(id!==answer)return {id,label,miss};
  return end?{id,label,end}:{id,label};
 }

 // Each quote is the player's net share. Neither market advances nor costs money.
 function merchant({day,steps,rank}){
  const [goods,buyer]=steps;
  const demand=(day-1)%4;
  const prices={
   salt:[[7,4],[5,8],[4,7],[8,5]][demand],
   tea:[[5,8],[7,4],[8,5],[4,7]][demand]
  };
  const offers=p=>'お澄 '+p[0]+'文 ／ おかみさん '+p[1]+'文';
  if(!goods)return screen('otaki','問屋の荷を預かる','お滝「元手はうちが持つよ。札に書いたのがあんたの取り分さ」',[
   pick('salt','塩を仕入れる',offers(prices.salt)),
   pick('tea','茶を仕入れる',offers(prices.tea))
  ]);
  const item=goods==='salt'?'塩':'茶';
  const [shop,house]=prices[goods];
  if(!buyer)return screen('otaki',item+'の売り先','おかみさんはお救い米の受取帳も預かっている。誰に届ける？',[
   pick('osumi','お澄へ運ぶ','茶屋で売る　'+shop+'文'),
   pick('sue','おかみさんへ運ぶ','長屋で売る　'+house+'文 ／ 帳簿も見られる')
  ]);
  const role=rank?'得意先持ちの商人':'振り売り商人';
  if(buyer==='sue')return screen('sue','長屋の受取帳','「お救い米が帳面どおりに届かなかったのさ」。帳面を写すと売り時を少し逃す。',[
   last('copy','帳簿を写す',(house-2)+'文と帳簿の写し',finish(role,'おかみさんと帳面を照らし、足りない俵の数を確かめた。',house-2,'books')),
   last('sell',item+'を売り切る',house+'文',finish(role,'空の籠に、次の注文書が一枚。',house))
  ]);
  return screen('osumi','茶屋の客足','お澄「まとめて買うよ。一つずつ売るなら、客の多い日がいいね」',[
   last('sell','お澄にまとめて売る',shop+'文',finish(role,'お澄が軒先の一角を空けてくれた。',shop)),
   last('retail','軒先で小分けに売る',shop<6?'行列ができている　'+(shop+1)+'文':'客はまばらだ　'+(shop-1)+'文',
    finish(role,'茶屋の客が、あんたの名を覚えて帰った。',shop+(shop<6?1:-1)))
  ]);
 }

 function monk({day,steps,rank}){
  const hill=day%2===1;
  const food=(Math.floor((day-1)/2)+rank)%2===1;
  if(steps.length<2){
   const first=!steps.length;
   const long=first?hill:food;
   const prompt=first?(hill?'高台の寺へ集まれ':'川辺の寺へ集まれ'):(food?'炊き出しあり':'寝床あり');
   const code=first?'高台なら長く、川辺なら短く。':'炊き出しなら長く、寝床なら短く。';
   const answer=long?'long':'short';
   const miss='その音だと「'+(first?(hill?'川辺':'高台'):(food?'寝床':'炊き出し'))+'」だ。もう一度。';
   const cue=first?'寺の鐘・一打目':(hill?'ゴーン':'コン')+' … 二打目';
   return screen('kinu',cue,'きぬ「'+prompt+'、と知らせて」'+code,[
    trial('short','コンと短く',answer,miss),
    trial('long','ゴーンと長く',answer,miss)
   ]);
  }
  const role=rank?'駆け込み寺の僧':'鐘つき僧';
  return screen('kinu','鐘を聞いた人々',(hill?'高台':'川辺')+'の寺に人が集まる。「米が届かなかった晩の話を、聞いてくれませんか」',[
   last('listen','避難した人の話を聞く','証言を預かる',finish(role,'「夜中に俵を別の蔵へ」。見た人の言葉を書き留めた。',0,'voice')),
   last('shelter','親子を庫裏に泊める','寺からの謝礼　4文',finish(role,'子が眠るまで、きぬと交代で火を守った。',4))
  ]);
 }

 function ronin({day,steps,rank}){
  const side=steps[0];
  if(!side)return screen('boat','野武士と荷車','辰「お救い米の荷車が通る。向こう岸に野武士が潜んでるぞ」',[
   pick('guard','荷車を護衛する','5文と荷印'),
   pick('raid','野武士と荷車を襲う','9文 ／ 悪名が立つ')
  ]);
  const guard=side==='guard';
  const second=steps.length===2;
  const foe=guard?'野武士':'用心棒';
  const attacks=[
   ['頭上に振りかぶる','頭を守れ','high'],
   ['膝を狙って構える','足元を守れ','low'],
   ['胸の高さで切っ先を止める','正面から外れろ','side']
  ];
  const [stance,tip,answer]=attacks[(day-1+rank+(guard?0:1)+(second?2:0))%3];
  const end=second?(guard?
   finish(rank?'荷駄の護衛頭':'荷車の用心棒','辰が俵の荷印を写した。お救い米に商家の印だ。',5,'cargo'):
   finish(rank?'野武士の頭':'野武士','分け前は重い。渡し場の皆が目をそらした。',9,'',1)):null;
  const miss='相手は'+stance+'。'+tip+'。';
  return screen('boat',foe+'と'+(second?'二合目':'一合目'),foe+'が'+stance+'。'+(second?'これをしのげば決着だ。':'次の一手を読め。'),[
   trial('high','頭上で受ける',answer,miss,end),
   trial('low','足を引く',answer,miss,end),
   trial('side','横へかわす',answer,miss,end)
  ]);
 }

 function dojo({day,steps,rank,school}){
  const open=!!school;
  const style=open?(school.startsWith('mizu')?'mizu':'kaze'):steps[0];
  if(!style)return screen('kuma','魚屋の裏庭で開く道場','熊さん「ここで子供らに教えてくれよ。どっちの技を伝えるんだい？」',[
   pick('mizu','水鏡流を選ぶ','鏡のように相手の動きを写す'),
   pick('kaze','風渡流を選ぶ','空いた道を一息に抜ける')
  ]);
  if(!open&&steps.length===2){
   const plate=(id,name)=>last(id,name+'の看板を掛ける','入門料　5文',{
    ...finish(schools[id]+'師範','熊さんが看板を掲げた。さっそく一人、門を叩く。',5),school:id
   });
   return screen('kuma','道場に名をつける','最初の稽古が済んだ。門に掲げる名前は？',[
    plate(style,'月心館'),plate(style+'hana','花見堂')
   ]);
  }
  const mirror=style==='mizu';
  const final=open&&steps.length===1;
  const title=open?schools[school]+(final?'・仕上げ':'・弟子の稽古'):(mirror?'水鏡流':'風渡流')+'の手本';
  const end=final?finish(schools[school]+'師範',mirror?'弟子の足音が、ぴたりと自分の足音に重なった。':'弟子がひらりと竹の間を抜けた。',6):null;
  const i=day-1+rank+(final?1:0);
  if(mirror){
   const left=(i+rank)%2===0;
   const first=left?'左':'右',next=left?'右':'左';
   const seq=first+'・'+first+'・'+next;
   const flipped=next+'・'+next+'・'+first;
   const cue=open?'弟子':'熊さん';
   return screen('kuma',title,cue+'の足順は「'+seq+'」。順番を保ち、左右を逆に踏む。',[
    trial('llr','左・左・右',left?'rrl':'llr','鏡なら「'+flipped+'」。',end),
    trial('rrl','右・右・左',left?'rrl':'llr','鏡なら「'+flipped+'」。',end)
   ]);
  }
  const lanes=['左','中','右'],ids=['left','middle','right'],gap=i%3;
  const blocked=lanes[(gap+1)%3]+'と'+lanes[(gap+2)%3];
  return screen('kuma',title,blocked+'の道に竹が倒れた。'+(open?'弟子に空いた道を示そう。':'空いた道を駆け抜けよう。'),
   ids.map((id,n)=>trial(id,lanes[n]+'の道',ids[gap],'そこには竹がある。'+lanes[gap]+'が空いている。',end)));
 }
 const ways={merchant,monk,ronin,dojo};
 function stage(key,run){return Object.hasOwn(ways,key)?ways[key](run):null;}
 return {stage,schools};
}
if(typeof module!=='undefined')module.exports=createMiniWays;
