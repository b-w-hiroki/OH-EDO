'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const read=(p,enc='utf8')=>fs.readFileSync(path.join(__dirname,p),enc);
const html=read('walk.html')
 .replace('<link rel="stylesheet" href="walk.css">',()=>'<style>'+read('walk.css')+'</style>')
 .replace(/url\((art\/[\w-]+\.webp)\)/g,(_,p)=>'url(data:image/webp;base64,'+read(p,null).toString('base64')+')')
 .replace(/<script src="(roads|yatai|michi|meet|oto|michi-ui|emaki|emaki-ui|miniways|ways|ways-ui|walk)\.js"><\/script>/g,(_,name)=>'<script>\n'+read(name+'.js')+'\n</script>');
assert.equal((html.match(/data:image\/webp/g)||[]).length,11);
assert.doesNotMatch(html, /<script[^>]* src=|<link rel="stylesheet"|url\(art\/|libfile_|file:\/\/|https?:\/\//i);
const scripts=Array.from(html.matchAll(/<script>([\s\S]*?)<\/script>/g),m=>m[1]);
assert.equal(scripts.length,12);
new vm.Script(scripts.join('\n'));
if(!process.argv.includes('--check'))fs.writeFileSync(path.join(__dirname,'OH-EDO-walk.html'),html);
console.log('PASS 町を歩けば 単体HTML 道路・会話・操作と画像11点',Buffer.byteLength(html),'bytes');
