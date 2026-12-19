'use strict';
// オフライン持ち出し版。Git の town.html と三つの設計資料は単独でも読める。
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),vm=require('node:vm');
const read=(name,encoding='utf8')=>fs.readFileSync(path.join(__dirname,name),encoding);
const {parse}=require(process.env.MARKED_PATH||'marked');
const files={'OH-EDO-core-v03.md':'core','lives.md':'lives','town-seasons.md':'towns'};
let html=read('town.html').replace('<link rel="stylesheet" href="menu.css">',()=>'<style>'+read('menu.css')+'</style>');
// The separate walking game lives beside the sources in a checkout only.
html=html.replace(/<a class="stroll"[^>]*>.*?<\/a>/,'');
assert(!html.includes('href="walk.html"'));
let documents=0;
html=html.replace(/<article><a href="([^"]+\.md)">.*?<\/a><\/article>/g,(_,name)=>{
 assert.ok(files[name]);documents++;
 const doc=parse(read(name)).replace(/<h([12])>/g,(_,n)=>'<h'+(+n+1)+'>').replace(/<\/h([12])>/g,(_,n)=>'</h'+(+n+1)+'>')
  .replace(/<a href="([^"]+)">(.*?)<\/a>/g,(_,file,label)=>files[file]?'<a href="#'+files[file]+'">'+label+'</a>':label);
 return '<article>'+doc+'</article>';
});
assert.equal(documents,3);
html=html.replace(/url\((art\/\w+\.webp)\)/g,(_,file)=>'url(data:image/webp;base64,'+read(file,null).toString('base64')+')')
 .replace(/<script src="(town|rain|menu)\.js"><\/script>/g,(_,name)=>'<script>\n'+read(name+'.js')+'\n</script>');
assert.equal(html.match(/data:image\/webp/g).length,3);
assert.doesNotMatch(html,/src="|href="(?!#)|url\(art\/|libfile_|file:\/\//);
new vm.Script([...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m=>m[1]).join('\n'));
fs.writeFileSync(path.join(__dirname,'OH-EDO-life.html'),html);
console.log('PASS 江戸の一日と設計資料3本を同梱',Buffer.byteLength(html),'bytes');
