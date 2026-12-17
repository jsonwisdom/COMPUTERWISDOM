import {makeReceipt} from './minnesota-coop.js';
import {createObservatory,loadObservatory} from './minnesota-observatory.js';
import {RESEARCH} from './minnesota-forest-research.js';
import {civicCases,gradeCivic,buildForest,verifyForestProof,replayForest} from './minnesota-forest.js';
const $=id=>document.getElementById(id),cases=civicCases(),attempts=new Map();let obs=createObservatory(),forest=null,busy=false;
const controls=['load','build','proof','export','replay','case'];
function lock(){for(const k of controls)$(k).disabled=busy||(['proof','export'].includes(k)&&!forest);for(const b of $('choices').querySelectorAll('button'))b.disabled=busy||attempts.has($('case').value);}
function invalidate(){forest=null;$('root').textContent='History changed; rebuild forest.';$('tree').replaceChildren();$('proof-status').textContent='';lock();}
async function run(fn){if(busy)return;busy=true;lock();try{await fn();}catch(e){$('status').textContent=e.message;}finally{busy=false;lock();}}
function progress(){const m=obs.metrics();$('progress').textContent=m.pairs+' completed pairs · '+m.holdouts+' holdouts · '+(m.deltaPercentagePoints===null?'Improvement not measured':m.deltaPercentagePoints.toFixed(1)+' percentage points post change');}
for(const c of cases){const o=document.createElement('option');o.value=c.id;o.textContent=c.title;$('case').append(o);}
function show(){const c=cases.find(x=>x.id===$('case').value);$('prompt').textContent=c.prompt;$('choices').replaceChildren();const prior=attempts.get(c.id);$('feedback').textContent=prior?(prior.correct?'Correct. ':'Review. ')+prior.why:'';c.choices.forEach((v,i)=>{const b=document.createElement('button');b.textContent=v;b.addEventListener('click',()=>{if(busy||attempts.has(c.id))return;attempts.set(c.id,gradeCivic(c.id,i));invalidate();show();});$('choices').append(b);});lock();}
$('case').addEventListener('change',show);
for(const r of RESEARCH.records){const p=document.createElement('p'),a=document.createElement('a');a.href=r.source;a.textContent=r.id;p.append(a,document.createTextNode(' — '+r.observation+' LIMIT: '+r.limit));$('research').append(p);}
$('load').addEventListener('click',()=>run(async()=>{obs=await loadObservatory(localStorage);progress();invalidate();$('status').textContent='Read-only 008 history checked.';}));
$('build').addEventListener('click',()=>run(async()=>{forest=await buildForest(await makeReceipt(obs),[...attempts.values()]);const p=forest.payload();$('root').textContent='Forest root: '+p.forestRoot;$('tree').replaceChildren();for(const t of p.trees){const o=document.createElement('option');o.value=t.id;o.textContent=t.id+' · '+t.count+' leaves';$('tree').append(o);}$('status').textContent='Forest built; local integrity only.';}));
$('proof').addEventListener('click',()=>run(async()=>{const p=forest.proof($('tree').value,0);$('proof-status').textContent=await verifyForestProof(p,forest.payload().forestRoot)?'NESTED PROOF MATCH — not source authentication':'PROOF MISMATCH';}));
$('export').addEventListener('click',()=>run(async()=>{const r=await makeReceipt(forest),text=JSON.stringify(r,null,2);$('receipt').value=text;const url=URL.createObjectURL(new Blob([text],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download='gopher-009-forest.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}));
$('replay').addEventListener('click',()=>run(async()=>{const raw=$('receipt').value;if(raw.length>4000000)throw Error('Receipt too large');$('status').textContent=await replayForest(JSON.parse(raw))?'REPLAY MATCH — promotion blocked':'REPLAY MISMATCH';}));progress();show();
