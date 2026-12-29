// Rebuild the bundled report using only Node and the files in this kit.
import {readFileSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import {decode,audit} from './criteria.mjs';
const get=name=>readFileSync(new URL(name,import.meta.url));
const source=name=>get(name).toString('utf8').replace(/\r\n?/g,'\n');
const fonts=[],notices=['Same Request 1.0\n'+source('LICENSE')];
for(const [file,family,weight] of [
 ['hanken-grotesk','Hanken','100 900'],
 ['bricolage-grotesque','Bric','200 800'],
 ['ibm-plex-mono','Plex','400']
]){
 const data=get('fonts/'+file+'.woff2');
 assert.equal(data.subarray(0,4).toString(),'wOF2');
 const notice=source('fonts/'+file+'.txt');
 assert.match(notice,/OPEN FONT LICENSE/i);
 notices.push(file+'\n'+notice);
 fonts.push('@font-face{font-family:'+family+';src:url(data:font/woff2;base64,'+data.toString('base64')+') format("woff2");font-weight:'+weight+';font-display:swap}');
}
const records=source('ledger.json').trim();
audit(decode(records));
let html=source('viewer.html');
for(const [token,data] of [
 ['/* FONTS */',fonts.join('\n')],
 ['/* STYLE */',source('studio.css')],
 ['/* CRITERIA */',source('criteria.mjs').replace(/^export /gm,'')],
 ['/* JS */',source('viewer.js')],
 ['RECORDS_JSON',records.replaceAll('&','\\u0026').replaceAll('<','\\u003c').replaceAll('>','\\u003e')],
 ['<!-- EMBED_LICENSES -->','<script type="text/plain" id="notices">\n'+notices.join('\n\n')+'\n</script>']
]){
 assert.equal(html.split(token).length,2);
 if(!token.startsWith('<!--'))assert.doesNotMatch(data,/<\/script/i);
 html=html.replace(token,()=>data);
}
const bytes=Buffer.from(html);
if(process.argv.length===3&&process.argv[2].endsWith('.html')){
 writeFileSync(process.argv[2],bytes,{flag:'wx'});
 console.log('Wrote new file · Archivo nuevo');
}else if(process.argv.length===2){
 assert.ok(bytes.equals(get('same-request.html')),'The rebuilt report differs from same-request.html');
 console.log('Identical HTML · HTML idéntico');
}else throw Error('node rebuild.mjs [new.html]');
console.log(createHash('sha256').update(bytes).digest('hex'));
