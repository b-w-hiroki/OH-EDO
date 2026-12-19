'use strict';
// 江戸の町の短い音。最初の有効化はタップかキー操作の中で行う。
const Oto=(()=>{
 let ctx,bus,foot=0;
 const last=Object.create(null);
 const interval={step:.18,bellLong:.14,bellShort:.11,bamboo:.08,seal:.13};
 // 復帰と休止が逆順に完了しても最後の操作に合わせる。
 function switchAudio(on){
  const output=bus;
  (on?ctx.resume():ctx.suspend()).then(()=>{
   if(on!==!!bus&&ctx.state===(on?'running':'suspended'))switchAudio(!on);
  }).catch(()=>{if(on&&bus===output)enable(false)});
 }
 function enable(on){
  if(!on){
   // 切るたびに出力を外す。未再生の音も次の「入」で鳴らさない。
   if(!bus)return false;
   const old=bus;
   bus=null;
   old.disconnect();
   switchAudio(false);
   return false;
  }
  try{
   if(!ctx||ctx.state==='closed'){
    ctx=new (globalThis.AudioContext||globalThis.webkitAudioContext)();
    bus=null;
   }
   if(!bus){
    bus=ctx.createGain();
    bus.connect(ctx.destination);
    for(const name of Object.keys(interval))delete last[name];
   }
   if(ctx.state!=='running')switchAudio(true);
   return true;
  }catch{return enable(false)}
 }
 function tone(t,hz,volume,length,bend=1){
  const osc=ctx.createOscillator(),env=ctx.createGain();
  osc.frequency.setValueAtTime(hz,t);
  if(bend!==1)osc.frequency.exponentialRampToValueAtTime(hz*bend,t+length*.45);
  env.gain.setValueAtTime(0,t);
  env.gain.linearRampToValueAtTime(volume,t+.004);
  env.gain.exponentialRampToValueAtTime(.0001,t+length);
  osc.connect(env).connect(bus);
  osc.start(t);osc.stop(t+length+.01);
 }
 // レ・ミ・ソ・ラ・シ。高い倍音だけ早く減衰させて弦をはじく。
 const phrases={meet:[392,587],win:[294,440,494,587],open:[330,392,587],miss:[330,294]};
 function play(name,index=0){
  if(!bus)return;
  const t=ctx.currentTime;
  if(Object.hasOwn(interval,name)){
   if(t-(last[name]??-1)<interval[name])return;
   last[name]=t;
  }
  if(name==='bellLong'){
   // 僅かにずらした二つの基音で梵鐘の余韻にうなりを出す。
   tone(t,196,.038,2.38);
   tone(t,197.5,.018,2.08);
   tone(t,385,.023,1.45);
   tone(t,543,.013,.78);
   tone(t,895,.011,.17,.91);
  }else if(name==='bellShort'){
   tone(t,523,.055,.29);
   tone(t,942,.02,.135);
   tone(t,1480,.013,.062,.87);
  }else if(name==='bamboo'){
   tone(t,811,.046,.087,.72);
   tone(t,1680,.019,.041,.83);
   tone(t+.018,493,.031,.104,.82);
  }else if(name==='seal'){
   tone(t,240,.061,.132,.52);
   tone(t,473,.024,.077,.64);
   tone(t+.049,328,.016,.074,.73);
  }else if(name==='step'){
   tone(t,foot++%2?225:201,.027,.088,.58);
   tone(t,585,.008,.045,.75);
  }else if(name==='tap'){
   tone(t,554,.046,.11,.73);
   tone(t,1280,.012,.052);
  }else if(name==='coin'){
   tone(t,988,.036,.16);
   tone(t+.055,1319,.032,.35);
  }else{
   const notes=name==='dango'?[[392,440,587][index]||392]:phrases[name];
   if(!Array.isArray(notes))return;
   notes.forEach((hz,i)=>{
    const at=t+i*.093,soft=name==='miss';
    tone(at,hz,soft ? .04 : .078,soft ? .21 : .48);
    tone(at,hz*2.01,.021,.135);
    tone(at,hz*3.02,.009,.069);
   });
  }
 }
 return {enable,play,enabled:()=>!!bus};
})();
