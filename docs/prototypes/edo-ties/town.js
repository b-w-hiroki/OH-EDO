'use strict';
// 設計0.3の一朝。選んだ条件だけで同じ朝を作り、6〜13日目の記録は読み書きしない。
const Town=(()=>{
 const fields={
  place:['場所','長屋','井戸端','河岸'],
  sky:['天気','晴れ','雨','強風'],
  craft:['格','下積み','一人前'],
  conduct:['品位','まだ噂なし','約束を守った','借りが残る'],
  office:['位','役なし','当番頭'],
  pact:['縁','手配なし','お澄とお滝が連携']
 };
 const start={place:0,sky:1,craft:0,conduct:0,office:0,pact:0};
 // 場所ごとに、同じ天気が別の不足と好機を生む。
 const local=[
  {who:'おかみさん',face:'landlord',skill:'家ごとの注文を束ねる',proof:'手際を見た隣の家からも注文が来る。',duty:'届ける家の順を決める',cost:'後回しの家へ説明に行く',next:'朝の順番を変えたい家が戸を叩く。'},
  {who:'源太',face:'child',skill:'にじまない順番札を彫る',proof:'隣の井戸からも札を頼まれる。',duty:'水汲みの当番を組み替える',cost:'空いた番は自分が埋める',next:'夜番が水桶当番も頼みに来る。'},
  {who:'お滝',face:'otaki',skill:'傷みの早い荷を見分ける',proof:'熊さんから次の仕入れの相談が来る。',duty:'荷車の順を決める',cost:'遅くなる店に断りを入れる',next:'店主たちが荷車の時刻を聞きに来る。'}
 ];
 // ひと言、誰でも受けられる仕事、翌朝、二人が先に届けた場合の代わりの仕事と翌朝。
 const events=[
  [
   ['干し物で、戸口が塞がってるよ。','竿をよけて一籠を届ける','空いた軒先に次の注文札が下がる。','空の籠を回収する','返した籠に花が一輪添えられた。'],
   ['足が悪くて、買いに出られない家があるよ。','軒伝いに一籠を届ける','お礼に、次の注文を名指しで頼まれた。','濡れた届け札を取り替える','乾いた札に隣の家の注文も増えた。'],
   ['風で戸が開かないんだ。','裏口から一籠を届ける','裏口の目印に赤い布が結ばれた。','飛びそうな戸板を直す','外した戸板が次の店の台になった。']
  ],[
   ['水を汲む列、角まで来たよ。','最後尾に目印を立てる','列が曲がる所で子どもが案内を始めた。'],
   ['ほら、受け取りの札がにじんでる。','明日の受け取り役を探す','源太がお澄を連れてくる。明日の分を相談できる。'],
   ['手桶が転がってくよ！','桶を集めて縄でつなぐ','火消し頭が縄の結び方を聞きに来る。']
  ],[
   ['日が高いね。魚を日陰へ！','一籠を茶屋へ運ぶ','茶屋から昼の荷も頼まれた。','空いた荷車で日よけを運ぶ','日よけの下に小さな売り台ができた。'],
   ['舟が遅れた。こっちの荷から頼むよ。','先着の一籠を店へ運ぶ','店では売り切れ。長屋の分は次の便までお預け。','空いた荷車を屋根の下へ','雨をしのいだ荷車を次の便に貸せる。'],
   ['舟は止めたよ。陸の荷を守ろう。','荷を蔵へしまう','蔵を開けた店主から運び手を紹介された。']
  ]
 ];
 function morning(s){
  for(const [id,list] of Object.entries(fields)){
   if(!Number.isInteger(s[id])||s[id]<0||s[id]>=list.length-1)throw Error('設定外の条件 '+id);
  }
  const town=local[s.place],e=events[s.place][s.sky],routed=s.pact&&e[3];
  const choices=[];
  function add(id,label,fee,price,next,load='none'){choices.push({id,label,fee,price,next,load})}
  const load=routed||!e[3]?'none':s.place===0?'home':'store';
  add('work',routed?e[3]:e[1],s.place===2?6:4,load==='store'?'長屋は次の便':'今日の一件',routed?e[4]:e[2],load);
  if(s.craft)add('craft',town.skill,5,'腕を見せる',town.proof);
  if(s.conduct===1)add('trust','お澄の注文帳を預かる',0,'預かった名は伏せる','お澄があんたの名を出していいかと聞きに来る。');
  if(s.conduct===2)add('repair','お澄に一件返す',0,'今日の稼ぎを譲る','借りは帳消し。次の一件で改めて信用を築ける。');
  if(s.office)add('office',town.duty,0,town.cost,town.next);
  add('roam','仕事を休んで町を巡る',0,'今日は気ままに',s.sky===1?'軒下で雨宿りした瓦版屋が、明日の刷り場に誘ってくれた。':'三毛を追ううち、新六の近道を見つけた。');
  return {town,words:routed&&s.place===0?'魚は届いたよ。こっちも頼めるかい？':e[0],choices};
 }
 function decide(s,id){
  const {choices}=morning(s),a=choices.find(x=>x.id===id);
  if(!a)throw Error('この朝には選べない仕事');
  const basket=s.pact?'お澄とお滝が長屋に届けた。':({home:'あなたが長屋に届けた。',store:'店へ渡った。長屋は次の便。',none:'行き先はまだ決まっていない。'})[a.load];
  return {fee:a.fee,basket,next:a.next,debt:s.conduct===2&&id!=='repair'};
 }
 return {fields,start,morning,decide};
})();
if(typeof module!=='undefined')module.exports=Town;
