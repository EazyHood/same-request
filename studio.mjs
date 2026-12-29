// Same Request. A single optional workshop for testing synthetic phrases.
// There is no general file server or external provider. Keep one small run at a time.
import http from 'node:http';
import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {randomUUID} from 'node:crypto';
import {freemem} from 'node:os';
import {validateCases,decode} from './criteria.mjs';
import {replay} from './runner.mjs';

const MB=1024*1024;
export async function start({idleMs=600000,leaveMs=4200}={}){
  if(freemem()<1600*MB)throw Error('memory');
  const source=readFileSync(new URL('./same-request.html',import.meta.url),'utf8');
  if(!source.includes('data-live="0"')||!source.includes("connect-src 'none'"))throw Error('kit');
  const html=source.replace('data-live="0"','data-live="1"').replace("connect-src 'none'","connect-src 'self'");
  const host='127.0.0.1';
  const path='/'+randomUUID()+'/';
  let base='',origin='',active=null,closing=false;
  let client='',timer,stopService;
  function timeout(ms){
    clearTimeout(timer);
    timer=setTimeout(()=>{if(!closing)void (stopService||close)()},ms);
    timer.unref();
  }
  const server=http.createServer({requestTimeout:8000,headersTimeout:6000,maxHeaderSize:8192},async(req,res)=>{
    const send=(status,body='',mime='text/plain')=>{
      if(res.destroyed||res.writableEnded)return;
      res.writeHead(status,{
        'Content-Type':mime+'; charset=utf-8','Cache-Control':'private, no-store',
        'Referrer-Policy':'no-referrer','Cross-Origin-Resource-Policy':'same-origin',
        'X-Content-Type-Options':'nosniff','X-Frame-Options':'DENY',
        'Content-Security-Policy':"frame-ancestors 'none'; form-action 'none'; base-uri 'none'",
        'Permissions-Policy':'camera=(), microphone=(), geolocation=()',
        'Connection':'close'
      });
      res.end(body);
    };
    if(closing||req.headers.host!==base||req.socket.remoteAddress!==host)return send(403);
    if(req.url===path&&req.method==='GET'){
      client=randomUUID();
      timeout(idleMs);
      return send(200,html.replace('data-live="1"','data-live="1" data-client="'+client+'"'),'text/html');
    }
    const leaving=req.url===path+'leave';
    const stopping=req.url===path+'stop';
    if(!leaving&&!stopping&&req.url!==path+'run')return send(404);
    if(req.method!=='POST')return send(405);
    if(req.headers.origin!==origin||req.headers['x-same-request']!=='1'||
        req.headers['content-type']!=='application/json'||
        req.headers['sec-fetch-site']&&req.headers['sec-fetch-site']!=='same-origin')return send(403);
    const n=Number(req.headers['content-length']);
    if(!Number.isInteger(n)||n<1||n>4096)return send(413);
    if(leaving||stopping){
      if(!client||req.headers['x-same-client']!==client||n!==2)return send(409);
      req.resume();
      send(204);
      timeout(leaving?leaveMs:160);
      return;
    }
    if(active)return send(409);
    if(freemem()<1500*MB)return send(503);
    const task=new AbortController();
    active=task;
    res.once('close',()=>{if(!res.writableEnded)task.abort()});
    let phase=0;
    try{
      let received=0;
      const blocks=[];
      for await(const b of req){
        received+=b.length;
        if(received>n)return send(413);
        blocks.push(b);
      }
      if(received!==n||task.signal.aborted||closing)return send(400);
      const item=decode(new TextDecoder('utf8',{fatal:true}).decode(Buffer.concat(blocks)));
      validateCases([item],true);
      timeout(idleMs);
      phase=1;
      const report=await replay([item],task.signal);
      send(200,JSON.stringify(report),'application/json');
    }catch{send(phase?500:400)}
    finally{if(active===task)active=null}
  });
  server.on('clientError',(_error,socket)=>socket.destroy());
  await new Promise((ok,error)=>{
    server.once('error',error);
    server.listen(0,host,()=>{server.off('error',error);ok()});
  });
  base=host+':'+server.address().port;
  origin='http://'+base;
  let closePromise;
  const close=()=>closePromise??=new Promise(done=>{
    closing=true;
    clearTimeout(timer);
    active?.abort();
    server.close(done);
    server.closeAllConnections();
  });
  timeout(idleMs);
  return {url:origin+path,close,onStop(fn){stopService=fn}};
}

export function listenForQuit(service,cleanup=()=>{}){
  let shutting=false;
  const stop=async()=>{
    if(shutting)return;
    shutting=true;
    await service.close();
    process.stdin.pause();
    process.stdin.unref?.();
    process.stdin.destroy();
    cleanup();
    console.log('Taller cerrado. Workshop closed.');
    const timer=setTimeout(()=>process.exit(process.exitCode||0),2100);
    timer.unref();
  };
  service.onStop(stop);
  for(const sig of ['SIGINT','SIGTERM','SIGHUP'])process.once(sig,stop);
  if(process.platform==='win32')process.once('SIGBREAK',stop);
  console.log('Same Request · Prueba local');
  console.log(service.url);
  console.log('Abre esta dirección en una pestaña. Para cerrar escribe q y pulsa Intro.');
  console.log('Open the address in one tab. Type q and press Enter here to stop.');
  console.log('Cierre automático tras diez minutos sin abrir la página ni iniciar otra prueba.');
  console.log('Auto-stop after ten minutes with no page load or new test.');
  let buffer='';
  process.stdin.setEncoding('utf8');
  process.stdin.on('data',v=>{
    const lines=(buffer+v).split(/[\r\n]+/);
    buffer=lines.pop().slice(-90);
    if(lines.some(s=>s.trim().toLowerCase()==='q'))void stop();
  });
  process.stdin.once('end',stop);
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  try{listenForQuit(await start())}catch(e){
    console.error(e.message==='memory'?'Falta memoria disponible. Low memory.':'Revisa el paquete y Node.js. Check the kit and Node.js version.');
    process.exitCode=1;
  }
}
