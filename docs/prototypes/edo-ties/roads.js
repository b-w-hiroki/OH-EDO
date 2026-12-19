'use strict';
// 原画 1536 × 1024 上の足元。矩形の端は歩ける。軒先、水際、橋の欄干は除く。
const Roads=(()=>{
 const rects=[
  [86,270,1450,326],[55,270,100,291],[1440,270,1471,297], // 神社と長屋の通り
  [78,621,1450,678],[52,632,87,655],                     // 井戸と市場の通り
  [262,66,315,672],[736,66,798,962],[1395,276,1445,669], // 三本の路地と橋
  [148,211,189,280],[1346,229,1373,285],                // 鳥居と庭の入口
  [473,605,629,634],[624,566,639,633],                  // 井戸端
  [874,602,1305,628],[1072,560,1085,612],               // 魚屋と青物屋
  [157,898,747,906],[303,874,384,900],[485,883,509,903],// 茶屋の縁台の前
  [785,870,1000,875],[960,860,1339,873],[1113,859,1169,913] // 蔵、河岸と石段
 ];
 const contains=([l,t,r,b],{x,y})=>l<=x&&x<=r&&t<=y&&y<=b;
 const inside=p=>rects.some(rect=>contains(rect,p));
 const clamp=(n,min,max)=>Math.max(min,Math.min(n,max));
 function nearest({x,y}){
  let best=Infinity,answer;
  for(const [l,t,r,b] of rects){
   const px=clamp(x,l,r),py=clamp(y,t,b);
   const d=(px-x)**2+(py-y)**2;
   if(d<best){best=d;answer={x:px,y:py}}
   if(!d)break;
  }
  return answer;
 }

 // 線分のうち各矩形の中にある区間を集め、始点から終点まで途切れないか調べる。
 // 両端が通路でも、斜め移動で建物の角を突っ切る場合がある。
 function clear(a,b){
  const dx=b.x-a.x,dy=b.y-a.y,spans=[];
  for(const [l,t,r,bottom] of rects){
   let lo=0,hi=1;
   if(dx){
    lo=Math.max(lo,((dx>0?l:r)-a.x)/dx);
    hi=Math.min(hi,((dx>0?r:l)-a.x)/dx);
   }else if(a.x<l||a.x>r)continue;
   if(dy){
    lo=Math.max(lo,((dy>0?t:bottom)-a.y)/dy);
    hi=Math.min(hi,((dy>0?bottom:t)-a.y)/dy);
   }else if(a.y<t||a.y>bottom)continue;
   if(lo===0&&hi===1)return true;
   if(lo<=hi)spans.push([lo,hi]);
  }
  let reach=0;
  for(const [lo,hi] of spans.sort((s,t)=>s[0]-t[0])){
   if(lo>reach+1e-10)return false;
   reach=Math.max(reach,hi);
   if(reach>=1)return true;
  }
  return false;
 }

 // 同じ道を使う手動移動。斜めに押し続けても壁に沿って進める。
 function move(start,dx,dy){
  let p=nearest(start);
  const n=Math.max(1,Math.ceil(Math.hypot(dx,dy)/3));
  for(let i=0;i<n;i++){
   const q={x:p.x+dx/n,y:p.y+dy/n};
   if(clear(p,q)){p=q;continue}
   for(const axis of ['x','y']){
    const to={...p,[axis]:q[axis]};
    if(clear(p,to)){p=to;continue}
    for(const rect of rects){
     if(!contains(rect,p))continue;
     const j=axis==='x'?0:1;
     p[axis]=clamp(q[axis],rect[j],rect[j+2]);
    }
   }
  }
  return p;
 }

 // 道路の内角が270°になる角だけを経由点にする。隣り合う矩形の重なりも考慮。
 const edges=axis=>new Set(rects.flatMap(r=>[r[axis],r[axis+2]]));
 const corners=[];
 for(const x of edges(0))for(const y of edges(1)){
  let n=0;
  for(const dx of [-0.25,0.25])for(const dy of [-0.25,0.25]){
   if(inside({x:x+dx,y:y+dy}))n++;
  }
  if(n===3)corners.push({x,y});
 }
 const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
 const graph=corners.map(a=>corners.map(b=>clear(a,b)?distance(a,b):Infinity));
 function route(start,end){
  const a=nearest(start),b=nearest(end);
  if(clear(a,b))return [b];
  // ダイクストラ法。出発点と目的地への直線だけタップの都度計算する。
  const cost=corners.map(c=>clear(a,c)?distance(a,c):Infinity);
  const prev=corners.map(()=>-1),done=new Set();
  let best=Infinity,last=-1;
  while(true){
   let i=-1,smallest=best;
   for(let j=0;j<cost.length;j++){
    if(!done.has(j)&&cost[j]<smallest){i=j;smallest=cost[j]}
   }
   if(i===-1)break;
   done.add(i);
   const total=smallest+distance(corners[i],b);
   if(total<best&&clear(corners[i],b)){best=total;last=i}
   for(let j=0;j<cost.length;j++){
    const price=smallest+graph[i][j];
    if(price<cost[j]){cost[j]=price;prev[j]=i}
   }
  }
  if(last===-1)return [];
  const path=[b];
  for(let i=last;i!==-1;i=prev[i])path.push({...corners[i]});
  return path.reverse();
 }
 // Pick a place to stand beside the speaker, even when two people share a shop.
 function beside(start,person,others){
  let best=Infinity,answer=person;
  for(const [x,y] of [[72,0],[-72,0],[62,34],[-62,34],[0,83],[0,-83],[46,-64],[-46,-64]]){
   const q=nearest({x:person.x+x,y:person.y+y});
   if(distance(person,q)<60||distance(person,q)>87||!clear(q,person))continue;
   const path=route(start,q);
   if(!path.length)continue;
   const crowded=others.some(p=>distance(p,q)<60);
   const length=path.reduce((n,p,i)=>n+distance(i?path[i-1]:start,p),0);
   const cost=length+(crowded?3000:0)+(Math.abs(q.x-person.x)<53?75:0);
   if(cost<best){best=cost;answer=q}
  }
  return answer;
 }
 return {rects,inside,nearest,move,route,beside};
})();
if(typeof module!=='undefined')module.exports=Roads;
