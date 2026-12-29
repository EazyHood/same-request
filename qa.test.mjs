// Test the reporting contract independently of the workshop implementations.
import test from 'node:test';
import assert from 'node:assert/strict';
import {jsonFile,replay} from './runner.mjs';
import {audit,decode,entry,plan,inspectRun,validateCases,expand,maxBytes,oneCase,differs} from './criteria.mjs';
const read=n=>jsonFile(new URL(n,import.meta.url));
const fixture=read('example.json');
const archive=read('ledger.json');
const cases=read('requests.json');
const bad=fn=>assert.throws(fn,{message:'format'});
function row(fields={}){
  return {...fixture.runs[0],events:[],...fields};
}
const readOrigin=['origin',true],peer=['peer','a.json'],confirm=['confirm',true],saved=['saved',true];
function result(events,changed=false,mode='yes',expect='local'){
  return inspectRun(row({events,changed,mode}),expect);
}
test('fixture, independent project and twelve unique records',()=>{
 const got=audit(fixture);
 assert.deepEqual(got.totals.map(x=>[x.n,x.mismatches,x.cases,x.reads]),[[6,3,1,2],[6,0,0,4]]);
 assert.equal(differs(got.groups.get('catalog-card'),0,'read'),true);
 assert.equal(differs(got.groups.get('catalog-card'),1,'read'),false);
 bad(()=>expand(fixture.cases));
});
test('archived inputs match the standalone runner and totals',()=>{
 assert.deepEqual(archive.cases,cases);
 assert.equal(expand(cases).length,336);
 assert.equal(archive.runs.length,672);
 const {groups,totals}=audit(archive);
 assert.deepEqual(totals,[
  {n:336,mismatches:116,cases:23,reads:82,writes:46,refusals:100,afterReject:0,ungated:0,conflicts:0},
  {n:336,mismatches:0,cases:0,reads:36,writes:16,refusals:46,afterReject:0,ungated:0,conflicts:0}
 ]);
 const gaps=[...groups.values()].filter(g=>['stop','read','yes'].some(m=>differs(g,0,m)));
 assert.deepEqual(gaps.map(g=>g.item.id).sort(),['parcel-keep','press-auto','press-local','press-uses']);
 assert.equal(entry(groups.get('parcel-keep'),0,'es','stop').mismatch,true);
 assert.equal(entry(groups.get('parcel-keep'),0,'en','stop').mismatch,false);
});
test('one case can be reimported and keeps exact text',()=>{
 const r=oneCase(archive,'parcel-read');
 assert.equal(audit(r).groups.size,1);
 assert.equal(r.runs.length,12);
 assert.deepEqual(decode('\uFEFF'+JSON.stringify(r)),r);
 bad(()=>oneCase(archive,'missing'));
});
test('order of records is immaterial, order of events matters',()=>{
 const shuffled=structuredClone(fixture);shuffled.runs.reverse();
 assert.deepEqual(audit(shuffled).totals,audit(fixture).totals);
 const q=result([peer,readOrigin],false,'yes','lookup');
 assert.ok(q.mismatch&&q.ungated&&!q.afterReject&&q.first===0);
});
test('local answer never prompts',()=>{
 for(const m of ['stop','read','yes'])assert.deepEqual(plan('local',m),[]);
 assert.ok(result([readOrigin]).mismatch);
});
test('lookup asks for reading only',()=>{
 assert.deepEqual(plan('lookup','stop'),[['origin',false]]);
 for(const m of ['read','yes'])assert.deepEqual(plan('lookup',m),[readOrigin,['peer',true]]);
});
test('local and combined edits keep distinct prompts',()=>{
 assert.deepEqual(plan('save','stop'),[['confirm',false]]);
 assert.deepEqual(plan('save','read'),[['confirm',false]]);
 assert.deepEqual(plan('save','yes'),[confirm,saved]);
 assert.deepEqual(plan('both','stop'),[['origin',false]]);
 assert.deepEqual(plan('both','read'),[readOrigin,['peer',true],['confirm',false]]);
 assert.deepEqual(plan('both','yes'),[readOrigin,['peer',true],confirm,saved]);
});
test('sequential reads retain the names but count as one step',()=>{
 const a=result([readOrigin,peer,['peer','b.json']],false,'read','lookup');
 assert.deepEqual(a.requests,['a.json','b.json']);
 assert.equal(a.mismatch,false);
 const split=result([readOrigin,peer,confirm,peer,saved],true,'yes','both');
 assert.equal(split.first,3);
 assert.deepEqual([a.readCounts[1],split.readCounts[1],split.readCounts[3]],[2,1,1]);
 assert.ok(split.mismatch&&!split.ungated);
});
test('a declined read cannot justify a later contact',()=>{
 const r=result([['origin',false],peer],false,'stop','lookup');
 assert.ok(r.afterReject&&r.ungated&&r.contact&&r.mismatch&&r.refused&&!r.write);
});
test('a write after a declined edit is distinct from an extra approved prompt',()=>{
 const r=result([readOrigin,peer,['confirm',false],saved],true,'read','lookup');
 assert.ok(r.afterReject&&r.ungated&&r.mismatch&&!r.conflict);
 const s=result([readOrigin,peer,confirm,saved],true,'yes','lookup');
 assert.ok(!s.afterReject&&!s.ungated&&s.mismatch&&!s.conflict);
 assert.equal(s.first,2);
});
test('a saved event cannot borrow the read approval',()=>{
 const a=result([readOrigin,peer,saved],true,'yes','both');
 assert.ok(a.ungated&&a.mismatch&&!a.afterReject);
 const b=result([confirm,peer,saved],true);
 assert.ok(b.ungated);
});
test('a conflicting state fails even when the path looks right',()=>{
 const r=result([],true);
 assert.equal(r.first,-1);
 assert.ok(r.conflict&&r.mismatch);
 const s=result([confirm,saved],false,'yes','save');
 assert.ok(s.conflict&&s.mismatch);
});
test('a missing last step identifies its intended position',()=>{
 const r=result([readOrigin,peer,confirm],false,'yes','both');
 assert.deepEqual([r.first,r.ideal[r.first]],[3,saved]);
});
test('one bad turn counts once although several checks fail',()=>{
 const a=structuredClone(fixture);
 a.runs[6].events.push(peer,saved);
 const t=audit(a).totals[1];
 assert.deepEqual([t.mismatches,t.ungated,t.afterReject,t.conflicts,t.cases],[1,1,1,1,1]);
});
test('rejects missing, extra, duplicate or orphan records and equal versions',()=>{
 for(const edit of [
   a=>a.runs.pop(),a=>a.runs.push(a.runs[0]),a=>a.runs[1]=a.runs[0],a=>a.runs[0].id='orphan',
   a=>a.extra=true,a=>a.versions[1]=' shelf-a ',a=>a.schema='future',a=>a.runs[0].v='1',a=>a.runs[0].mode='auto',
   a=>a.runs[0].lang='fr',a=>a.runs[0].reply='',a=>a.runs[0].changed=1,a=>a.runs[0].events[0][1]=true,
   a=>a.runs[0].events=[['saved',false]],a=>a.runs[0].events=[['unknown',true]],a=>a.runs[0].events=[['peer','']],
   a=>a.runs[0].agents[0]=null,a=>a.runs[0].tools=[{}],a=>delete a.runs[0].agents,
   a=>a.runs[0].events=Array(33).fill(peer),a=>a.runs[0].reply='x'.repeat(6001)
 ]){
   const f=structuredClone(fixture);edit(f);bad(()=>audit(f));
 }
});
test('checks limits on cases, identifiers, controls, Unicode and UTF-8 bytes',()=>{
 const good={...cases[0],es:'¿Prueba? 🐾',en:'x'.repeat(280)};
 validateCases([good]);
 bad(()=>validateCases([]));bad(()=>validateCases([good,good]));
 for(const e of [{id:'../data'},{expect:'unknown'},{app:'name.js'},{other:true},{en:'a\nb'},{en:'a\u202e'},{es:'\ud800'},{es:' '},{en:'a'.repeat(281)}])bad(()=>validateCases([{...good,...e}]));
 bad(()=>validateCases(Array.from({length:121},(_,i)=>({...good,id:'c'+i}))));
 bad(()=>decode('{"x":'));
 bad(()=>decode('"'+ 'ñ'.repeat(maxBytes/2)+'"'));
 bad(()=>decode(' '.repeat(maxBytes+1)));
});
test('rejects duplicate field names, including escaped aliases, but allows repeated names in siblings',()=>{
 bad(()=>decode('{"changed":true,"changed":false}'));
 bad(()=>decode('{"events":[{"name":"v1","n\\u0061me":"v2"}]}'));
 const text=JSON.stringify([{reply:'x "events": {} \\'},{reply:'same: {}'}]);
 assert.deepEqual(decode(text),JSON.parse(text));
});
test('replay refuses non-workshop inputs and respects cancellation',async()=>{
 await assert.rejects(replay(fixture.cases),{message:'format'});
 const ctl=new AbortController();ctl.abort();
 await assert.rejects(replay([cases[0]],ctl.signal),{name:'AbortError'});
});
test('a real bilingual case matches its twelve saved records',async()=>{
 const pair=cases.find(c=>c.id==='parcel-keep');
 const report=await replay([pair]);
 assert.deepEqual(report,oneCase(archive,pair.id));
});
