'use strict';
// Work, patrons and surveys share the same town. Careers never consume the day's errand.
function createMichi(){
 const routes={
  cloth:{name:'切り売りの工夫',role:'切り売りの店主',host:'otaki',size:3},
  press:{name:'町の絵師',role:'地本の版元',host:'news',size:3},
  survey:{name:'二つの道標',role:'町の測り手',host:'boat',size:4},
  study:{name:'二つの試し畑',role:'町の備え役',host:'osumi',size:5},
  guide:{name:'江戸道中図',role:'絵図の版元',host:'news',size:1}
 };
 const bolts={
  short:{length:2,buyers:['child','kinu'],items:['鉢巻','前掛け']},
  half:{length:3,buyers:['osumi','boat'],items:['手拭い','手拭い']},
  wide:{length:4,buyers:['sue','kuma'],items:['風呂敷','鉢巻']}
 };
 const prints={child:'跳ね鯛',kinu:'花見の三毛'};
 // Fixed street corners, independent of the daily location of the people there.
 const pins={
  west:[{name:'井戸裏の辻',x:288,y:648},{name:'鳥居の辻',x:288,y:296}],
  east:[{name:'大橋の北詰',x:766,y:648},{name:'市の東端',x:1420,y:648}]
 };
 const keys=Object.keys(routes);
 const log=(s,key)=>(s.michi||[]).filter(r=>r.key===key).map(r=>r.action);
 const done=(s,key)=>Object.hasOwn(routes,key)&&log(s,key).length===routes[key].size;
 const work=(s,id)=>s.history.find(h=>h.id===id&&h.day<=s.day);
 function unlocked(s,key){
  if(key==='cloth')return !!work(s,'fish');
  if(key==='study')return !!(work(s,'water')||work(s,'soup'));
  if(key==='press')return !!work(s,'proof');
  if(key==='survey')return !!(work(s,'ice')||work(s,'letter'))||
    s.market.filter(r=>r.kind==='sale'&&r.day<=s.day&&r.earned>2).length>=4;
  return key==='guide'&&done(s,'press')&&done(s,'survey');
 }
 // Synthetic harvests. The observation stays fixed even if the player reads it much later.
 const trials=s=>(s.michi||[]).filter(r=>r.key==='study');
 function harvest(s){
  const farms=trials(s);
  if(farms.length<3||farms[2].day>=s.day)return null;
  return farms[2].day%2?{child:[1,4],sue:[3,1]}:{child:[2,3],sue:[1,4]};
 }
 function winner(s){
  const h=harvest(s);
  const meals=([large,small])=>2*large+small;
  return h&&(meals(h.child)>meals(h.sue)?'well':'row');
 }
 function assembly(s){
  const last=trials(s)[4];
  if(!last||last.day>=s.day)return null;
  return last.action==='share'?{from:'child',to:'osumi',study:true}:{from:'osumi',to:'child',study:true};
 }
 function choices(s,key){
  if(!unlocked(s,key)||done(s,key))return [];
  const a=log(s,key),n=a.length;
  if(key==='study'){
   if(n===0)return ['record'];
   if(n<3)return ['child','sue'].filter(id=>!a.includes(id));
   if(n===3)return harvest(s)?[winner(s)]:[];
   return ['share','store'];
  }
  if(key==='cloth'){
   if(!n)return work(s,'fish').how==='tie'?['short','half','wide']:['short','half'];
   return [bolts[a[0]].buyers[n-1]];
  }
  if(key==='press')return n===0?['child','kinu']:n===1?['sketch']:['kuma','osumi'];
  if(key==='survey')return n===0?['west','east']:[['','pin1','pin2','boat'][n]];
  return ['news'];
 }
 function targets(s,key){
  const options=choices(s,key);
  if(!options.length)return [];
  const a=log(s,key);
  if(!a.length)return [routes[key].host];
  if(key==='study'&&a.length>=3)return ['osumi'];
  if(key==='press'&&a.length===1)return [a[0]];
  if(key==='survey'&&a.length<3)return ['pin'];
  return options;
 }
 function pin(s){
  const a=log(s,'survey');
  return pins[a[0]]?.[a.length-1]||null;
 }
 function step(s,key,action){
  if(!choices(s,key).includes(action))return false;
  const places=targets(s,key);
  if(!places.includes('pin')&&!s.met.includes(places.length===1?places[0]:action))return false;
  s.michi.push({day:s.day,key,action});
  return true;
 }
 function replay(s,records=[]){
  if(!Array.isArray(records)||records.length>Object.values(routes).reduce((n,r)=>n+r.size,0))
   throw Error('道の記録');
  const cursor={...s,day:1,michi:[]};
  for(const r of records){
   if(!r||!Number.isInteger(r.day)||r.day<cursor.day||r.day>s.day)throw Error('道の日付');
   cursor.day=r.day;
   if(!step(cursor,r.key,r.action))throw Error('道の順序');
  }
  s.michi=cursor.michi;
 }
 // Let the people involved remember the specific picture, customer or street.
 function memory(s,id){
  if(id==='sue'&&done(s,'study'))return log(s,'study')[4]==='share'?'源太が朝の膳を運んでくれる。お澄さんも助かってるよ。':'井戸端に種芋を残せたよ。来年は隣の組にも分けようね。';
  if(done(s,'press')){
   const [artist,,outlet]=log(s,'press');
   if(id===artist){
    if(done(s,'guide'))return artist==='child'?'旅のおじさん、おいらの鯛を見て道を聞きに来たよ！':'旅人が三毛に道を聞いていたよ。あんたの絵図を持ってね。';
    return (outlet==='osumi'?'茶屋':'魚屋')+'に飾った「'+prints[artist]+'」、もう見てくれたかい？';
   }
   if(id===outlet)return (artist==='child'?'源太':'きぬさん')+'の絵を見に、今日は向こう岸からもお客が来たよ。';
  }
  if(id==='boat'&&done(s,'survey'))return log(s,'survey')[0]==='west'?'鳥居まで迷わず行けたってさ。あんたの絵図さまさまだ。':'市へ行く客は、橋を渡ったら東だ。もう間違えないよ。';
  if(done(s,'cloth')){
   const order=bolts[log(s,'cloth')[0]],i=order.buyers.indexOf(id);
   if(i>=0)return 'あの'+order.items[i]+'、重宝してるよ。次もあんたのところで買うよ。';
  }
  return '';
 }
 const potential=(s,id)=>keys.filter(k=>targets(s,k).includes(id));
 const role=s=>routes[s.michi?.findLast(r=>done(s,r.key))?.key]?.role;
 return {routes,bolts,prints,pins,keys,log,done,unlocked,choices,targets,pin,step,replay,potential,role,memory,harvest,assembly,winner};
}
if(typeof module!=='undefined')module.exports=createMichi;
