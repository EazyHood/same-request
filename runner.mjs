// A fresh, low-memory Node process for each project and version. Runs a fixed
// local harness. User prompts are JSON on stdin, never executable input.
import {spawn} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {openSync,closeSync,fstatSync,readSync} from 'node:fs';
import {audit,decode,validateCases,maxBytes,schema} from './criteria.mjs';

export function jsonFile(name){
  const fd=openSync(name,'r');
  try{
    const file=fstatSync(fd);
    if(!file.isFile()||file.size>maxBytes)throw new Error('format');
    const data=Buffer.alloc(file.size);
    let end=0;
    while(end<data.length){
      const n=readSync(fd,data,end,data.length-end);
      if(!n)throw new Error('format');
      end+=n;
    }
    return decode(new TextDecoder('utf-8',{fatal:true}).decode(data));
  }finally{closeSync(fd)}
}
function collect(app,revision,items,signal){
  const env=Object.fromEntries(Object.entries(process.env).filter(([k])=>
    /^(systemroot|temp|tmp|comspec|windir|path|os)$/i.test(k)));
  return new Promise((resolve,reject)=>{
    const path=fileURLToPath(new URL('./replay.mjs',import.meta.url));
    const child=spawn(process.execPath,['--max-old-space-size=100',path,app,revision],
      {windowsHide:true,stdio:['pipe','pipe','pipe'],env,signal});
    const blocks=[];
    let total=0,failed=false;
    child.on('error',err=>{failed=true});
    child.stdin.on('error',()=>{failed=true});
    child.stderr.resume();
    const timer=setTimeout(()=>{failed=true;child.kill()},Math.max(23000,items.length*3200));
    child.stdout.on('data',chunk=>{
      total+=chunk.length;
      if(total>maxBytes){failed=true;child.kill();return}
      blocks.push(chunk);
    });
    child.once('close',code=>{
      clearTimeout(timer);
      if(failed||code!==0)return reject(new Error('run'));
      try{
        const record=decode(Buffer.concat(blocks).toString('utf8'));
        if(record.app!==app||record.revision!==revision)throw Error('version');
        resolve(record.results);
      }catch{reject(new Error('run'))}
    });
    child.stdin.end(JSON.stringify(items));
  });
}
export async function replay(cases,signal){
  validateCases(cases,true);
  const report={schema,versions:['1.1.0','1.1.1'],cases,runs:[]};
  for(const app of ['parcel','press']){
    const selection=cases.filter(c=>c.app===app);
    if(!selection.length)continue;
    for(const [v,revision] of ['current','next'].entries()){
      signal?.throwIfAborted();
      const found=await collect(app,revision,selection,signal);
      for(const r of found)report.runs.push({
        id:r.id,v,lang:r.lang,mode:r.mode,events:r.journal,reply:r.reply,changed:r.changed,tools:r.tools,agents:r.agents
      });
    }
  }
  audit(report);
  if(Buffer.byteLength(JSON.stringify(report))>maxBytes)throw Error('size');
  return report;
}
