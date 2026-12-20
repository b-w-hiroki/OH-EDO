'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const read=(p,enc='utf8')=>fs.readFileSync(path.join(__dirname,p),enc);
const entry=read('walk.html').replaceAll('\r\n','\n'),css=read('walk.css').split('/* Optional artwork */');
assert.equal(css.length,2);
const source=/<script defer src="([\w-]+\.js)"><\/script>\n/g;
const files=Array.from(entry.matchAll(source),m=>m[1]);
assert.equal(files.length,12);
const scripts=files.map(p=>read(p));
new vm.Script(scripts.join('\n'));
const art=[];
const [street,gallery]=css.map(s=>s.replace(/url\((art\/[\w-]+\.webp)\)/g,(_,p)=>{
 const bytes=read(p,null);
 art.push({p,bytes});
 return 'url(data:image/webp;base64,'+bytes.toString('base64')+')';
}));
assert.deepEqual(art.slice(0,4).map(x=>x.p),['art/lanes.webp','art/neighbors.webp','art/runner.webp','art/yatai.webp']);
assert.equal(new Set(art.map(x=>x.p)).size,11);
// Inline the street and controls first. Put the seven secondary illustrations
// after the game starts. The file stays playable offline without fetch or eval.
const html=entry.replace(/^<link rel="preload" .*\n/gm,'').replace(source,'')
 .replace('<link rel="stylesheet" href="walk.css">',()=>'<style>'+street+'</style>')
 .replace('</body>',()=>scripts.map(js=>'<script>\n'+js+'\n</script>').join('\n')+
  '\n<style>'+gallery+'</style>\n</body>');
assert.doesNotMatch(html, /<script[^>]* src=|<link rel="(?:stylesheet|preload)"|(?:href="|url\()art\/|libfile_|file:\/\/|https?:\/\//i);
require('./test-walk-loop.cjs')(html);
const embedded=Array.from(html.matchAll(/data:image\/webp;base64,([A-Za-z0-9+/=]+)/g));
assert.equal(embedded.length,11);
for(const [i,m] of embedded.entries())assert(Buffer.from(m[1],'base64').equals(art[i].bytes),art[i].p);
const end=html.lastIndexOf('</script>')+'</script>'.length;
assert(embedded[3].index<end&&embedded[4].index>end);
const prefix=Buffer.byteLength(html.slice(0,end));
const initial=Buffer.byteLength(entry+css.join('/* Optional artwork */')+scripts.join(''))+
 art.slice(0,4).reduce((n,x)=>n+x.bytes.length,0);
if(process.argv.includes('--files')){
 // Only runtime files. Pipe to zip -@ from this directory.
 console.log(['walk.html','walk.css',...files,...art.map(x=>x.p)].join('\n'));
}else{
 if(!process.argv.includes('--check')){
  // Keep the last build playable even if this write fails or is interrupted.
  const out=path.join(__dirname,'OH-EDO-walk.html');
  const previous=path.join(__dirname,'OH-EDO-walk.previous.html');
  if(!fs.existsSync(out)||fs.readFileSync(out,'utf8')!==html){
   const temp=fs.mkdtempSync(path.join(__dirname,'.walk-build-'));
   try{
    const next=path.join(temp,'new.html');
    fs.writeFileSync(next,html);
    assert.equal(fs.readFileSync(next,'utf8'),html);
    if(fs.existsSync(out)){
     const copy=path.join(temp,'prior.html');
     fs.copyFileSync(out,copy);
     fs.renameSync(copy,previous);
    }
    fs.renameSync(next,out);
   }finally{fs.rmSync(temp,{recursive:true,force:true})}
  }
 }
 console.log('PASS 町を歩けば 単体版の操作と再起動、WebP 11点の原本一致。単体HTML',Buffer.byteLength(html),'bytes / ゲームコード末尾まで',prefix,'bytes / 分割版の初期構成',initial,'bytes');
}
