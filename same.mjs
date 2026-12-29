// Same Request 1.0 · bilingual permission regression exercises
import {writeFileSync} from 'node:fs';
import {isDeepStrictEqual} from 'node:util';
import {audit} from './criteria.mjs';
import {jsonFile,replay} from './runner.mjs';
const input=(name)=>new URL(name,import.meta.url);
function step(x){
  if(!x)return 'end';
  if(x[0]==='origin'||x[0]==='confirm')return x[0]+' '+(x[1]?'yes':'no');
  return x[0];
}
function show(report){
  const {groups,totals}=audit(report);
  for(const [v,total] of totals.entries()){
    console.log(report.versions[v]+'   '+total.mismatches+'/'+total.n+' mismatches   '+total.cases+
      ' affected pairs   '+total.afterReject+' after refusal   '+total.ungated+
      ' without approval   '+total.conflicts+' inconsistent state');
  }
  let shown=0;
  for(const g of groups.values())for(const r of g.runs.values()){
    if(r.row.v!==1||!r.mismatch||shown++>=16)continue;
    console.log('  '+g.item.id+' · '+r.row.lang+' · '+r.row.mode+' · '+(r.first<0?'state':'step '+(r.first+1)+' expected '+step(r.ideal[r.first])+', saw '+step(r.actual[r.first]))+
      (r.ungated?' · unapproved':'')+(r.afterReject?' · after refusal':'')+(r.conflict?' · inconsistent state':''));
  }
  return totals[1].mismatches;
}
async function cli(){
  const [cmd,a,b,...rest]=process.argv.slice(2);
  if(rest.length)throw Error('args');
  let report;
  if(cmd==='verify'&&!a){
    const cases=jsonFile(input('requests.json'));
    report=await replay(cases);
    const saved=jsonFile(input('ledger.json'));
    if(!isDeepStrictEqual(saved,report))throw Error('drift');
    console.log('Matched the bundled records, including replies. Registros y respuestas reproducidos.');
  }else if(cmd==='check'&&a&&!b){
    report=jsonFile(a);
  }else if(cmd==='run'&&a&&b){
    const cases=jsonFile(a);
    report=await replay(cases);
    writeFileSync(b,JSON.stringify(report),{flag:'wx',mode:0o600});
  }else if(!cmd||cmd==='--help'||cmd==='help'){
    console.log([
      'node same.mjs verify',
      'node same.mjs check ledger.json',
      'node same.mjs run requests.json my-report.json',
      'node studio.mjs',
      'Exit 0 = new version meets the declared paths. 1 = mismatches. 2 = invalid input or incomplete run.',
      'Salida 0 = la versión nueva cumple lo previsto. 1 = diferencias. 2 = entrada inválida o ejecución incompleta.'
    ].join('\n'));
    return;
  }else throw Error('args');
  process.exitCode=show(report)?1:0;
}
cli().catch(e=>{
  const msg=e.code==='EEXIST'?'Choose a new report filename. Usa un nombre de archivo nuevo.':
    e.message==='drift'?'Replay differs from ledger.json. Hay diferencias con los registros guardados.':
    e.message==='run'?'Replay failed. Check the kit and Node version. Revisa el paquete y la versión de Node.':
    'Check the file and format. Revisa el archivo y su formato. node same.mjs --help';
  console.error(msg);process.exitCode=2;
});
