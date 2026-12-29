// Keep the browser edition in sync with the bilingual offline report.
// The publisher only changes the default language and document metadata.
import {readFileSync,writeFileSync}from 'node:fs';
import assert from 'node:assert/strict';
import {createHash}from 'node:crypto';
const base=name=>new URL(name,import.meta.url);
const source=readFileSync(base('same-request.html'),'utf8');
const revise=[
 ['<html lang="es" data-live="0">','<html lang="en" data-live="0">'],
 ['<title>Same Request · Permisos en dos idiomas</title>',
  '<title>Same Request · Bilingual permission checks</title>\n<meta name="description" content="Check whether English and Spanish requests lead to the right permission prompts. Inspect 672 synthetic turns and try your own report in this browser.">'],
 ["mode='stop',locale='es',name='archive'","mode='stop',locale=new URLSearchParams(location.search).get('lang')==='es'?'es':'en',name='archive'"]
];
let html=source;
for(const [a,b]of revise){
  assert.equal(html.split(a).length,2);
  html=html.replace(a,()=>b);
}
assert.ok(html.includes("connect-src 'none'"));
const body=Buffer.from(html,'utf8');
const dest=base('docs/index.html');
if(process.argv.length===3&&process.argv[2]==='--check')assert.ok(body.equals(readFileSync(dest)));
else if(process.argv.length===2)writeFileSync(dest,body);
else throw Error('node publish.mjs [--check]');
console.log('Same Request · docs/index.html',body.length,createHash('sha256').update(body).digest('hex'));
