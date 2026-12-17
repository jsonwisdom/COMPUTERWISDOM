import {COUNTIES} from './minnesota-graph.js';
import {arcadeCases,caseFile,createArcade,buildArcadeForest,replayArcade,verifyForestProof} from './minnesota-arcade.js';
import {makeReceipt} from './minnesota-coop.js';
// Dependency-injected DOM for offline interaction regression; real browser entry below.
export function mountArcade(doc,env=globalThis){
 const $=id=>doc.getElementById(id),model=createArcade();let current=null,forest=null,busy=false;
 function option(k,v,t){const o=doc.createElement('option');o.value=v;o.textContent=t;$(k).append(o);}
 for(const c of COUNTIES)option('county',c.id,c.name);$('county').value='27145';for(const c of arcadeCases())option('case',c.id,c.title);$('case').value=arcadeCases()[0].id;
 function lock(){for(const k of ['county','case','start'])$(k).disabled=busy||!!current;for(const k of ['build','replay'])$(k).disabled=busy||!!current;for(const k of ['proof','export','tree','leaf'])$(k).disabled=busy||!!current||!forest;for(const b of $('choices').querySelectorAll('button'))b.disabled=busy;const numeric=!!current&&model.question(current).kind==='number';$('answer').disabled=busy||!numeric;$('submit').disabled=busy||!numeric;}
 function invalidate(){forest=null;$('root').textContent='Rebuild to include completed missions.';$('tree').replaceChildren();$('leaf').replaceChildren();$('proof-status').textContent='';}
 function show(){const q=model.question(current);$('role').textContent=q.role;$('prompt').textContent=q.prompt;$('answer').value='';$('choices').replaceChildren();for(const [i,text] of q.choices.entries()){const b=doc.createElement('button');b.type='button';b.textContent=text;b.addEventListener('click',()=>turn(i));$('choices').append(b);}lock();}
 function turn(input){if(busy||!current)return;try{const r=model.submit(current,input);$('feedback').textContent=(r.correct?'Correct. ':'Review. ')+r.feedback;if(r.complete){current=null;invalidate();$('role').textContent='Mission complete — original retained';$('prompt').textContent='Choose another county or case.';$('choices').replaceChildren();$('count').textContent=model.count()+' completed fictional missions';lock();}else show();}catch(e){$('feedback').textContent=e.message;}}
 async function run(fn){if(busy||current)return;busy=true;lock();try{await fn();}catch(e){$('status').textContent=e.message;}finally{busy=false;lock();}}
 $('start').addEventListener('click',()=>{if(busy||current)return;try{const c=caseFile($('case').value);current=model.start($('county').value,c.id);$('claim').textContent=c.claim;$('records').replaceChildren();for(const r of c.records){const p=doc.createElement('li');p.textContent=r.id+' · '+r.kind+' · '+(r.value??(r.available?'available':'not supplied'));$('records').append(p);}$('feedback').textContent='';show();}catch(e){$('feedback').textContent=e.message;}});
 $('form').addEventListener('submit',e=>{e.preventDefault();if(current&&model.question(current).kind==='number')turn($('answer').value);});
 function leaves(){ $('leaf').replaceChildren();const t=forest?.payload().trees.find(t=>t.id===$('tree').value);if(t){for(let i=0;i<t.count;i++)option('leaf',String(i),'Mission '+(i+1));$('leaf').value='0';}}
 $('tree').addEventListener('change',leaves);
 $('build').addEventListener('click',()=>run(async()=>{forest=await buildArcadeForest(model);const p=forest.payload();$('tree').replaceChildren();for(const t of p.trees)option('tree',t.id,t.id+' · '+t.count+' missions');if(p.trees.length)$('tree').value=p.trees[0].id;else forest=null;leaves();$('root').textContent=p.forestRoot?'Fictional forest root: '+p.forestRoot:'No completed missions; no root.';}));
 $('proof').addEventListener('click',()=>run(async()=>{if(!forest)return;const p=forest.proof($('tree').value,Number($('leaf').value));$('proof-status').textContent=await verifyForestProof(p,forest.payload().forestRoot)?'NESTED PROOF MATCH — fictional records only':'PROOF MISMATCH';}));
 $('export').addEventListener('click',()=>run(async()=>{if(!forest)return;const r=await makeReceipt(forest);$('receipt').value=JSON.stringify(r,null,2);$('status').textContent='Receipt ready to copy or save; no promotion.';}));
 $('replay').addEventListener('click',()=>run(async()=>{const raw=$('receipt').value;if(raw.length>4000000)throw Error('Receipt too large');$('status').textContent=await replayArcade(JSON.parse(raw))?'REPLAY MATCH — fictional practice only':'REPLAY MISMATCH';}));
 $('count').textContent='0 completed fictional missions';lock();return model;
}
if(typeof document!=='undefined')mountArcade(document);
