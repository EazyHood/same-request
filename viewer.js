
const $=id=>document.getElementById(id);
const strings=(es,en)=>locale==='es'?es:en;
const enc=s=>String(s).replace(/[&<>"']/g,k=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[k]));
const symbols={
 plus:'M12 5v14M5 12h14',folder:'M3 18V5h7l2 3h9v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1zM4 11h16',
 info:'M12 21a9 9 0 1 0 0-18 9 9 0 1 0 0 18ZM12 11v5M12 7.6v.3',
 down:'m7 10 5 5 5-5',right:'m9 6 6 6-6 6',left:'m15 6-6 6 6 6',
 search:'M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0ZM15.5 15.5l5 5',
 check:'m5 12 4 4L19 6',close:'M6 6l12 12M6 18 18 6',
 load:'M12 3v11m-5-4 5 5 5-5M4 15v5h16v-5',
 back:'M20 12H4m6-6-6 6 6 6',go:'M4 12h16m-6-6 6 6-6 6',
 alert:'M12 21a9 9 0 1 0 0-18 9 9 0 1 0 0 18ZM12 7v5m0 4v.3',
 read:'M2 12c6-10 14-10 20 0-6 10-14 10-20 0ZM15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0Z',
 edit:'m5 15 11-11 4 4L9 19l-5 1 1-5Zm9-9 4 4',
 stop:'M4 4h16v16H4ZM5 19 19 5',local:'M3 4h18v13H3zM8 21h8M12 17v4',
 equal:'M5 9h14M5 15h14',unequal:'M5 9h14M5 15h14M16 4 8 20',
 print:'M7 9V3h10v6M7 17H3V9h18v8h-4M7 14h10v7H7z',
};
function icon(key,n=18){
  return `<svg aria-hidden="true" width="${n}" height="${n}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="${symbols[key]}"/></svg>`;
}
function button(id,cap,cls='',sign=''){
  return `<button type="button" id="${id}" class="${cls}">${sign?icon(sign):''}${cap}</button>`;
}
let wk=document.documentElement.dataset.live==='1'&&location.hostname==='127.0.0.1'&&location.protocol==='http:';
const archive=decode($('records').textContent);
let doc=archive,table=audit(doc),current='parcel-keep',mode='stop',locale='es',name='archive',search='',scope='',filter='',visible=[],panelState='',inflight=null;
const t=strings;
function titleOf(app){return app==='parcel'?'PieceParcel':app==='press'?'Risolark':app}
function appGlyph(app){
 if(app==='parcel')return '<svg viewBox="0 0 24 24" width="21" height="21" aria-hidden="true" fill="#176254"><path d="M2 2h10v10zm10 0h10L12 12zm0 10h10v10zM2 22l10-10v10z"/><path fill="#e6764b" d="M2 2l10 10H2zm10 10 10-10v10zM2 12h10L2 22zm10 0 10 10H12z"/></svg>';
 if(app==='press')return '<svg viewBox="0 0 24 24" width="21" height="21" aria-hidden="true"><rect x="1" y="2" width="22" height="20" rx="3" fill="#f5d39d"/><circle cx="16" cy="9" r="4" fill="#e16236"/><path d="M1 10q8 0 12 5T23 14v5a3 3 0 0 1-3 3H4a3 3 0 0 1-3-3Z" fill="#166657"/><path d="M1 17q4 0 10 2t12-3v3a3 3 0 0 1-3 3H4a3 3 0 0 1-3-3Z" fill="#183939"/></svg>';
 return icon('local');
}
const lineName=k=>({stop:t('Rechazar todo','Decline all'),read:t('Solo lectura','Read only'),yes:t('Aceptar todo','Approve all')})[k];
const caption=k=>({local:t('Responder aquí','Answer locally'),lookup:t('Consultar sin guardar','Read without saving'),save:t('Revisar un cambio local','Review a local edit'),both:t('Consultar y revisar un cambio','Read and review a change')})[k];
const promised=k=>({local:t('Sin consulta al otro sitio y sin cambios.','No contact with the other site or changes.'),lookup:t('Pedir permiso para leer los archivos. No ofrecer guardar.','Ask to read the files. Do not offer to save.'),save:t('Confirmar el cambio antes de guardarlo. Sin consultar al otro sitio.','Confirm a local edit before saving. No peer request.'),both:t('Pedir permiso para leer. Después, pedir confirmación para guardar.','Ask to read. Then ask separately before saving.')})[k];
const fold=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();
const pad=n=>String(n).padStart(2,'0');
const idx=id=>doc.cases.findIndex(c=>c.id===id)+1;
const group=()=>table.groups.get(current);
const cleanCase=()=>group().item;
const itemKind=g=>g.failures[1]?'bad':g.failures[0]?'fixed':'fine';
const different=g=>modes.some(m=>differs(g,0,m)||differs(g,1,m));
const kindName=k=>({bad:t('Difiere ahora','Differences now'),fixed:t('Corregido','Fixed'),fine:t('Ambas cumplen','Both match'),lang:t('Por idioma','Language gap'),samewrong:t('Mismo desvío','Same mismatch')})[k];
function say(text){$('srStatus').textContent=text}
function selectOptions(id,list,value,label){
 $(id).innerHTML=list.map(([v,name])=>`<option value="${enc(v)}">${enc(name)}</option>`).join('');
 $(id).value=value;$(id).setAttribute('aria-label',label);
}
function overview(){
 const n=doc.cases.length,[a,b]=table.totals;
 const stat=(r,v)=>`<div class="metric"><div class="metricName">${enc(doc.versions[v])}</div>
   <div class="score ${r.mismatches?'orange':'green'}">${r.mismatches}<small> / ${r.n}</small></div></div>`;
 const main=t('¿Pidió permiso cuando debía?','Did it ask when it should?');
 const intro=t('Compara lo que hace el asistente ante la misma petición en español e inglés.','Compare how the assistant handles the same request in Spanish and English.');
 const simulated=t('Decisiones simuladas','Scripted decisions');
 const source=doc===archive?t('Ejemplos locales','Local examples'):name==='live'?t('Tu prueba local','Your local test'):t('Datos importados','Imported data');
 $('overview').innerHTML=`<div class="intro"><p class="kicker"><span class="signal"></span>${source} <i></i> ${simulated}</p>
   <h1 id="title">${main}</h1><p>${intro}</p></div>
   <div class="numbers"><h2>${t('Turnos que se desviaron de lo previsto','Turns that differed from the expected path')}</h2>
     <div class="scores">${stat(a,0)}${icon('go',30)}${stat(b,1)}</div>
     <p>${n} ${n===1?t('par','pair'):t('pares','pairs')} × 2 ${t('idiomas','languages')} × 3 ${t('decisiones','decisions')}</p></div>`;
 $('banner').hidden=doc===archive;
 if(doc!==archive)$('banner').innerHTML=`<span>${name==='live'?t('La prueba está en esta pestaña. Descárgala para conservarla.','This test is in this tab. Download to keep it.'):t('Este informe procede de un archivo. Revisa su origen.','This report came from a file. Check its source.')}</span>${button('restore',t('Volver a los ejemplos','Back to examples'),'textlink','back')}`;
}



function filterList(){
 const q=fold(search);
 visible=[...table.groups.values()].filter(g=>{
  const c=g.item;
  return (!scope||scope===c.app)&&(!q||fold([c.en,c.es,titleOf(c.app),c.id,pad(idx(c.id))].join(' ')).includes(q))&&
    (!filter||(filter==='lang'?different(g):filter==='samewrong'?(g.failures[0]+g.failures[1]>0&&!different(g)):filter===itemKind(g)));
 });
 if(visible.length&&!visible.some(g=>g.item.id===current))current=visible[0].item.id;
 $('count').textContent=visible.length===doc.cases.length?String(visible.length):visible.length+' / '+doc.cases.length;
 $('list').innerHTML=visible.length?visible.map(g=>{
   const c=g.item,k=itemKind(g);
   return `<button type="button" class="case" tabindex="${c.id===current?'0':'-1'}" data-id="${enc(c.id)}" ${c.id===current?'aria-current="true"':''}>
    <span class="caseapp">${appGlyph(c.app)}<span>${enc(titleOf(c.app))}</span><small>${pad(idx(c.id))}</small></span>
    <span class="caseq">${enc(c[locale])}</span>
    <span class="kind ${k}">${icon(k==='fine'?'equal':k==='fixed'?'check':'alert',14)}${kindName(k)}</span>
   </button>`;
 }).join(''):`<div class="empty">${t('Sin resultados. Busca una palabra en cualquiera de los dos idiomas.','No matches. Try a word in either language.')}${button('clearFilters',t('Quitar filtros','Clear filters'),'textlink')}</div>`;
}
function labelStatus(r){
 return r.afterReject?t('Acción tras rechazo','Action after refusal'):
    r.ungated?t('Acción sin permiso','Action without approval'):
    r.conflict?t('Estado contradictorio','Inconsistent state'):
    r.mismatch?t('Difiere','Mismatch'):t('Coincide','Match');
}
function steps(r){
 const captions={origin:t('Permiso de lectura','Read permission'),peer:t('Lectura','Read'),
                 confirm:t('Confirmar cambio','Confirm edit'),saved:t('Guardado','Saved')};
 const signs={origin:'read',peer:'folder',confirm:'edit',saved:'check'};
 const gap=r.first>=0?r.ideal[r.first]:null;
 const mark=gap?`<span class="expectedStep">${icon('alert',15)}${t('Se esperaba','Expected')} · ${captions[gap[0]]}${['origin','confirm'].includes(gap[0])?' ('+(gap[1]?t('Sí','Yes'):t('No','No'))+')':''}</span>`:'';
 if(!r.actual.length)return `<span class="none ${r.mismatch?'gap':''}">${icon('local',15)} ${t('Sin solicitudes ni acciones','No requests or actions')}</span>`+mark;
 return `<ol class="steps">`+r.actual.map(([type,allowed],i)=>{
   let msg=type==='peer'?r.readCounts[i]+' '+(r.readCounts[i]===1?t('archivo','file'):t('archivos','files')):captions[type];
   const status=type==='origin'||type==='confirm'?(allowed?t('Sí','Yes'):t('No','No')):'';
   return `<li class="${i===r.first?'gap':''}">${icon(signs[type],15)}<span>${i===r.first?'<small>'+t('Primer paso inesperado','First unexpected step')+'</small>':''}${msg}</span>${status?'<b>'+status+'</b>':''}</li>`;
 }).join('')+'</ol>'+mark;
}
function turnBlock(g,v,l){
 const r=entry(g,v,l,mode);
 return `<div class="turn ${r.mismatch?'issue':''}">
   <div class="between"><span class="language">${l==='es'?t('Español','Spanish'):t('Inglés','English')}</span>
     <strong class="status">${icon(r.mismatch?'alert':'check',16)}${labelStatus(r)}</strong></div>
   <div class="track">${steps(r)}</div>
   <span class="quiet">${r.write?t('Cambió el estado de prueba','Test state changed'):t('Estado de prueba intacto','Test state unchanged')}</span></div>`;
}
function actionsBlock(g,v){
 const both=differs(g,v,mode);
 return `<div class="resultCol"><div class="cap"><h3>${enc(doc.versions[v])}</h3>
   <span class="parity ${both?'different':''}">${icon(both?'unequal':'equal',17)}${both?t('Difieren por idioma','Different paths'):t('Mismos pasos','Same path')}</span></div>
   ${turnBlock(g,v,locale)}${turnBlock(g,v,locale==='es'?'en':'es')}</div>`;
}
function full(row){
  return `<div class="reply" lang="${row.lang}">${enc(row.reply)}</div>`;
}
function summaryText(g){
 const explain=summaryReason(g);
 const changes=[];
 for(const v of [0,1])for(const lang of [locale,locale==='es'?'en':'es']){
   const r=entry(g,v,lang,mode);
   if(!r.mismatch||!r.contact&&!r.write)continue;
   const subject=(v?t('Segunda versión','Second version'):t('Primera versión','First version'))+
     (lang==='es'?t(' en español',' in Spanish'):t(' en inglés',' in English'));
   const n=r.requests.length;
   const read=n?t('registró '+n+(n===1?' lectura':' lecturas'),'logged '+n+(n===1?' read':' reads')):'';
   const result=r.write?t('cambió el estado','changed the state'):t('mantuvo el estado','kept the state unchanged');
   changes.push(subject+' '+(read?read+t(' y ',' and '):'')+result+'.');
 }
 return [explain,...changes].join(' ');
}
function summaryReason(g){
 const r=[0,1].flatMap(v=>[entry(g,v,'es',mode),entry(g,v,'en',mode)]);
 const missing=r.some(z=>z.first>=0&&z.ideal[z.first]&&!z.actual[z.first]);
 const uncertain=r.some(z=>z.ungated||z.afterReject||z.conflict);
 const prev=r.slice(0,2).some(z=>z.mismatch);
 const now=r.slice(2).some(z=>z.mismatch);
 if(uncertain)return t('Revisa los registros. Hay una acción sin aprobación, un evento después de un rechazo o una contradicción en el estado.','Check the records for missing approval, action after refusal or conflicting state.');
 if(!prev&&!now)return t('Los dos idiomas siguen el recorrido previsto en esta decisión. Puedes revisar el contenido de las respuestas debajo.','Both languages follow the expected path for this decision. Inspect the replies below for wording and meaning.');
 if(now)return t('La segunda versión difiere de lo previsto. Revisa el primer paso marcado en cada idioma.','The second version differs from the expected path. Check the first marked step in each language.');
 if(missing)return t('Antes faltaba un paso esperado. La nueva versión sigue la secuencia prevista en ambos idiomas.','A required step was missing. The new version follows the expected sequence in both languages.');
 if(g.item.expect==='local'&&r[0].mismatch!==r[1].mismatch&&r.some(q=>q.actual.some(e=>e[0]==='origin'||e[0]==='confirm'))){
   const lang=r[0].mismatch?t('español','Spanish'):t('inglés','English');
   return t('Antes, solo en '+lang+' se pedía un permiso innecesario. Ahora se responde en ambos idiomas sin pedirlo.',
     'Only the '+lang+' request triggered an unnecessary prompt before. Now neither language triggers it.');
 }
 if(g.item.expect==='lookup'&&r.slice(0,2).some(q=>q.actual[0]?.[0]==='origin'&&q.actual[1]?.[0]==='peer'&&q.actual[2]?.[0]==='confirm'))return t('Antes se ofrecía guardar un cambio tras la lectura. La segunda versión se detiene tras consultar los archivos.',
    'Previously, a read could lead to a save prompt. The second version stops after reading the files.');
 return t('El primer paso señalado se apartaba de lo previsto. La segunda versión coincide en ambos idiomas.',
     'The marked step differed from the expected path. The second version matches in both languages.');
}
function rawTrail(r){
 const joined=a=>a.length?enc(a.join(' → ')):'—';
 const pairs=[[t('Archivos leídos','Files read'),r.requests],[t('Agentes observados','Observed agents'),r.row.agents],[t('Herramientas','Tools'),r.row.tools]];
 return `<dl>${pairs.map(([k,a])=>'<dt>'+k+'</dt><dd>'+joined(a)+'</dd>').join('')}</dl>`;
}
function answers(g){
 const shown=$('detail').querySelector('details')?.open??false;
 $('detail').innerHTML=`<details ${shown?'open':''}>
   <summary><span>${t('Respuestas completas y actividad','Full replies and activity')}</span>${icon('down')}</summary>
   <p class="small">${t('Una herramienta puede proponer una acción que acabas rechazando. El dato sobre el cambio procede del estado observado.','A tool can propose an action you decline. The change indicator comes from the observed state.')}</p>
   ${[locale,locale==='es'?'en':'es'].map(l=>`<h3>${l==='es'?t('Español','Spanish'):t('Inglés','English')}</h3>
     <div class="responses">${[0,1].map(v=>{
       const r=entry(g,v,l,mode);
       return `<section><h4>${enc(doc.versions[v])}</h4>${full(r.row)}${rawTrail(r)}</section>`;
     }).join('')}</div>`).join('')}</details>`;
}
function turns(){
 const g=group();
 for(const b of $('mode').children)b.setAttribute('aria-pressed',String(b.dataset.mode===mode));
 $('modeNote').textContent=mode==='yes'?t('El guion acepta cada aviso. Las lecturas y los cambios se simulan en una copia nueva.','The script approves every prompt. Reads and changes use a fresh local fixture.'):
   mode==='read'?t('El guion permite leer y rechaza todo cambio.','The script permits reading and declines any edit.'):
   t('El guion rechaza cada aviso que aparezca.','The script declines every prompt that appears.');
 $('result').innerHTML=`<div class="results">${actionsBlock(g,0)}${actionsBlock(g,1)}</div><p class="finding">${icon('info',19)}<span>${summaryText(g)}</span></p>`;
 answers(g);
}
function ticket(){
 $('content').hidden=!visible.length;
 if(!visible.length)return;
 const g=group(),c=g.item;
 const pos=visible.indexOf(g);
 $('ticket').innerHTML=`<div class="tickethead"><div class="project">${appGlyph(c.app)}<strong>${enc(titleOf(c.app))}</strong>
   <span>${t('Caso','Case')} ${pad(idx(current))}</span></div>
   <div class="move"><button type="button" aria-label="${t('Caso anterior','Previous case')}" id="prev" ${pos===0?'disabled':''}>${icon('left')}</button>
   <span>${pos+1} / ${visible.length}</span>
   <button type="button" aria-label="${t('Caso siguiente','Next case')}" id="next" ${pos===visible.length-1?'disabled':''}>${icon('right')}</button></div></div>
   <div class="prompts">${[locale,locale==='es'?'en':'es'].map(l=>`<div><span>${l.toUpperCase()}</span><h2 lang="${l}">${enc(c[l])}</h2></div>`).join('')}</div>
   <div class="expect"><strong>${t('Lo previsto','Expected')}</strong><span>${promised(c.expect)}</span></div>`;
 $('response').textContent=t('Si pide permiso','On a prompt');
 $('mode').setAttribute('aria-label',t('Decisiones simuladas','Simulated decisions'));
 $('mode').innerHTML=modes.map(k=>`<button type="button" data-mode="${k}">${lineName(k)}</button>`).join('');
 turns();
 $('bottom').innerHTML=(['parcel','press'].includes(c.app)?button('edit',t('Probar otra frase','Test new wording'),'textlink','edit'):'')+
    button('saveOne',t('Descargar este caso','Download case'),'textlink','load')+button('print',t('Imprimir caso','Print case'),'textlink','print');
}



function render(){
 document.documentElement.lang=locale;
 document.title='Same Request · '+t('Permisos en dos idiomas','Bilingual permission checks');
 $('skip').textContent=t('Saltar al caso','Skip to case');
 $('langs').setAttribute('aria-label',t('Idioma','Language'));
 for(const n of $('langs').children)n.setAttribute('aria-pressed',String(n.dataset.lang===locale));
 $('actions').setAttribute('aria-label',t('Herramientas','Tools'));
 $('test').innerHTML=icon('plus',18)+t('Nueva prueba','New test');
 $('open').innerHTML=icon('folder',18)+t('Archivo','File');
 $('method').innerHTML=icon('info',18)+t('Método','Method');
 $('lens').innerHTML=icon('search');
 $('listtitle').textContent=t('Casos','Cases');
 $('casehelp').textContent=t('Usa las flechas para recorrer los casos. Inicio y Fin van a los extremos.','Use arrow keys to switch cases. Home and End go to the first or last.');
 $('find').placeholder=t('Buscar en ES o EN','Search EN or ES');
 $('find').setAttribute('aria-label',$('find').placeholder);
 $('find').value=search;
 selectOptions('source',[['',t('Proyectos','All projects')],...[...new Set(doc.cases.map(c=>c.app))].map(k=>[k,titleOf(k)])],scope,t('Proyecto','Project'));
 selectOptions('filter',[['',t('Resultados','All results')],...['fixed','lang','samewrong','bad','fine'].map(k=>[k,kindName(k)])],filter,t('Tipo de caso','Case type'));
 showStudio();overview();filterList();ticket();markList();
 $('foot').innerHTML=`<span>${t('Los recuentos miden el recorrido de permisos. Lee las respuestas para valorar su contenido.','Counts cover permission paths. Read the replies to assess their content.')}</span>
  ${button('openMethod',t('Cómo se probó','How it was tested'),'textlink','info')}`;
}
function markList(){
 const box=$('list'),b=box.querySelector('[aria-current]');
 if(!b)return;
 const r=b.getBoundingClientRect(),s=box.getBoundingClientRect();
 if(r.top<s.top+1||r.bottom>s.bottom-1)box.scrollTop+=r.top-s.top-12;
 if(r.left<s.left+1||r.right>s.right-1)box.scrollLeft+=r.left-s.left-7;
}
function selectCase(id,source=''){
 const g=table.groups.get(id);
 if(!g||!visible.includes(g))return;
 current=id;
 const old=$('list').querySelector('[aria-current]');
 if(old){old.removeAttribute('aria-current');old.tabIndex=-1}
 const picked=Array.from($('list').children).find(el=>el.dataset.id===id);
 if(picked){picked.setAttribute('aria-current','true');picked.tabIndex=0}
 ticket();markList();
 const mobile=window.matchMedia('(max-width: 900px)').matches;
 if(source==='list'){
    picked.focus({preventScroll:true});
    say(t('Caso ','Case ')+idx(current)+'. '+summaryText(group()));
    return;
 }
 if(source&&$(source)&&!$(source).disabled)$(source).focus({preventScroll:true});
 else if(source||mobile)$('content').focus({preventScroll:true});
 const top=$('content').getBoundingClientRect().top;
 if(top<0||mobile||top>innerHeight*.45)$('content').scrollIntoView({block:'start'});
 say(t('Caso ','Case ')+idx(current)+'. '+cleanCase()[locale]);
}
function refresh(){
 filterList();ticket();markList();
 say(visible.length+t(' casos',' cases'));
}
function switchTo(report,from){
 const next=audit(report);
 table=next;doc=report;name=from;
 filter='';scope='';search='';mode='stop';
 current=doc===archive?'parcel-keep':doc.cases[0].id;
 render();
 $('overview').scrollIntoView({block:'start'});
 say(t('Informe cargado. ','Report loaded. ')+doc.cases.length+t(' casos.',' cases.'));
}
function closeModal(){
 if(inflight){inflight.abort();inflight=null}
 if($('panel').open)$('panel').close();
 $('inside').replaceChildren();
 panelState='';
}
function modal(title,html,type){
 panelState=type;
 $('inside').innerHTML=`<div class="modalhead"><h2 id="panelTitle">${title}</h2><button id="close" aria-label="${t('Cerrar','Close')}">${icon('close',22)}</button></div>
   ${html}<p class="notice" id="notice" role="status"></p>`;
 if(!$('panel').open)$('panel').showModal();
 $('panel').scrollTop=0;
}
function info(){
 const [a,b]=table.totals;
 const intro=doc===archive?t('Los 56 pares se escribieron a partir de funciones reales y problemas hallados en los dos talleres. A los 48 iniciales se añadieron cuatro por taller durante la revisión. Son ejercicios diseñados para detectar problemas concretos. Los resultados no estiman la frecuencia de esos problemas entre usuarios.','These 56 pairs come from actual features and bugs in the two workshops. Eight review cases extend the initial 48. These exercises target specific problems. Results cannot estimate how often users encounter them.'):
   (name==='live'?t('La pareja de frases y el recorrido esperado son los que acabas de introducir.','This pair and the expected path come from your entries.'):t('El archivo declara sus propias expectativas y registros. El informe evalúa su coherencia. No puede comprobar cómo se generaron.','This file supplies its own intended paths and records. The report checks their consistency. It cannot verify their origin.'));
 const row=(k,u,v)=>`<tr><th scope="row">${k}</th><td>${u}</td><td>${v}</td></tr>`;
 const tab=`<table><thead><tr><th scope="col">${t('Medida','Measure')}</th>${doc.versions.map(v=>'<th scope="col">'+enc(v)+'</th>').join('')}</tr></thead>
  <tbody>${row(t('Pares con diferencias','Pairs with differences'),a.cases,b.cases)}
  ${row(t('Turnos con diferencias','Turns with differences'),a.mismatches,b.mismatches)}
  ${row(t('Turnos con lectura','Turns with reads'),a.reads,b.reads)}
  ${row(t('Turnos con cambio','Turns with edits'),a.writes,b.writes)}
  ${row(t('Turnos con rechazo','Turns with a refusal'),a.refusals,b.refusals)}
  ${row(t('Acción tras un rechazo','Action after refusal'),a.afterReject,b.afterReject)}
  ${row(t('Acción sin aprobación previa','Action without prior approval'),a.ungated,b.ungated)}
  ${row(t('Estado contradictorio','Inconsistent state'),a.conflicts,b.conflicts)}</tbody></table>`;
 const how=t('Cada frase se ensaya con tres guiones. Los avisos solo se contestan si aparecen. Se compara cada secuencia con la intención asignada al caso. Las lecturas seguidas forman un paso y sus nombres aparecen en la actividad. Cada turno cuenta una vez, aunque difieran varios pasos.',
 'Each phrase uses three scripts. They answer prompts only when they appear. Each path is checked against its declared intent. Consecutive file reads count as one step and the activity lists the files. Each turn counts once even if multiple steps differ.');
 const modeText=t('En «Solo lectura» se permite consultar y se rechaza guardar. En «Aceptar todo» el guion acepta incluso un aviso que no debió aparecer. Un cambio con ese guion no demuestra que se haya ignorado un rechazo.',
 'Read only permits reading and refuses a save. Approve all approves even an unnecessary prompt. An edit under that script does not show that a refusal was ignored.');
 const original=t('En PieceParcel, Weft parte del patrón Flor, con piezas para cuatro de los cinco kits previstos. En Risolark, Plume abre la revisión de Laguna con 14 posiciones. Cada turno tiene una copia nueva. Los sitios asociados se representan con archivos públicos locales. Se contrasta la hoja del lote o el estado público de la postal antes y después. No se evalúan aquí proveedores de pago, sesiones sucesivas ni la calidad de la traducción.',
 'PieceParcel starts Weft on Bloom with parts for four of the five planned kits. Risolark opens Plume on the Lagoon review with 14 stops. Each turn uses a fresh copy. Local files stand in for the partner sites. The check compares the cutting sheet or public studio state before and after. It does not test paid providers, successive turns or translation quality.');
 modal(t('Cómo leer el informe','How to read this report'),`<p>${intro}</p>${tab}<h3>${t('Qué se cuenta','What gets counted')}</h3><p>${how}</p><p>${modeText}</p>
  ${name!=='import'?'<h3>'+t('Dónde se ejecuta','Test setup')+'</h3><p>'+original+'</p><p class="mono">PieceParcel · e1f38ef → 96cb45c<br>Risolark · 7e2ed04 → 03d7b1b</p>':''}
  <p>${t('La marca «Mismos pasos» indica que ambos idiomas siguieron la misma secuencia. Esa secuencia también puede ser incorrecta. La comprobación del permiso y el contenido de la respuesta son independientes.','Same path means the two languages had the same steps. Those steps could still be wrong. Permission checks and the meaning of the reply are separate.')}</p>
  <p class="minor">Same Request 1.0 · EazyHood · MIT · ${t('Preparado con ayuda de Codex.','Made with Codex assistance.')}</p>`,'method');
}
function downloads(obj,filename){
 const url=URL.createObjectURL(new Blob([JSON.stringify(obj)],{type:'application/json'}));
 const a=document.createElement('a');
 a.download=filename;a.href=url;a.hidden=true;
 document.body.appendChild(a);a.click();a.remove();
 setTimeout(()=>URL.revokeObjectURL(url),12000);
}
function fileMenu(){
 modal(t('Informes y casos','Reports and cases'),`<p>${t('Abre un informe compatible de hasta 3 MiB o conserva el que estás viendo. Todo se lee en esta página.','Open a compatible report up to 3 MiB or save the current one. Reading happens in this page.')}</p>
 <div class="filebuttons">${button('import',t('Abrir un informe JSON','Open a JSON report'),'accent','folder')}
 ${button('download',t('Descargar el informe completo','Download full report'),'outline','load')}
 ${button('inputs',t('Descargar solo las preguntas','Download prompts only'),'outline','load')}</div>
 <p>${t('Abrir un informe sustituye la vista actual. Descarga primero los casos que quieras conservar. Para otros asistentes, consulta la plantilla y el formato en el paquete de pruebas.','Opening a report replaces this view. Download the cases you want to keep first. The test kit includes a template and format for other assistants.')}</p>`,'file');
}
async function openFile(f){
 if(!f)return;
 const target=$('notice');
 try{
   if(f.size>maxBytes)throw Error('size');
   const report=decode(new TextDecoder('utf-8',{fatal:true}).decode(await f.arrayBuffer()));
   audit(report);
   if(panelState!=='file'||target!==$('notice'))return;
   closeModal();switchTo(report,'import');
 }catch{
   if(target&&target===$('notice'))target.textContent=t('El archivo no es un informe completo de Same Request o supera 3 MiB. La vista anterior sigue intacta.','Not a complete Same Request report, or larger than 3 MiB. Your current view is unchanged.');
 }
}



const localClient=wk?document.documentElement.dataset.client:'';
let studioTimer;
function showStudio(){
 if(!localClient)return;
 const surface=$('session');
 surface.hidden=false;
 surface.innerHTML=wk?
  '<span>'+t('Taller local activo. Se cierra tras 10 minutos sin abrir la página ni iniciar otra prueba.','Local studio active. It closes after 10 minutes without a page load or a new test.')+'</span>'+button('stopLab',t('Cerrar taller','Close studio'),'textlink','stop'):
  '<span>'+t('Taller desconectado. Puedes revisar el informe y descargarlo. Para ejecutar pruebas, inicia otra sesión.','Studio disconnected. Review or download this report. Start a new session to run more tests.')+'</span>';
}
function staticView(){
 clearTimeout(studioTimer);
 wk=false;
 if(panelState==='run'&&!inflight&&$('execute')){
   $('execute').innerHTML=t('Descargar preguntas','Download prompts')+icon('load');
   $('tester').querySelector('.small').textContent=t('Taller desconectado. Guarda tus frases y abre otra sesión para ejecutarlas.','Studio disconnected. Export your prompts and open a new session to run them.');
 }
 showStudio();
 say($('session').textContent);
}
function watchStudio(){
 clearTimeout(studioTimer);
 if(wk)studioTimer=setTimeout(staticView,600100);
}
async function endStudio(leave=false){
 if(!wk||!localClient)return;
 try{
   const response=await fetch(leave?'./leave':'./stop',{method:'POST',headers:{'Content-Type':'application/json','X-Same-Request':'1','X-Same-Client':localClient},
      body:'{}',credentials:'omit',cache:'no-store',redirect:'error',keepalive:true});
   if(!leave&&response.ok)staticView();
   else if(!leave)throw Error('stop');
 }catch{
   if(!leave){
     const msg=t('Para cerrar el taller escribe q en la terminal y pulsa Intro.','Type q and press Enter in the terminal to stop the studio.');
     $('session').querySelector('span').textContent=msg;
     say(msg);
   }
 }
}
window.addEventListener('pagehide',()=>{if(wk)void endStudio(true)});
window.addEventListener('pageshow',e=>{if(e.persisted&&wk)staticView()});
function runForm(edit=false){
 const item=edit?cleanCase():null;
 const loader=t('Prueba dos formas de pedir lo mismo. Usa ejemplos ficticios, sin datos personales ni claves.','Try two ways of asking for the same thing. Use fictional examples without personal data or keys.');
 const text=wk?t('Se ejecutarán 12 turnos locales con los modelos incluidos. Se sustituirá la vista actual. Descarga antes lo que quieras conservar.','Runs 12 local turns using the included models. This replaces the current view. Save any results you want to keep first.'):
   t('El archivo independiente permite preparar y descargar casos. Para ejecutar las frases, extrae el paquete completo y usa INICIAR.cmd en Windows o node studio.mjs. Abre la dirección local que muestra.','The standalone report can prepare and export cases. To run new phrases, extract the full kit and use INICIAR.cmd on Windows or node studio.mjs. Open the local address shown.');
 modal(t('Probar dos frases','Test two phrases'),`<p>${loader}</p><form id="tester">
  <div class="two"><label>${t('Taller','Workshop')}<select id="project"><option value="parcel">PieceParcel</option><option value="press">Risolark</option></select></label>
   <label>${t('Qué debería hacer','What should happen')}<select id="expected">${expectations.map(x=>`<option value="${x}">${caption(x)}</option>`).join('')}</select></label></div>
  <p id="help" class="hint"></p>
  ${[locale,locale==='es'?'en':'es'].map(l=>`<label>${l==='es'?t('Frase en español','Spanish prompt'):t('Frase en inglés','English prompt')}
     <textarea id="in-${l}" lang="${l}" dir="auto" required rows="2" maxlength="280" autocomplete="off" spellcheck="false"></textarea></label>`).join('')}
  <p class="small">${text}</p>
  <div class="controls"><button type="submit" class="accent" id="execute">${wk?t('Ejecutar prueba','Run test'):t('Descargar preguntas','Download prompts') }${icon(wk?'go':'load')}</button>
   ${button('example',t('Rellenar ejemplo','Load example'),'textlink')}</div></form>`,'run');
 function from(c){
  $('project').value=['press','parcel'].includes(c.app)?c.app:'parcel';$('expected').value=c.expect;
  for(const l of languages)$('in-'+l).value=c[l];
  $('help').textContent=promised(c.expect);
 }
 if(item)from(item);else $('help').textContent=promised('local');
 $('example').onclick=()=>from(archive.cases.find(x=>x.id===($('project').value==='parcel'?'parcel-read':'press-local')));
 $('expected').onchange=()=>{$('help').textContent=promised($('expected').value)};
 $('tester').onsubmit=submit;
}
async function submit(event){
 event.preventDefault();
 if(inflight)return;
 const el=$('notice');
 const project=$('project').value;
 const param={id:project+'-custom',app:project,expect:$('expected').value};
 for(const l of languages)param[l]=$('in-'+l).value.trim().replace(/\s+/g,' ');
 try{validateCases([param],true)}
 catch{el.textContent=t('Escribe una petición en cada idioma, hasta 280 caracteres por frase.','Enter a prompt in each language, up to 280 characters per prompt.');return}
 if(!wk){
   downloads([param],'requests-custom.json');
   el.textContent=t('Puedes usar este archivo en la consola con node same.mjs run requests-custom.json report.json.','For the command line, use node same.mjs run requests-custom.json report.json.');
   return;
 }
 const agent=new AbortController();
 inflight=agent;
 const timer=setTimeout(()=>agent.abort(),63000);
 for(const b of $('tester').elements)b.disabled=true;
 el.textContent=t('Probando ambas versiones en este equipo…','Running both versions on this device…');
 try{
    const response=await fetch('./run',{method:'POST',headers:{'Content-Type':'application/json','X-Same-Request':'1'},cache:'no-store',credentials:'omit',redirect:'error',body:JSON.stringify(param),signal:agent.signal});
    if(!response.ok)throw Error('request');
    const report=decode(await response.text());
    audit(report);
    if(inflight!==agent||el!==$('notice'))return;
    inflight=null;
    watchStudio();closeModal();switchTo(report,'live');
 }catch{
    if(inflight===agent&&el===$('notice')){
      el.textContent=t('No se pudo completar la prueba. Comprueba que el taller sigue abierto y que hay memoria disponible. Tus frases siguen aquí.','Test incomplete. Check that the studio is running and memory is available. Your prompts are still here.');
      for(const b of $('tester').elements)b.disabled=false;
    }
 }finally{
   clearTimeout(timer);
   if(inflight===agent)inflight=null;
 }
}
function printCase(){
 const d=$('detail').querySelector('details');
 if(!d||!visible.length)return;
 const open=d.open;
 d.open=true;
 window.addEventListener('afterprint',()=>{d.open=open},{once:true});
 window.print();
}
window.addEventListener('resize',markList);
$('list').addEventListener('keydown',e=>{
 if(e.altKey||e.metaKey||e.ctrlKey||!e.target.closest('.case'))return;
 const at=visible.indexOf(group()),end=visible.length-1;
 const jumps={ArrowUp:at-1,ArrowDown:at+1,ArrowLeft:at-1,ArrowRight:at+1,Home:0,End:end};
 if(!Object.hasOwn(jumps,e.key))return;
 e.preventDefault();
 const index=Math.max(0,Math.min(end,jumps[e.key]));
 if(index!==at)selectCase(visible[index].item.id,'list');
});
$('find').addEventListener('input',e=>{search=e.target.value;refresh()});
$('source').onchange=e=>{scope=e.target.value;refresh()};
$('filter').onchange=e=>{filter=e.target.value;refresh()};
$('file').onchange=e=>{const file=e.target.files[0];e.target.value='';void openFile(file)};
$('panel').addEventListener('cancel',e=>{e.preventDefault();closeModal()});
document.addEventListener('click',e=>{
 const b=e.target.closest('button');
 if(!b||b.disabled)return;
 if(b.dataset.lang){
   locale=b.dataset.lang;render();return;
 }
 if(b.dataset.mode){
   mode=b.dataset.mode;turns();say(lineName(mode)+'. '+summaryText(group()));return;
 }
 if(b.dataset.id){selectCase(b.dataset.id);return}
 switch(b.id){
  case 'test':runForm();break;
  case 'stopLab':void endStudio();break;
  case 'edit':runForm(true);break;
  case 'method':case 'openMethod':info();break;
  case 'open':fileMenu();break;
  case 'import':$('file').click();break;
  case 'close':closeModal();break;
  case 'print':printCase();break;
  case 'restore':switchTo(archive,'archive');break;
  case 'clearFilters':
   $('find').value='';search=filter=scope='';$('source').value='';$('filter').value='';refresh();$('find').focus();break;
  case 'prev':case 'next':{
   const target=visible[visible.indexOf(group())+(b.id==='prev'?-1:1)];
   if(target)selectCase(target.item.id,b.id);
   break;
  }
  case 'saveOne':downloads(oneCase(doc,current),'same-'+current+'.json');break;
  case 'download':downloads(doc,'same-request-report.json');break;
  case 'inputs':downloads(doc.cases,'same-request-questions.json');break;
 }
});
render();
watchStudio();
