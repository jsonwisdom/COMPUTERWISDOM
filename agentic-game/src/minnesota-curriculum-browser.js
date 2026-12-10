import {COUNTIES} from './minnesota-graph.js';
import {makeReceipt} from './minnesota-coop.js';
import {DOMAINS,lessonIds,lesson,createSession,replayCurriculum} from './minnesota-curriculum.js';
const $=id=>document.getElementById(id),s=createSession(),ids=lessonIds();
function option(select,value,text){const o=document.createElement('option');o.value=value;o.textContent=text;$(select).append(o);}
for(const c of COUNTIES)option('county',c.id,c.name);$('county').value='27145';
for(const d of DOMAINS)option('domain',d,d);
const id=()=>['county','domain','level'].map(k=>$(k).value).join('/');
function show(r){$('feedback').textContent=r.status+' — '+r.explanation+' | '+r.trap;}
function render(){const q=lesson(id()),r=s.result(id()),p=s.progress();$('prompt').textContent=q.prompt;$('vocab').textContent=q.vocabulary;$('unit').textContent='Answer ('+q.unit+')';$('progress').textContent=p.attempted+' / '+p.capacity+' attempted · '+p.correct+' correct';$('meter').value=p.attempted;$('answer').value='';$('answer').disabled=!!r;$('submit').disabled=!!r;$('feedback').textContent='';if(r)show(r);}
for(const k of ['county','domain','level'])$(k).addEventListener('change',render);
$('form').addEventListener('submit',e=>{e.preventDefault();const r=s.submit(id(),$('answer').value);if(r.status==='INVALID_ANSWER'){$('feedback').textContent='Enter a nonnegative number.';return;}render();});
$('next').addEventListener('click',()=>{const start=ids.indexOf(id()),order=ids.slice(start+1).concat(ids.slice(0,start+1)),n=order.find(i=>!s.result(i));if(!n){$('feedback').textContent='All lessons attempted.';return;}const a=n.split('/');['county','domain','level'].forEach((k,i)=>$(k).value=a[i]);render();$('answer').focus();});
$('save').addEventListener('click',async()=>{try{const r=await makeReceipt(s);const text=JSON.stringify(r,null,2);$('receipt').value=text;const url=URL.createObjectURL(new Blob([text],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download='gopher-005-receipt.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}catch(e){$('status').textContent=e.message;}});
$('replay').addEventListener('click',async()=>{const raw=$('receipt').value;try{if(raw.length>1000000)throw Error('Receipt too large');const ok=await replayCurriculum(JSON.parse(raw));if($('receipt').value===raw)$('status').textContent=ok?'REPLAY MATCH — synthetic only':'REPLAY MISMATCH';}catch(e){$('status').textContent=e.message;}});render();
