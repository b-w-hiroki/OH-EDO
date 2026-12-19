'use strict';
// 江戸の町の短い音。最初の有効化はタップかキー操作の中で行う。
const Oto=(()=>{
 let ctx,bus,lastStep=-1,foot=0;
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
    lastStep=-1;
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
  if(name==='step'){
   if(t-lastStep<.18)return;
   lastStep=t;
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
