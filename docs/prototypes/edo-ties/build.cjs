'use strict';

// The checkout is already playable. This command optionally makes a portable copy.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const read = name => fs.readFileSync(path.join(__dirname, name), 'utf8');
const flags = process.argv.slice(2);
let html = read('index.html');

// Only editing the embedded notes needs a Markdown renderer.
if (flags.includes('--refresh-notes')) {
  const { parse } = require(process.env.MARKED_PATH || 'marked');
  const notes = parse(read('OH-EDO-core-v02.md'))
    .replace(/<h1>(.*?)<\/h1>/, '<h2 style="margin-top:0">$1</h2>');
  const region = /<!-- notes:start -->[\s\S]*?<!-- notes:end -->/;
  assert.match(html, region);
  html = html.replace(region, () => '<!-- notes:start -->\n' + notes + '<!-- notes:end -->');
  fs.writeFileSync(path.join(__dirname, 'index.html'), html);
}

// The separate walking game lives beside the sources in a checkout only.
html=html.replace(/<a class="stroll"[^>]*>.*?<\/a>/,'');
assert(!html.includes('href="walk.html"'));
// Resolve styles first so the illustrated scenes work in a file:// copy too.
html = html.replace(/<link rel="stylesheet" href="(stage|menu)\.css">/g,
  (_, name) => '<style>\n' + read(name + '.css') + '</style>');
const assets = /(?:art|\.\.\/\.\.\/\.\.\/public\/assets\/edo)\/[\w/-]+\.(webp|png)/g;
html = html.replace(assets, (file, mime) => {
  const bytes = fs.readFileSync(path.join(__dirname, file));
  return 'data:image/' + mime + ';base64,' + bytes.toString('base64');
});

const scripts = /<script src="(rules|after|menu|ui)\.js"><\/script>/g;
html = html.replace(scripts, (_, name) => '<script>\n' + read(name + '.js') + '</script>');
// Keep the original design reference available even away from the checkout.
const initialSpec = read('OH-EDO-core-v01.md')
  .replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
html = html.replace('href="OH-EDO-core-v01.md"', 'href="#initial-spec"');
html = html.replace('</article>', () =>
  '<details id="initial-spec"><summary>初稿の設計書（原文）</summary>' +
  '<pre style="white-space:pre-wrap">' + initialSpec + '</pre></details></article>');
const blocks = Array.from(html.matchAll(/<script>([\s\S]*?)<\/script>/g), match => match[1]);
assert.equal(blocks.length, 5);
new vm.Script(blocks.join('\n'));
assert.equal(html.match(/data:image\//g)?.length, 14);
assert.doesNotMatch(html, /<script[^>]* src=|\.\.\/public\/|<link rel="stylesheet"|url\(art\/|chatgpt\.com\/library|libfile_|file:\/\//i);
assert.match(html, /一手だけ変える/);
assert.match(html, /16,737/);

if (!flags.includes('--check')) {
  const output = 'OH-EDO-design-v02.html';
  fs.writeFileSync(path.join(__dirname, output), html);
  console.log('Created', output, Buffer.byteLength(html), 'bytes');
} else {
  console.log('PASS standalone scripts, notes and 14 image assets');
}
