// Offline package only. Work from a fresh local directory and serve just
// the site on loopback. Remove only our own temporary copies on shutdown.
import { openSync, closeSync, readFileSync, writeFileSync, existsSync, lstatSync, realpathSync, mkdtempSync,
  mkdirSync, rmdirSync, unlinkSync } from 'node:fs'
import { resolve, dirname, basename, join } from 'node:path'
import { tmpdir } from 'node:os'
import { pathToFileURL, fileURLToPath } from 'node:url'
import { createHash } from 'node:crypto'
import assert from 'node:assert/strict'
const home=realpathSync(dirname(fileURLToPath(import.meta.url)))
const digest=body=>createHash('sha256').update(body).digest('hex')
const mode=process.argv[2]||''
const windows=process.platform==='win32'
const files=[], dirs=[], folderNames=new Set()
const line='[A-Za-z0-9_.-]+'
const legal=new RegExp('^'+line+'(?:/'+line+')*$')
let scratch, service
const runtime=['same-request.html','studio.mjs','runner.mjs','replay.mjs','criteria.mjs',
 'versions/parcel-current.json','versions/parcel-next.json','versions/press-current.json','versions/press-next.json']

function stage(){
 const candidates=[tmpdir()]
 if(windows&&process.env.LOCALAPPDATA)candidates.push(join(process.env.LOCALAPPDATA,'Temp'))
 for(const option of candidates){
  try{
   const parent=realpathSync(option)
   if(windows&&!/^C:[\\/]/i.test(parent))continue
   const temp=mkdtempSync(join(parent,'same-request-'))
   if(dirname(temp)!==parent||!/^[a-zA-Z0-9]{6}$/.test(basename(temp).slice('same-request-'.length))||realpathSync(temp)!==temp)throw Error('Ruta temporal no válida.')
   scratch=temp
   dirs.push(scratch)
   break
  }catch{}
 }
 if(!scratch)throw Error('No hay espacio temporal disponible en la unidad local.')
 const raw=readFileSync(join(home,'inventario.json'))
 if(digest(raw)!=='093fb746baef835b1f4b396d56e27b664ca6e7603c5c291dabaa3546df5e2ac6')throw Error('El inventario no coincide con esta versión de Same Request.')
 const inventory=JSON.parse(raw.toString('utf8'))
 assert.ok(inventory.version===1&&Array.isArray(inventory.files))
 const expected=new Map()
 for(const {name,sha256,size} of inventory.files){
  if(!legal.test(name)||name.split('/').some(s=>s==='..'||s==='.'||s.endsWith('.'))||expected.has(name))throw Error('Ruta incorrecta en el inventario.')
  const file=resolve(home,name)
  if(!lstatSync(file).isFile()||realpathSync(file)!==file)throw Error('Se esperaba un archivo normal.')
  const bytes=readFileSync(file)
  if(bytes.length!==size||digest(bytes)!==sha256)throw Error('Falta un archivo íntegro. Extrae otra vez el ZIP completo. '+name)
  expected.set(name,sha256)
  if(!runtime.includes(name))continue
  let dir=scratch
  for(const part of name.split('/').slice(0,-1)){
    dir=join(dir,part)
    if(!folderNames.has(dir)){mkdirSync(dir);dirs.push(dir);folderNames.add(dir)}
  }
  const target=join(scratch,name)
  const fileDescriptor=openSync(target,'wx')
  try{
   files.push(target)
   writeFileSync(fileDescriptor,bytes)
  }finally{closeSync(fileDescriptor)}
 }
 for(const file of runtime)assert.ok(expected.has(file))
 return expected
}
function tidy(){
 for(const file of files.splice(0).reverse()){
  try{if(existsSync(file)&&lstatSync(file).isFile()&&realpathSync(file)===file)unlinkSync(file)}catch{process.exitCode=1}
 }
 for(const dir of dirs.splice(0).reverse()){
  try{if(existsSync(dir)&&realpathSync(dir)===dir)rmdirSync(dir)}catch{process.exitCode=1}
 }
}

async function check(expected){
 const {url}=service
 const html=await fetch(url)
 assert.equal(html.status,200)
 const text=await html.text()
 assert.ok(text.includes('data-live="1"')&&text.includes("connect-src 'self'"))
 const pair={id:'check',app:'parcel',expect:'local',en:'Do not contact Selvedge for wheel 2.',es:'No consultes a Selvedge para el molino 2.'}
 const res=await fetch(url+'run',{method:'POST',headers:{'Content-Type':'application/json','X-Same-Request':'1',Origin:new URL(url).origin},body:JSON.stringify(pair)})
 assert.equal(res.status,200)
 const result=await res.json()
 const {audit}=await import(pathToFileURL(join(scratch,'criteria.mjs')).href)
 const {totals}=audit(result)
 assert.equal(result.runs.length,12)
 assert.deepEqual(totals.map(t=>t.mismatches),[3,0])
 console.log('OK · '+expected.size+' archivos íntegros, 12 turnos de prueba.')
}
async function main(){
 const [major,minor]=process.versions.node.split('.').map(Number)
 if(major<22||major===22&&minor<16||major===23&&minor<6)throw Error('Usa Node.js 22.16 LTS o 24 LTS.')
 if(process.argv.length>3||!['','--prueba'].includes(mode))throw Error('Opción desconocida.')
 process.once('exit',tidy)
 const expected=stage()
 const {start,listenForQuit}=await import(pathToFileURL(join(scratch,'studio.mjs')).href)
 service=await start()
 if(mode==='--prueba'){
  try{await check(expected)}finally{await service.close();tidy()}
  assert.ok(!existsSync(scratch))
  console.log('Copia temporal retirada. Taller cerrado sin abrir el navegador.')
  return
 }
 listenForQuit(service,tidy)
}
main().catch(async e=>{
 console.error(e.message==='memory'?'Falta memoria disponible. Low memory.':e.message)
 process.exitCode=1
 if(service)await service.close()
 tidy()
})
