'use strict';
// Eight overlapping pursuits. Only completed work pays. The town clock belongs to Meet.
function createWays(people){
 const mini=(typeof module==='undefined'?createMiniWays:require('./miniways.js'))();
 const keys=['merchant','monk','ronin','dojo','courier','clerk','evil','hero'];
 const names={merchant:'商人',monk:'僧侶',ronin:'野武士',dojo:'道場・流派',courier:'飛脚',clerk:'役人・代官',evil:'悪代官',hero:'悪代官退治'};
 const evidence={books:'帳簿',voice:'証言',cargo:'荷印'};
 const fresh=()=>({heat:0,proof:[],school:'',ranks:Object.fromEntries(keys.map(k=>[k,0])),
  title:'',last:{},runs:{},judgment:'',first:{},guardDay:0,ventures:{}});
 function add(p,r){
  const k=r.key;
  if(!r.role){
   const run=p.runs[k]??={day:r.day,steps:[]};
   if(r.action==='crossroads')run.lot=r.lot;
   if(r.friend)Object.assign(run,{friend:r.friend,line:r.line});
   run.steps.push(r.action);
   return;
  }
  delete p.runs[k];p.last[k]=r;p.ranks[k]++;p.title=r.role;
  p.first[k]??=r.day;
  if(k==='ronin'&&r.proof==='cargo'&&!p.guardDay)p.guardDay=r.day;
  if(r.venture)p.ventures[k]={...r.venture,day:r.day,visits:0};
  if(r.pupil)Object.assign(p.ventures[k],{pupil:r.pupil,bond:r.action,joined:r.day});
  if(r.turn)Object.assign(p.ventures[k],{turn:r.turn,incident:r.incident,turned:r.day});
  if(r.legacy)Object.assign(p.ventures[k],{legacy:r.legacy,legacyDay:r.day});
  if(r.ventureWork&&p.ventures[k])p.ventures[k].visits++;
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
   runs[key]={...r,steps:r.steps.slice()};
  }
  for(const key of Object.keys(p.last)){
   const r=p.last[key];
   last[key]={...r,...(r.venture?{venture:{...r.venture}}:{})};
  }
  const ventures=Object.fromEntries(Object.entries(p.ventures).map(([k,v])=>[k,{...v}]));
  return {...p,runs,last,ventures,first:{...p.first},proof:p.proof.slice(),ranks:{...p.ranks}};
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
 // Shared ventures use only the chronological career log. Founding choices
 // become enduring town landmarks; later work earns a day's role, never a
 // second payment on top of the original role. No startup fee is charged:
 // the two experienced partners contribute the boat, materials or room.
 const ventures={
  merchant:{
   host:'otaki',partner:'boat',x:1254,y:413,need:'courier',
   start:'荷問屋を開く相談',intro:'辰さんの舟と、お滝の得意先をつなごう。',
   discuss:'舟と荷の約束',question:'辰「舟は任せてくれ。大口の荷を毎朝運ぶか、小さな店も乗せるかい？」',
   modes:{
    earn:{name:'河岸問屋',at:'otaki',choice:'大口の荷を請ける',hint:'10文・大商い',found:'お滝が荷札に店の印を押した。辰の舟が、毎朝の荷を運ぶことになった。',proof:''},
    care:{name:'共同問屋',at:'osumi',choice:'小さな店の荷もまとめる',hint:'5文・町の帳簿',found:'お澄が小さな店の荷札を集めた。みんなで使える舟便が始まった。',proof:'books'}
   },work:'舟便の荷を引き受ける',
   service:{
    earn:{at:'boat',title:'大口の定期便',line:'辰「大口の荷は揃った。今日の空きにも荷を積めるぞ」',choice:'空きも商家の荷で埋める',earned:10,done:'辰と積み荷を送り出した。大きな商いになった。',care:'困った店の荷を載せる',aid:5,pledge:'小さな店にも舟便が届いた。帳簿を預かった。',proof:'books'},
    care:{at:'osumi',title:'町の共同便',line:'お澄「小さな店から荷札が集まった。今日はどんな便にする？」',choice:'取りまとめ賃を受け取る',earned:7,done:'共同便の手間賃を分け合った。',care:'困っている店を先に載せる',aid:2,pledge:'店を休まずに済んだと皆が礼を言った。帳簿を預かった。',proof:'books'}
   },
   talk:{
    earn:{otaki:'河岸問屋の荷札がまた増えたよ。辰さんに舟を頼もう。',boat:'河岸問屋の印を見れば、河岸の者はあんたの荷だとすぐ分かる。'},
    care:{otaki:'共同問屋の評判だよ。小さな店まで舟便を頼むようになったね。',boat:'共同問屋の舟を待っている店がある。あんたの顔で続けられる便だ。'}
   }
  },
  dojo:{
   host:'kuma',partner:'boat',x:973,y:421,need:'guard',
   start:'門弟たちの組を作る相談',intro:'身につけた武芸を、弟子たちと町で役立てよう。',
   discuss:'門弟に任せる役目',question:'辰「門弟も頼もしくなった。荷駄の護衛か、町の夜回りか、どちらを務める？」',
   modes:{
    earn:{name:'門弟護衛組',at:'otaki',choice:'荷駄を守る組にする',hint:'9文・護衛の契約',found:'お滝と護衛の契約を結んだ。門弟にも分け前が渡り、仕事を任せられるようになった。',proof:'cargo'},
    care:{name:'町の見回り組',at:'sue',choice:'町を見回る組にする',hint:'4文・町の安心',found:'おかみさんが門弟の組を町内に紹介した。夜道を恐れていた人も安心した。',proof:'voice'}
   },work:'門弟と勤めに出る',
   service:{
    earn:{at:'boat',title:'荷駄の護衛',line:'辰「門弟と一緒に、大事な荷を無事に通してくれ」',choice:'隊を組んで商家の荷を守る',earned:9,done:'門弟が声を掛け合い、荷車は無事に河岸へ着いた。',care:'お救い米を優先して守る',aid:4,pledge:'米の荷を町へ届け、蔵の荷印を写した。',proof:'cargo'},
    care:{at:'sue',title:'町の夜回り',line:'おかみさん「今夜もあんたと門弟がいれば安心だね」',choice:'組で見回りを引き受ける',earned:6,done:'町の人が夜番の謝礼を出し合ってくれた。',care:'不安な家を訪ねて話を聞く',aid:1,pledge:'灯りが消えた軒先で話を聞いた。米の噂の証言を預かった。',proof:'voice'}
   },
   talk:{
    earn:{kuma:'門弟護衛組をよく鍛えてくれた。今度はあいつらにも仕事を任せてやろう。',boat:'門弟護衛組には、安心して荷を任せられるぜ。'},
    care:{kuma:'町の見回り組のおかげで、店を閉める時刻が来ても安心だ。',boat:'夜回りの足音を聞くと、舟を降りる人もほっとするようだ。'}
   }
  },
  monk:{
   host:'kinu',partner:'sue',x:1101,y:179,need:'clerk',
   start:'寺で人を支える相談',intro:'寺で聞いた声と、お役所で学んだ米の差配を結ぼう。',
   discuss:'寺の一間をどう使う',question:'おかみさん「寺の一間を借りられるよ。手習いの場にするか、米のない人を迎えるかね？」',
   modes:{
    earn:{name:'寺子屋',at:'child',choice:'手習いの部屋を開く',hint:'6文・学びの場',found:'源太が初めて自分の名を書いた。手習いの部屋に子らの声が響く。',proof:''},
    care:{name:'施米所',at:'osumi',choice:'米を分かち合う場を開く',hint:'3文・町の証言',found:'お澄が釜に火を入れた。困ったときに立ち寄れる一間が町にできた。',proof:'voice'}
   },work:'寺の仲間と一日を過ごす',
   service:{
    earn:{at:'child',title:'手習いの日',line:'源太「今日はおいらも、下の子たちに教えてみるよ！」',choice:'手習いの子を受け持つ',earned:7,done:'源太たちが字を写した。師匠への謝礼を受け取った。',care:'払えない子にも教える',aid:2,pledge:'通えずにいた子も筆を持てた。親から町の証言を聞いた。',proof:'voice'},
    care:{at:'osumi',title:'施米の日',line:'お澄「寺に集めた米、今日はどう分けようかね？」',choice:'米を量り分ける',earned:5,done:'集めた米を分けた。寺から手間賃を受け取った。',care:'困っている家まで届ける',aid:0,pledge:'外に出られない人にも米を届けた。町の証言を聞いた。',proof:'voice'}
   },
   talk:{
    earn:{kinu:'寺子屋の子らが、昨日覚えた字を見せてくれたよ。',sue:'寺子屋に子を通わせたいという親が、長屋にも増えてね。'},
    care:{kinu:'施米所を頼る人が、少しずつ自分から手伝いに来てくれるね。',sue:'米がない晩も長屋で助け合えるようになった。あんたが結んだ縁だね。'}
   }
  }
 };
 // Only yesterday's settled accounts can influence an introduction.
 const circles={
  merchant:{job:'letter',friend:'shin',other:'monk',lead:'新六の口利きで舟便を開く',
   line:'新六「きぬさんの娘の文、届けてくれたろ。今度は俺があんたの名を売る番だ」',
   later:'隣町からの大口注文',ask:'新六「舟一艘を貸し切りたいってさ。待ちな、寺の米俵もまだ積み場にあるぞ」',
   cash:'貸し切りで隣町へ',cashRole:'隣町御用の荷主',cashEnd:'隣町の蔵に、あんたの荷札が並んだ。次からも船賃を弾むそうだ。',
   give:'寺の米を先に運ぶ',giveEnd:'米俵の上に、きぬからの手紙だ。「寺の一間を一緒に使いませんか」'},
  monk:{job:'water',friend:'osumi',other:'dojo',lead:'お澄の口利きで寺を借りる',
   line:'お澄「源太と水を運び始めてから、朝の粥を待つ子が増えてね。きぬさんが寺の一間を見つけてくれたよ」',
   later:'茶屋の裏の小さな列',ask:'お澄「子らの帰りが遅くてね。夕餉の仕出しを請けるか、暗い道を送ってやるかい？」',
   cash:'長屋の夕餉を請ける',cashRole:'長屋の賄い役',cashEnd:'膳が空になるたび、次の注文が入る。長屋から毎度の礼を受け取れるようになった。',
   give:'子らを家まで送り届ける',giveEnd:'帰り道、熊さんが提灯を掲げていた。「明日からうちの門弟も連れてってくれ」'},
  dojo:{job:'proof',friend:'news',other:'merchant',lead:'瓦版屋の口利きで組を作る',
   line:'瓦版屋「一文と十文の刷り違い、助かったよ。あのとき守った魚屋の熊さんが、あんたを組の頭にってさ」',
   later:'瓦版に載らなかった話',ask:'瓦版屋「祭りの警固に大枚が出る。だが河岸じゃ、店を狙う押し売りに手を焼いてるんだ」',
   cash:'祭りの警固を請ける',cashRole:'祭礼の警固頭',cashEnd:'見事な采配が瓦版の一面を飾った。以来、警固の礼には色がつく。',
   give:'店先に門弟を立たせる',giveEnd:'お滝が門弟に茶を出した。「明日、うちへおいで。舟を一艘、任せたいんだ」'}
 };
 function introduction(day,k,p,history){
  if(!Object.hasOwn(circles,k)||p.heat>=2)return null;
  const c=circles[k];
  const h=history?.find(h=>h.id===c.job&&h.day<day);
  if(h&&(h.how==='tie'||(p.first[k]&&p.first[k]<day))){
   return {friend:c.friend,title:c.lead,line:h.how==='tie'?c.line:
    people[c.friend].name+'「あの仕事ぶりは忘れないよ。腕も磨いたそうだね。あんたを先方に推しておいたよ」'};
  }
  const source=Object.keys(circles).find(a=>circles[a].other===k&&p.ventures[a]?.legacy==='give'&&p.ventures[a].legacyDay<day);
  if(!source){
   const partner=Object.keys(pupils).find(a=>pupils[a].next===k&&p.ventures[a]?.turn==='together'&&p.ventures[a].turned<day);
   if(!partner)return null;
   const v=p.ventures[partner],friend=v.pupil;
   return {friend,title:people[friend].name+'の推薦',line:people[friend].name+'「'+incidents[v.incident].title+'、あの時の働きを見た人がいるよ。'+people[ventures[k].host].name+'に会ってみな」'};
  }
  const v=p.ventures[source];
  return {friend:v.host,title:v.name+'からの紹介',line:people[v.host].name+'「'+v.name+'での働き、みんな見てたよ。'+people[ventures[k].host].name+'があんたに頼みたいことがあるってさ」'};
 }
 function tomorrow(s,h){
  const k=Object.keys(circles).find(k=>circles[k].job===h.id);
  if(!k||current(s).ventures[k]||current(s).runs[k])return '';
  if(current(s).heat>=2)return '町の疑いが晴れたら、口を利けそうだよ。';
  const v=ventures[k],c=circles[k];
  return h.how==='tie'?'明日、'+people[v.host].name+'を訪ねて。'+people[c.friend].name+'が口を利いてくれるよ。':
   names[k]+'の仕事も一度済ませたら、翌朝'+people[v.host].name+'を訪ねてみな。';
 }
 function unlocked(day,k,p){
  const v=ventures[k];
  if(!v||p.heat>=2||!p.first[k]||p.first[k]>=day)return false;
  const other=v.need==='guard'?p.guardDay:p.first[v.need];
  return !!other&&other<day;
 }
 // An opening belongs to a specific shop. The invitation survives a missed day.
 const pupils={
  merchant:{next:'dojo',id:'osumi',title:'お澄の空っぽの重箱',ask:'お澄「売れ残りを捨てたくないんだ。舟で向こう岸にも届けられないかね？」',
   share:'茶屋に舟の半分を貸す',solo:'別々の舟で客を競う',trade:'弁当船の船主',good:'お澄が舟べりに品書きを結んだ。二人で初めて向こう岸へ渡った。',bad:'お澄は古い小舟を借りた。明日から同じ河岸に二つの店が並ぶ。',tool:'お澄の弁当船',daily:'二艘で朝市を回る',proof:'books'},
  monk:{next:'merchant',id:'child',title:'源太の小さな硯',ask:'源太「井戸で待つ間に字を覚えたよ。おいらも誰かに教えちゃだめかい？」',
   share:'寺の一間を一緒に使う',solo:'井戸端に別の教場を開く',trade:'井戸端の読み手',good:'源太の初めての生徒は、自分の名を書きたい魚屋だった。',bad:'井戸端に小さな机が並んだ。どちらが上手に教えられるか、源太と知恵比べだ。',tool:'源太の書いた道しるべ',daily:'子らと町の手紙を読む',proof:'voice'},
  dojo:{next:'monk',id:'sue',title:'おかみさんの拍子木',ask:'おかみさん「門弟の知らない路地なら、長屋の者が知ってるよ。夜番を任せちゃくれないかい？」',
   share:'長屋と門弟で組を作る',solo:'別の組で腕を競う',trade:'長屋の夜番頭',good:'おかみさんの合図で門弟の提灯が一つずつ灯った。',bad:'長屋の組が一足先に夜道へ出た。先に迷い人を見つけた方が勝ちだ。',tool:'おかみさんの夜番組',daily:'二組で路地を巡る',proof:'cargo'}
 };
 const incidents=[
  {title:'夕立で橋が通れない',line:'大橋の板が浮いて、帰れない人がいる。',at:'boat',help:'渡し場に人を集める',done:'辰が最後の一人を向こう岸へ送った。'},
  {title:'宵祭りの迷い人',line:'提灯の波にまぎれ、連れとはぐれた人がいる。',at:'kuma',help:'魚屋の軒先を目印にする',done:'熊さんの店に、迎えの家族が駆け込んできた。'},
  {title:'朝市から米が消えた',line:'一番舟が遅れた。長屋の朝飯に米が足りない。',at:'otaki',help:'蔵の残りを分けてもらう',done:'お滝が俵を開き、長屋の竈に火が戻った。'}
 ];
 function pupilOffer(s,k){return nextPupil(s.day,k,current(s))}
 function nextPupil(day,k,p){
  const v=p.ventures[k],c=pupils[k];
  if(!Object.hasOwn(pupils,k)||!v||v.turn||p.runs[k]||p.last[k]?.day===day)return null;
  if(v.pupil&&day<v.joined+2)return null;
  return {key:k,at:v.host,friend:c.id,title:v.pupil?c.trade+'から急ぎの報せ':c.title,
   mode:'pupil',action:v.pupil?'crossroads':'pupilStart'};
 }
 function pupilStage(k,run,p){
  const c=pupils[k],v=p.ventures[k],name=people[c.id].name;
  if(run.steps[0]==='pupilStart'){
   const make=(n,line)=>({...reward(v.name+'の親方',n,line),pupil:c.id});
   return task(c.id,c.title,c.ask,[option('shareRoof',c.share,'2文・相棒',make(2,c.good)),
    option('standAlone',c.solo,'7文・好敵手',make(7,c.bad))]);
  }
  const scene=incidents[run.lot],ally=v.bond==='shareRoof';
  if(run.steps.length===1)return task(c.id,scene.title,scene.line+'　'+name+'「'+(ally?'今度はこっちが助ける番だよ。':'今日は勝負を休んでもいいよ。')+'」',[
   option('teamUp',c.tool+'を頼る',ally?'共に町へ・9文':'和解して町へ・5文'),
   option('goAlone','自分の看板で引き受ける','独立・12文')]);
  const team=run.steps[1]==='teamUp';
  const lead=team&&!p.ventures[c.next]?'　明日から'+people[ventures[c.next].host].name+'に口を利いてくれる。':'';
  const end={...reward(team?'町の世話頭':v.name+'の総元締',team?(ally?9:5):12,
   scene.done+(team?name+'と二人の名が、町の札に並んだ。':name+'は自分の看板を掲げた。次の市でまた腕を競う。')+lead,team?c.proof:'',team?-1:0),turn:team?'together':'apart'};
  const puzzles=[
   ['一艘に三人。五人が待っている。舟は何艘いる？','二艘出す','一艘出す','まだ二人が岸に残るよ。'],
   ['迷子の目印は、赤い提灯の下に魚の絵。どの店に声をかける？','赤い提灯の魚屋','青い提灯の魚屋','提灯の色を見てみよう。'],
   ['三軒に二升ずつ。蔵には八升ある。何升残せる？','二升残す','四升残す','三軒で六升いるよ。']
  ];
  const [ask,yes,no,tip]=puzzles[run.lot];
  const choices=[option('resolveTown',yes,'',end),miss('tryTown',no,tip)];
  if((run.lot+run.day)%2)choices.reverse();
  return task(scene.at,scene.help,(team?c.tool+'が到着。':'')+ask,choices);
 }
 function companion(s,id){
  for(const [k,v] of Object.entries(current(s).ventures)){
   if(v.pupil!==id)continue;
   return pupils[k].trade+'　'+(v.turn==='together'?'今度も二人でやろう。':v.turn==='apart'?'次の勝負は譲らないよ。':v.bond==='shareRoof'?'あの日、場所を分けてくれたね。':'お互い自分の看板を守ろう。');
  }
  return '';
 }
 function ventureStarted(run){return ['ventureStart','ventureWork','patron','returnFavor','pupilStart','crossroads'].includes(run.steps[0])}
 function ventureStage(k,run,p){
  const v=ventures[k];
  if(['pupilStart','crossroads'].includes(run.steps[0]))return pupilStage(k,run,p);
  if(run.steps[0]==='returnFavor'){
   const c=circles[k],other=ventures[c.other];
   const guest=p.ventures[k].friend;
   const money={...reward(c.cashRole,14,c.cashEnd),legacy:'cash'};
   const established=!!p.ventures[c.other];
   const gift={...reward('町の世話役',3,established?'昔の仲間が駆けつけた。次からは、町を助ける日に仲間も銭を出してくれる。':c.giveEnd,'',-1),legacy:'give'};
   return task(guest,c.later,guest!==c.friend?people[guest].name+'「'+c.ask.split('「')[1]:c.ask,[
    option('takeContract',c.cash,'14文・以後の稼ぎ＋2文',money),
    option('passAlong',c.give,'3文・以後の人助け＋2文'+(established?'':'・'+people[other.host].name+'へ紹介'),gift)
   ]);
  }
  if(run.steps[0]==='ventureWork'){
   const founded=p.ventures[k],w={...v.service[founded.mode]};
   if(founded.legacy==='cash')w.earned+=2;
   if(founded.legacy==='give')w.aid+=2;
   const earn={...reward(founded.name+'の世話役',w.earned,w.done),ventureWork:true};
   const care={...reward(founded.name+'の世話役',w.aid,w.pledge,w.proof,-1),ventureWork:true};
   const c=pupils[k],team=founded.turn==='together';
   const extra=founded.turn?[option('partnerWork',team?c.daily:'独立した二組で競う',team?'6文・証拠・疑い−1':'11文',
    {...reward(team?'町の世話頭':founded.name+'の総元締',team?6:11,people[c.id].name+(team?'と仕事を終えた。二人で守った日の話が、今も町に残る。':'が先に店じまいした。「明日は負けないよ」'),team?c.proof:'',team?-1:0),ventureWork:true})]:[];
   return task(w.at,w.title,w.line,[
    option('ventureTrade',w.choice,w.earned+'文',earn),
    option('ventureAid',w.care,w.aid+'文・'+evidence[w.proof]+'・疑い−1',care),...extra
   ]);
  }
  if(run.steps[0]==='patron'&&run.steps.length===1){
   return task(run.friend,'あの日の恩返し',run.line,[option('meetPartner',people[v.partner].name+'に会いに行く')]);
  }
  if(run.steps.at(-1)==='ventureStart'||run.steps.at(-1)==='meetPartner')return task(v.partner,v.discuss,k==='dojo'&&!p.school?'辰「熊さんが近所の道場から門弟を集めてくれた。あんたは差配を頼む。荷を守るか、町を守るか？」':v.question,
   Object.entries(v.modes).map(([mode,m])=>option(mode==='earn'?'ventureEarn':'ventureCare',m.choice,m.hint)));
  const mode=run.steps.at(-1)==='ventureEarn'?'earn':'care',m=v.modes[mode];
  const earned={merchant:[10,5],dojo:[9,4],monk:[6,3]}[k][mode==='earn'?0:1];
  const site={name:m.name,mode,host:v.host,partner:v.partner};
  if(run.friend)site.friend=run.friend;
  const end={...reward(m.name+'の世話役',earned,m.found,m.proof),venture:site};
  return task(m.at,m.name+'の看板','「'+m.name+'」と名を掲げよう。札を掛ければ、この町に二人の仕事が残る。',[
   option('ventureFound','看板を掛ける','＋'+earned+'文',end)]);
 }
 function offerStart(day,k,p,history){
  const v=ventures[k];
  if(!v||p.runs[k]||p.last[k]?.day===day)return null;
  const owned=p.ventures[k];
  if(owned?.friend&&!owned.legacy&&day>=owned.day+2)
   return {key:k,at:v.host,title:circles[k].later,mode:'return',action:'returnFavor',friend:owned.friend};
  if(owned)return {key:k,at:v.host,title:v.work,mode:'work',action:'ventureWork'};
  const ref=introduction(day,k,p,history);
  if(ref)return {key:k,at:v.host,mode:'start',action:'patron',...ref};
  if(unlocked(day,k,p))return {key:k,at:v.host,title:v.start,mode:'start',action:'ventureStart'};
  return null;
 }
 function ventureOffer(s,k){
  if(!Object.hasOwn(ventures,k))return null;
  const p=current(s),run=p.runs[k],v=ventures[k];
  if(!v||p.last[k]?.day===s.day)return null;
  if(run&&ventureStarted(run)){
   const stage=ventureStage(k,run,p);
   return {key:k,at:stage.at,title:stage.title,mode:'continue',action:null};
  }
  return offerStart(s.day,k,p,s.history);
 }
 function ventureSites(s){
  const p=current(s);
  return Object.entries(p.ventures).map(([key,v])=>({...v,key,x:ventures[key].x,y:ventures[key].y}));
 }
 function ventureTalk(s,id){
  const p=current(s);
  for(const [k,v] of Object.entries(p.ventures)){
   if(v.friend===id&&v.legacy)return v.legacy==='cash'?v.name+'の評判、遠くまで届いてるよ。最初にあんたを推してよかった。':v.name+'で助けてもらった人が、今じゃ誰かを助けてるよ。';
   const line=ventures[k].talk[v.mode][id];
   if(line)return line;
  }
  return '';
 }
 function present(day,k,p,history){
  if(!keys.includes(k)||p.last[k]?.day===day)return null;
  if(k==='evil'&&(!p.ranks.clerk&&!p.ranks.hero||p.heat>=3))return null;
  if(k==='hero'&&p.proof.length<2)return null;
  const run={day,steps:[],rank:p.ranks[k],school:p.school,...p.runs[k]};
  if(ventures[k]&&ventureStarted(run))return ventureStage(k,run,p);
  const normal=({courier,clerk,evil,hero})[k]?.(run,p)??mini.stage(k,run);
  const extra=offerStart(day,k,p,history);
  if(extra){
   const v=ventures[k];
   if(extra.action==='patron'&&unlocked(day,k,p))normal.options.push(option('ventureStart',v.start,v.intro));
   if(extra.mode==='return')normal.options.push(option('ventureWork',v.work,p.ventures[k].name));
   normal.options.push(option(extra.action,extra.title,extra.friend?people[extra.friend].name+'に会う':extra.mode==='start'?v.intro:p.ventures[k].name));
  }
  const offer=nextPupil(day,k,p);
  if(offer)normal.options.push(option(offer.action,offer.title,people[offer.friend].name+'に会う'));
  return normal;
 }
 const stage=(s,k)=>present(s.day,k,current(s),s.history);
 function apply(s,p,key,action,at,roll,market,jobs){
  const ui=present(s.day,key,p,s.history);
  if(!ui||ui.at!==at||!s.met.includes(at))return false;
  const opt=ui.options.find(o=>o.id===action);
  if(!opt||opt.miss)return false;
  const rec={day:s.day,key,action,at,jobs,market,role:'',earned:0};
  if(action==='patron'){
   const ref=introduction(s.day,key,p,s.history);
   rec.friend=ref.friend;rec.line=ref.line;
  }
  let end=opt.end;
  if(action==='crossroads'){
   if(!Number.isInteger(roll)||roll<0||roll>=incidents.length)return false;
   rec.lot=roll;
  }else if(opt.risk){
   if(!Number.isInteger(roll)||roll<0||roll>2)return false;
   rec.lot=roll;
   if(roll<opt.risk)end=opt.bust;
  }else if(roll!==undefined)return false;
  if(end){
   Object.assign(rec,{role:end.role,earned:end.earned,proof:end.proof||'',heat:end.heat||0,school:end.school||''});
   if(end.venture)rec.venture={...end.venture};
   if(end.ventureWork)rec.ventureWork=true;
   if(end.legacy)rec.legacy=end.legacy;
   if(end.pupil)rec.pupil=end.pupil;
   if(end.turn){rec.turn=end.turn;rec.incident=p.runs[key].lot}
  }
  s.ways.push(rec);add(p,rec);
  return rec;
 }
 function step(s,key,action,at,roll=Math.random()){
  if(!Number.isFinite(roll)||roll<0||roll>=1)return false;
  const lot=(action==='crossroads'||key==='evil'&&action==='double')?Math.floor(roll*3):undefined;
  const p=current(s),rec=apply(s,p,key,action,at,lot,s.market.length,s.history.length);
  if(!rec)return false;
  s.coin+=rec.earned;index(s.ways,p);
  return {...rec,...(rec.venture?{venture:{...rec.venture}}:{})};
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
  const draw=action==='crossroads'||key==='evil'&&action==='double';
  if(row.length!==(draw?7:6))throw Error('生き方の記録の長さ');
  return {day,key,action,at,jobs,market,lot};
 }
 function replay(s,rows=[],market=[]){
  if(!Array.isArray(rows)||!Array.isArray(market)||rows.length>s.day*keys.length*6)throw Error('生き方の記録');
  const p=fresh(),at={ways:[],day:1,met:s.met,history:s.history};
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
 return {keys,names,evidence,schools:mini.schools,profile,stage,step,pack,replay,scandal,memory,ventureOffer,ventureSites,ventureTalk,tomorrow,pupilOffer,companion};
}
if(typeof module!=='undefined')module.exports=createWays;
