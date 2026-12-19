'use strict';
// Eight overlapping pursuits. Only completed work pays. The town clock belongs to Meet.
function createWays(people){
 const mini=(typeof module==='undefined'?createMiniWays:require('./miniways.js'))();
 const keys=['merchant','monk','ronin','dojo','courier','clerk','evil','hero'];
 const names={merchant:'商人',monk:'僧侶',ronin:'野武士',dojo:'道場・流派',courier:'飛脚',clerk:'役人・代官',evil:'悪代官',hero:'悪代官退治'};
 const evidence={books:'帳簿',voice:'証言',cargo:'荷印'};
 const fresh=()=>({heat:0,proof:[],school:'',ranks:Object.fromEntries(keys.map(k=>[k,0])),
  title:'',last:{},runs:{},judgment:''});
 function add(p,r){
  const k=r.key;
  if(!r.role){
   const run=p.runs[k]??={day:r.day,steps:[]};
   run.steps.push(r.action);
   return;
  }
  delete p.runs[k];p.last[k]=r;p.ranks[k]++;p.title=r.role;
  if(r.school)p.school=r.school;
  if(r.proof&&!p.proof.includes(r.proof))p.proof.push(r.proof);
  p.heat=Math.min(3,Math.max(0,p.heat+r.heat));
  if(k==='hero'){p.proof=[];p.heat=r.action==='deal'?3:0;p.judgment=r.action}
 }
 // Live logs only grow via step or get replaced by replay. Never trust a saved profile.
 const profiles=new WeakMap();
 function index(rows,p){
  profiles.set(rows,{length:rows.length,tail:rows.at(-1),p});
 }
 function current(s){
  const saved=profiles.get(s.ways);
  if(saved&&saved.length===s.ways.length&&saved.tail===s.ways.at(-1))return saved.p;
  const p=fresh();
  for(const r of s.ways||[])add(p,r);
  return p;
 }
 // Callers may keep a snapshot while another job is started or completed.
 function profile(s){
  const p=current(s),runs={},last={};
  for(const key of Object.keys(p.runs)){
   const r=p.runs[key];
   runs[key]={day:r.day,steps:r.steps.slice()};
  }
  for(const key of Object.keys(p.last))last[key]={...p.last[key]};
  return {...p,runs,last,proof:p.proof.slice(),ranks:{...p.ranks}};
 }
 const task=(at,title,text,options,html='')=>({at,title,text,options,html});
 const option=(id,label,hint='',end)=>({id,label,hint,end});
 const reward=(role,earned,line,proof='',heat=0)=>({role,earned,line,proof,heat});
 const miss=(id,label,note)=>({id,label,miss:note});
 // The postal relay is a little route through the live map. Visits follow people if they move.
 function courier(run){
  const {day,rank,steps}=run;
  const legs=(day+2*rank)%2?[['kinu','child'],['kuma','boat']]:[['sue','otaki'],['child','kuma']];
  if(!steps.length){
   const routes=legs.map(([via,to],i)=>option(i?'port':'town',people[via].name+' → '+people[to].name,i?'荷印':'証言'));
   return task('osumi','飛脚の継ぎ立て','一番文を頼むよ。どちらの便で走る？',routes);
  }
  const port=steps[0]==='port',ids=legs[port?1:0],stamp=(day+rank+Number(port))%3;
  const marks=['月','松','梅'];
  if(steps.length===1)return task(ids[0],'継ぎ場の割り印','宛先は'+people[ids[1]].name+'。割り印の相方を選ぼう。',
   marks.map((name,i)=>i===stamp?option('seal'+i,name+'の印'):miss('seal'+i,name+'の印','封の印をよく見て。文はまだ渡していないよ。')),
   '<div class="way-seal"><b>'+marks[stamp]+'</b>　飛脚の封</div>');
  return task(ids[1],'最後のひと走り','「'+marks[stamp]+'の封だね。走ってくれた礼に、一つ話そう」',[
   option('deliver','封を切らずに届ける','6文',reward(rank?'千里飛脚':'飛脚',6,
    port?'俵に押された蔵の印を、受取人が写してくれた。':'受取人が、昨晩の裏口で見たことを話してくれた。',port?'cargo':'voice'))]);
 }
 function clerk(run,p){
  const n=2+(run.day+run.rank)%3,m=7-n;
  if(!run.steps.length){
   const text='今日は七俵の手習いだ。一軒に一俵。長屋には何俵？';
   const row=(name,count)=>'<div><b>'+name+'</b>'+'<i aria-hidden="true"></i>'.repeat(count)+'<span>'+count+'軒</span></div>';
   return task('sue','役所の蔵勘定',text,[2,3,4].map(i=>i===n?option('rice'+i,i+'俵'):
    miss('rice'+i,i+'俵','長屋の軒数を数えよう。余りは河岸の分だ。')),
    '<div class="way-houses">'+row('長屋',n)+row('河岸',m)+'</div>');
  }
  const high=run.rank>0||p.ranks.hero>0;
  return task('otaki','お救い米の差配','長屋に'+n+'俵、河岸に'+m+'俵。蔵の控えだけ、数が合わない。',[
   option('inspect','米を配り、帳簿を調べる',high?'代官':'手代',reward(high?'代官':'代官所の手代',5,
    (high?'自分の判で米蔵を開けた。':'手代に取り立てられた。次の勤めで代官を任される。')+
    (p.heat?'帳簿を正し、疑いが一つ晴れた。':'蔵の帳簿の写しを得た。'),'books',-1))]);
 }
 function evil(run,p){
  if(!run.steps.length)return task('otaki','山吹屋の菓子折り','「お役人さま。明日の蔵改め、ひとつよしなに」',[
   option('box','袖の下を受け取る','悪代官への道'),
   option('return','突き返して中身を改める','帳簿',reward('清廉な役人',2,'底板から二重帳簿が出てきた。町の疑いも少し晴れた。','books',-1))]);
  const risk=p.heat?2:1;
  const more=option('double','もう一箱ねだる','12文・疑い＋2か没収',reward('悪代官',12,'二箱とも懐へ。帰り道、背後で瓦を踏む音がした。','',2));
  more.risk=risk;
  more.bust=reward('詮議中の悪代官',0,'見回りだ！　菓子折りは没収。役所で身の潔白を取り戻すか、不正を訴えよう。','',3);
  return task('sue','山吹色の菓子','二箱目を待つ間に見つかると、両方没収だ。見回りの確率は'+(risk===1?'三分の一。':'三分の二。'),[
   option('pocket','一箱で手を打つ','5文・疑い＋1',reward('悪代官',5,'菓子折りの底に小判。町の視線が冷たくなった。','',1)),more]);
 }
 function scandal(p){
  const i=p.ranks.hero;
  return {lord:['鷺沼玄蕃','黒江主水','蛇塚頼母'][i%3],sent:9+i%4,lost:2+(i+1)%3};
 }
 function hero(run,p){
  const {lord,sent,lost}=scandal(p),got=sent-lost;
  const pairs={compare:['books','cargo'],tally:['voice','cargo'],witness:['books','voice']};
  if(!run.steps.length){
   const options=Object.entries(pairs).filter(([,ids])=>ids.every(id=>p.proof.includes(id)))
    .map(([id,ids])=>option(id,ids.map(v=>evidence[v]).join('と'),'白洲へ'));
   if(p.school)options.push(option('duel'+p.school,'用心棒と立ち合う',mini.schools[p.school]));
   else if(p.ranks.ronin)options.push(option('duelroad','用心棒と立ち合う','峠の経験'));
   return task('child','消えたお救い米','「'+lord+'の悪事を暴こう。どの手でいく？」',options);
  }
  if(run.steps.length===1){
   const path=run.steps[0];
   if(path.startsWith('duel')){
    const style=path.slice(4),n=run.day+run.rank;
    const mode=style==='road'?'ronin':'dojo';
    // Reuse the actual footwork learned in the dojo, or the guard's parry.
    const test=mini.stage(mode,{day:n,rank:0,steps:mode==='ronin'?['guard']:[],school:style});
    const intro=mode==='ronin'?'峠で見た構えだ。':'いつもの稽古を思い出せ。';
    return task('kuma','証人を守れ',intro+test.text.replace('弟子に空いた道を示そう','空いた道を抜けよう').replace('弟子','用心棒').replace('野武士','用心棒'),
     test.options.map(o=>({...o,id:'win'+o.id})));
   }
   const data={compare:['何俵が抜かれた？',lost],tally:['蔵を出たのは何俵だ？',sent],witness:['町へ届いたのは何俵だ？',got]};
   const [text,n]=data[run.steps[0]];
   const clues={books:'蔵出し '+sent+'俵',voice:'横流し '+lost+'俵',cargo:'到着 '+got+'俵'};
   const html='<div class="way-clues">'+pairs[run.steps[0]].map(k=>'<div>'+evidence[k]+'<b>'+clues[k]+'</b></div>').join('')+'</div>';
   return task('sue','白洲の対決',text,[0,1,2].map(i=>{
    const value=n+i-(sent+lost)%3;
    return value===n?option('show'+value,value+'俵'):miss('show'+value,value+'俵','蔵出しから横流し分を引くと、到着した数だ。');
   }),html);
  }
  const judgment=lord+'はお役御免。隠した米を町の蔵に戻した。';
  const lead=run.steps[0].startsWith('duel')?'用心棒が退き、証人が白洲へ。':'';
  return task('sue','悪代官を追い詰めた',lead+lord+'「ま、待て。そなたも役目が欲しいのであろう？」',
   p.heat?[option('confess','自分の悪事も明かす','出直す',reward('出直しの義人',0,judgment+'自分も裁きを受け、町のために出直す。')),
    option('deal','証拠を渡して手を組む','10文・疑い最大',reward('影の代官',10,lord+'と杯を交わした。町に米は戻らない。源太は黙って背を向けた。','',3))]:
    [option('rescue','町人たちに米を返す','義人',reward('江戸の義人',7,judgment+'町のみんなが戸口で待っていた。')),
     option('office','後任の代官を引き受ける','仕官',reward('代官',5,judgment+'今度は自分の判で町を守る番だ。'))]);
 }
 function present(day,k,p){
  if(!keys.includes(k)||p.last[k]?.day===day)return null;
  if(k==='evil'&&(!p.ranks.clerk&&!p.ranks.hero||p.heat>=3))return null;
  if(k==='hero'&&p.proof.length<2)return null;
  const run={day,steps:[],rank:p.ranks[k],school:p.school,...p.runs[k]};
  return ({courier,clerk,evil,hero})[k]?.(run,p)??mini.stage(k,run);
 }
 const stage=(s,k)=>present(s.day,k,current(s));
 function apply(s,p,key,action,at,roll,market,jobs){
  const ui=present(s.day,key,p);
  if(!ui||ui.at!==at||!s.met.includes(at))return false;
  const opt=ui.options.find(o=>o.id===action);
  if(!opt||opt.miss)return false;
  const rec={day:s.day,key,action,at,jobs,market,role:'',earned:0};
  let end=opt.end;
  if(opt.risk){
   if(!Number.isInteger(roll)||roll<0||roll>2)return false;
   rec.lot=roll;
   if(roll<opt.risk)end=opt.bust;
  }else if(roll!==undefined)return false;
  if(end)Object.assign(rec,{role:end.role,earned:end.earned,proof:end.proof||'',heat:end.heat||0,school:end.school||''});
  s.ways.push(rec);add(p,rec);
  return rec;
 }
 function step(s,key,action,at,roll=Math.random()){
  if(!Number.isFinite(roll)||roll<0||roll>=1)return false;
  const lot=key==='evil'&&action==='double'?Math.floor(roll*3):undefined;
  const p=current(s),rec=apply(s,p,key,action,at,lot,s.market.length,s.history.length);
  if(!rec)return false;
  s.coin+=rec.earned;index(s.ways,p);
  return {...rec};
 }
 // Only choices and their positions in the other logs are needed to replay rewards.
 function pack(rows){
  return rows.map(r=>{
   const row=[r.day,r.key,r.action,r.at,r.jobs,r.market];
   if(r.lot!==undefined)row.push(r.lot);
   return row;
  });
 }
 function unpack(row){
  const [day,key,action,at,jobs,market,lot]=row;
  const draw=key==='evil'&&action==='double';
  if(row.length!==(draw?7:6))throw Error('生き方の記録の長さ');
  return {day,key,action,at,jobs,market,lot};
 }
 function replay(s,rows=[],market=[]){
  if(!Array.isArray(rows)||!Array.isArray(market)||rows.length>s.day*keys.length*6)throw Error('生き方の記録');
  const p=fresh(),at={ways:[],day:1,met:s.met};
  let jobs=0,sales=0;
  const compact=Array.isArray(rows[0]);
  for(const row of rows){
   if(Array.isArray(row)!==compact)throw Error('生き方の記録の形式');
   const r=compact?unpack(row):row;
   if(!r||!Number.isInteger(r.day)||r.day<at.day||r.day>s.day||
    !Number.isInteger(r.jobs)||r.jobs<jobs||r.jobs>s.history.length||
    !Number.isInteger(r.market)||r.market<sales||r.market>market.length||
    s.history[r.jobs-1]?.day>r.day||s.history[r.jobs]?.day<r.day||
    market[r.market-1]?.day>r.day||market[r.market]?.day<r.day||
    market[r.market-1]?.steps>r.jobs||market[r.market]?.steps<r.jobs)throw Error('生き方の日付');
   at.day=r.day;jobs=r.jobs;sales=r.market;
   if(!apply(at,p,r.key,r.action,r.at,r.lot,sales,jobs))throw Error('生き方の順序');
  }
  s.ways=at.ways;index(s.ways,p);
 }
 function memory(s,id,busy=false){
  const p=current(s),last=s.ways?.findLast(r=>r.role);
  if(!last)return '';
  if(p.heat&&id==='osumi'){
   const wrong=s.ways.findLast(r=>r.heat>0);
   if(p.heat>=3)return '役所の見回りが、あんたを捜していたよ。';
   return wrong?.key==='ronin'?'峠で荷車を襲ったって、本当なのかい？':'菓子折りの噂、本当なのかい？';
  }
  if(id==='child'&&p.last.hero)return p.judgment==='deal'?'あの米はどこへ行ったのさ。おいら、あの晩のことを忘れないぞ。':'ほかほかの飯だ！　あのときはありがとう、たろう。';
  if(p.school&&id==='kuma')return mini.schools[p.school]+'の門を叩きたいって、若い衆が来てたぜ。';
  if(!busy&&id===last.at)return last.key==='evil'&&last.heat>0?'菓子折りの件は、くれぐれも内密に。':last.role+'のたろう、今度も頼りにしてるよ。';
  return '';
 }
 return {keys,names,evidence,schools:mini.schools,profile,stage,step,pack,replay,scandal,memory};
}
if(typeof module!=='undefined')module.exports=createWays;
