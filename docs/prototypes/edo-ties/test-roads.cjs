'use strict';
const assert=require('node:assert/strict');
const {rects,inside,nearest,move,route}=require('./roads.js');
const pos=(x,y)=>({x,y});
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);

const spots=[
 pos(166,245),pos(550,625),pos(975,615),pos(1220,615),pos(1130,869),
 pos(343,894),pos(766,945),pos(1350,246),pos(290,68),pos(1420,470)
];
for(const p of spots)assert(inside(p),JSON.stringify(p));
for(const p of [pos(520,530),pos(610,410),pos(993,770),pos(910,928),pos(1360,897),pos(-8,620)]){
 assert(!inside(p),JSON.stringify(p));
 assert(inside(nearest(p)));
}
assert.deepEqual(nearest(pos(1000,530)),pos(1000,602));
assert.deepEqual(nearest(pos(768,1120)),pos(768,962));
assert.deepEqual(nearest(pos(780.12,967.11)),pos(780.12,962));
const a=Object.freeze(pos(790,500)),b=Object.freeze(pos(790,620));
assert.deepEqual(route(a,b),[b]);
assert.deepEqual(route(a,a),[a]);
assert.deepEqual(move(a,0,0),a);
assert.deepEqual(move(a,500,0),pos(798,500)); // 長いフレームでも壁越しに隣の道路へ飛ばない
assert(distance(move(a,40,70),pos(798,570))<1e-8);
assert(distance(move(pos(500,274),32,-41),pos(532,270))<1e-8);
assert(route(pos(315,620),pos(316,621)).length>1); // 建物の角を1pxだけかすめる

// 本体の線分クリップとは独立に全境界で線分を分割し、各区間の中点を調べる。
function checkLine(a,b){
 const dx=b.x-a.x,dy=b.y-a.y,ts=[0,1];
 for(const [l,t,r,s] of rects){
  if(dx)ts.push((l-a.x)/dx,(r-a.x)/dx);
  if(dy)ts.push((t-a.y)/dy,(s-a.y)/dy);
 }
 const ordered=ts.filter(n=>n>=0&&n<=1).sort((a,b)=>a-b);
 for(let i=1;i<ordered.length;i++){
  if(ordered[i]-ordered[i-1]<1e-10)continue;
  const t=(ordered[i]+ordered[i-1])/2;
  assert(inside(pos(a.x+t*dx,a.y+t*dy)),JSON.stringify([a,b,t]));
 }
}
let checked=0;
function checkRoute(start,target){
 const path=route(start,target);
 assert.deepEqual(path.at(-1),nearest(target));
 let last=start;
 for(const p of path){
  assert(inside(p));
  if(distance(start,nearest(target))>0)assert(distance(last,p)>0);
  checkLine(last,p);
  last=p;
 }
 checked++;
}
const centers=rects.map(([l,t,r,b])=>pos((l+r)/2,(t+b)/2));
for(const start of centers)for(const end of centers)checkRoute(start,end);
for(const start of spots)for(const end of spots)checkRoute(start,end);
// 水上、屋根、道の端、画面外へのタップも、一番近い通路までは必ず歩ける。
for(let x=-4.7;x<1560;x+=97)for(let y=-10.1;y<1100;y+=53){
 checkRoute(spots[checked%spots.length],pos(x,y));
}
console.log('PASS 江戸の道',rects.length,'区画、',checked,'経路。到達、角の迂回、壁沿い移動を確認。');
