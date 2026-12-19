'use strict';
// 一つの籠しかない三日間。入力履歴を先頭から読み直すので、選び直しの入金も一度だけ。
const Rain=(()=>{
 const choice=(id,title,coin,note)=>({id,title,coin,note});
 const crate=choice('cart','河岸で空いた荷車を運ぶ',6,'お滝からの頼み');
 const roads={
  home:{who:'きぬ',face:'kinu',line:'あんただけに、娘の晴れ着を見せたいんだ。',why:'雨の中、家まで来てくれたから。',options:[
   choice('sew','縁側で針仕事を習う',0,'きぬと過ごす'),choice('round','今朝も配達に通う',6,'いつもの戸をたたく')]},
  notice:{who:'お澄',face:'osumi',line:'先に聞けたから、きぬさんに粥を出せたよ。',why:'魚は一日遅れ。知らせは間に合った。',options:[
   choice('late','次の便をきぬに届ける',0,'昨日の一件を終える'),choice('kitchen','お澄と朝粥の店を手伝う',4,'魚はお澄が届ける')]},
  break:{who:'お澄',face:'osumi',line:'きぬさん、日暮れまで戸を開けていたよ。',why:'断りのないまま、一籠を店に回した。',options:[
   choice('repay','店を休んで一籠を返す',0,'お澄への借りを返す'),choice('market','河岸で今日も稼ぐ',6,'お澄への借りは残る')]},
  bridge:{who:'新六',face:'shinroku',line:'昨日の走りっぷり、気に入った。朝市へ来ないか？',why:'お澄とお滝が届けた間に、新六と橋を渡った。',options:[
   choice('trip','橋を渡り朝市の荷を運ぶ',4,'初めての得意先'),choice('teach','長屋できぬに札の使い方を教える',0,'隣の家にも渡す')]},
  cart:{who:'お滝',face:'otaki',line:'荷車が戻ったおかげで間に合った。次は仕入れも頼めるかい？',why:'二人が魚を届け、自分は河岸を助けた。',options:[
   choice('stock','一籠を自分の名で仕入れる',-6,'初めての元手'),choice('sort','お滝の横で荷を選り分ける',4,'目利きを覚える')]}
 };
 const endings={
  sew:['縁側の弟子','きぬがあんたの袖に、小さな三毛を縫ってくれた。'],
  round:['いつもの足音','戸をたたく前に「今日は早いね」と声がした。'],
  late:['一日遅れの食卓','届いた魚を、きぬはお澄と二人で分けた。'],
  kitchen:['雨の日の献立','魚が来ない朝は粥にしよう。軒先に二人の鍋が並んだ。'],
  repay:['また一から','お澄が台帳の貸しを消した。「次はひと声、頼むよ」'],
  market:['稼いだ銭と、閉じた戸','店では引っ張りだこ。お澄の帳面には、一件だけ借りが残った。'],
  trip:['大橋の向こう','新六の紹介で、隣町にも名を呼んでくれる店ができた。'],
  teach:['三人目の届け手','翌朝、きぬが隣の家の籠に札を結んでいた。'],
  stock:['小さな店開き','初めて自分の印を籠に結んだ。売れ残りも自分持ちだ。'],
  sort:['河岸の見習い','お滝が魚の目を指さした。「次はあんたが選びな」']
 };
 function read(log=[]){
  let purse=10;
  let page={day:1,art:'ledger',face:'osumi',who:'お澄',line:'明日は雨だよ。きぬさんの魚、どうしようか。',why:'前夜　長屋への一籠',options:[
   choice('self','自分で仕分けて届けると約束',6,'今夜の手間賃。明朝も自分の仕事'),
   choice('join','お澄とお滝を引き合わせる',0,'今夜は相談。明朝は二人にお任せ')]};
  const history=[];
  for(const id of log){
   const a=page.options.find(o=>o.id===id);
   if(!a)throw Error('この日の選択にはありません');
   purse+=a.coin;history.push(a);
   if(page.day===1){
    const free=id==='join';
    page={day:2,art:free?'riverRain':'streetRain',face:free?'shinroku':'otaki',who:free?'新六':'お滝',
     why:free?'お澄とお滝が、きぬの分を確保した。':'荷船が遅れ、残った魚は一籠だけ。',
     line:free?'ひとり足りねえ。一緒に大橋を渡らないか？':'先に店へ回してくれたら、六文出すよ。',
     options:free?[choice('bridge','新六と隣町へ走る',4,'きぬの分は二人が届ける'),crate]:
      [choice('home','約束どおり、きぬに届ける',4,'河岸の頼みを断る'),
       choice('notice','お澄に断って店へ運ぶ',4,'連絡の分、手間賃は減る。魚は明日'),
       choice('break','黙って店へ運ぶ',6,'きぬを待たせ、お澄に借りが残る')]};
   }else if(page.day===2){
    const delivered=['home','bridge','cart'].includes(id);
    page={day:3,...roads[id],art:delivered?'full':'empty',delivered};
   }else{
    const [title,line]=endings[id];
    page={day:4,art:id==='trip'?'bridge':id==='stock'||id==='sort'||id==='market'?'riverSun':'streetSun',title,line,who:page.who,face:page.face,options:[],debt:id==='market'};
   }
  }
  return {...page,purse,history};
 }
 return {read};
})();
if(typeof module!=='undefined')module.exports=Rain;
