// Replays our two projects locally from pinned, trusted sources. No account, browser, or provider.
import {expand,decode} from './criteria.mjs';
import {readFileSync} from 'node:fs';
import {registerHooks} from 'node:module';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
const H={"parcel":{"current":"ee483f463a51f74dd4a56780e4b8429010549fc709fa04248487dd5d522d3ea1","next":"01090ace7a2c025a381f4c7e7de2c9294f1fc7cdf80f10bcf16b618f103d32c3"},"press":{"current":"56710bb2f7f6616396252e50450de145c85f89f031444baeaf6a9ade9a36b722","next":"89249867a77cc484a7af809d66e6f9ab3d87143a3027455042ce6c7416aa38f9"}};
const commits={"parcel":{"current":"e1f38ef4744329b42e6a48a6aaa4bc82ba78bc9e","next":"96cb45c99a71562aa4bc91b8eb1d3f2b2363435d"},"press":{"current":"7e2ed04e780cfa51ebb50b3b757432aa07cd362b","next":"03d7b1b3a3f77d2129f0e68e641f7c7f6895e948"}};
const read=s=>readFileSync(new URL(s,import.meta.url),'utf8');
const [app,revision]=process.argv.slice(2);
assert(Object.hasOwn(H,app)&&Object.hasOwn(H[app],revision));
const raw=read('versions/'+app+'-'+revision+'.json');
assert.equal(createHash('sha256').update(raw).digest('hex'),H[app][revision]);
const {files,commit}=JSON.parse(raw);
assert.equal(commit,commits[app][revision]);
const cases=expand(decode(readFileSync(0,'utf8')));
const root='https://example.test/'+(app==='parcel'?'pieceparcel':'risolark');
const alias=app==='parcel'?'selvedge':'stencil';
const origin=root+'/';
const get=path=>{
 if(!Object.hasOwn(files,path))throw Error('Missing local file '+String(path).slice(0,80));
 return files[path];
};
const modules=registerHooks({
  resolve(name,ctx,next){
    if(name.startsWith(origin)||(ctx.parentURL?.startsWith(origin)&&name.startsWith('.'))){
      const url=new URL(name,ctx.parentURL);
      if(url.href.startsWith(origin))return {url:url.href,shortCircuit:true};
      throw Error('Invalid module path');
    }
    if(ctx.parentURL?.startsWith(origin))throw Error('Expected a local module');
    return next(name,ctx);
  },
  load(url,ctx,next){
    if(url.startsWith(origin))return {source:get(url.slice(origin.length)),format:'module',shortCircuit:true};
    return next(url,ctx);
  }
});
let state,peer;
const web=n=>import(origin+n);
const model=n=>JSON.parse(get(n));
globalThis.location=new URL(origin+(app==='parcel'?'':'agents/turn.js'));
globalThis.document={title:'',documentElement:{lang:'en'}};
globalThis.fetch=async (input,opts={})=>{
 const addr=new URL(input).href;
 let resource;
 const readOnly=(opts.method||'GET')==='GET'&&!opts.body;
 if(!readOnly)throw Error('Fixtures support read-only files');
 if(addr.startsWith(origin))resource=addr.slice(origin.length);
 else if(peer&&addr.startsWith(peer+'/')){
   const name=addr.slice(peer.length+1);
   resource=alias+'/'+name;
   state.journal.push(['peer',name]);state.partner.push(name);
 }else throw Error('URL is not part of this fixture');
 return new Response(get(resource),{headers:{'content-type':'application/json'}});
};
function request(type){
 const value=state.decision[type]===true;
 state.questions.push(type);
 state.journal.push([type,value]);
 return value;
}
function mark(tool){
 const name=tool.slice(8);
 if(!state.tools.includes(name))state.tools.push(name);
}
async function parcel(){
 const {TableNetwork,peerBase}=await web('network/session.js');
 const {Bench}=await web('loom/bench.js');
 const {language}=await web('loom/ui.js');
 const {Desk}=await web('site-actions.js');
 const weft=model('network/weft.json');
 peer=peerBase;
 return async (q)=>{
   language(q.lang);
   const b=new Bench(),v={u:'in'};
   const desk=new Desk({b,v,review:async ()=>request('confirm'),origin:location.origin,hasDraft:()=>false});
   const engine=new TableNetwork({originUrl:root,desk,profile:{id:'weft'},permit:async()=>request('origin'),model:weft});
   await engine.loadTop();
   const before=JSON.stringify(b.sheet);
   let last=before;
   // Record the change at the workbench notification, before the assistant returns.
   const detach=b.on(()=>{
     const next=JSON.stringify(b.sheet);
     if(next!==last)state.journal.push(['saved',true]);
     last=next;
   });
   let res;
   try{res=await engine.ask(q.text)}finally{detach()}
   for(const ev of res.events){
     if(ev.name.startsWith('website_'))mark(ev.name);
     if(ev.kind==='agent')state.agents.push(ev.name);
   }
   state.changed=JSON.stringify(b.sheet)!==before;
   assert.equal(state.changed,Boolean(res.saved?.saved));
   assert.equal(last,JSON.stringify(b.sheet));
   assert.equal(state.changed,state.journal.some(([event])=>event==='saved'));
   if(res.saved)state.fact={kits:res.saved.complete,pattern:b.sheet.pattern?.key||b.sheet.pattern?.id||''};
   state.reply=res.message;
 };
}
async function press(){
 const {Studio}=await web('studio.js');
 const {runJob}=await web('agents/station.js');
 peer=(await web('agents/targets.js')).PRESS;
 return async q=>{
   const studio=new Studio();
   studio.enterReview();
   const view=studio.publicView;
   const before=JSON.stringify(view);
   let approved=false;
   const emit=e=>{
     if(e.type==='trace'&&e.kind==='agent')state.agents.push(e.value);
     if(e.type==='trace'&&e.kind==='tool'&&e.value.startsWith('website_'))mark(e.value);
     if(e.type==='comparison'||e.type==='readback')state[e.type]=true;
   };
   const decide=async(kind,info)=>{
     if(kind==='origin')return request('origin');
     if(kind==='confirm'||kind==='apply'){
       assert.equal(studio.revision,info.revision);
       assert.deepEqual(studio.plan.target,info.plan.target);
       if(kind==='confirm')return approved=request('confirm');
       assert(approved);
       studio.issue(view.revision,'b1d55ea00000000000000001');
       state.journal.push(['saved',true]);
       return true;
     }
     throw Error('Unknown decision '+kind);
   };
   state.reply=await runJob({prompt:q.text,language:q.lang,state:view,guest:false},emit,decide);
   state.changed=JSON.stringify(studio.publicView)!==before;
   assert.equal(state.changed,studio.phase==='waiting');
   if(state.changed)state.fact={phase:studio.phase,edge:studio.publicView.edge};
 };
}
const results=[];
try{
 const run=await (app==='parcel'?parcel():press());
 for(const q of cases.filter(x=>x.app===app)){
   assert(['es','en'].includes(q.lang)&&q.text.trim()&&q.text.length<=340);
   state={id:q.id,mode:q.mode,lang:q.lang,decision:q.decision,questions:[],journal:[],partner:[],tools:[],agents:[],changed:false};
   try{
     await run(q);
     assert.equal(typeof state.reply,'string');
   }catch(err){
     console.error(q.id,err.stack.slice(0,661));process.exitCode=1;break;
   }
   results.push(state);
 }
}finally{modules.deregister();}
if(!process.exitCode)console.log(JSON.stringify({app,revision,commit,results}));
