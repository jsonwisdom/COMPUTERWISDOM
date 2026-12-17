// Anonymous local assessment; reuse the 007 bridge, 005 grader, and 004 hash.
import {COUNTIES} from './minnesota-graph.js';
import {DOMAINS,lesson,gradeLesson,lessonIds} from './minnesota-curriculum.js';
import {BRIDGE,forms,createBridge,replayBridge} from './minnesota-bridge.js';
import {makeReceipt} from './minnesota-coop.js';
export const KEY='gopher-008-observatory-v1',SCHEMA='GOPHER-008-V1';
const IDS=new Set(lessonIds());
export function holdoutVariant(id){
 if(!IDS.has(id))throw Error('Unknown lesson');
 const training=forms(id),answers=new Set(training.map(v=>gradeLesson(id,'0',v).answer)),prompts=new Set(training.map(v=>lesson(id,v).prompt));
 // Separate deterministic seed range, not a statistically independent learner or secret exam.
 for(let v=2048;v<=4096;v++)if(!training.includes(v)&&!answers.has(gradeLesson(id,'0',v).answer)&&!prompts.has(lesson(id,v).prompt))return v;
 throw Error('No distinct holdout');
}
function holdoutRecord(id,input){const v=holdoutVariant(id),r=gradeLesson(id,input,v);if(r.status==='INVALID_ANSWER')throw Error('Invalid numeric answer');return {id,variant:v,input:input.trim(),correct:r.correct};}
function summarize(trials,holdouts){
 const n=trials.length,pre=trials.filter(t=>t.turns[0].correct).length,post=trials.filter(t=>t.turns[2].correct).length;
 const h=trials.filter(t=>holdouts.has(t.id)),hn=h.length,hpre=h.filter(t=>t.turns[0].correct).length,hcorrect=h.filter(t=>holdouts.get(t.id).correct).length;
 return {pairs:n,preCorrect:pre,postCorrect:post,deltaPercentagePoints:n?100*(post-pre)/n:null,improved:trials.filter(t=>!t.turns[0].correct&&t.turns[2].correct).length,regressed:trials.filter(t=>t.turns[0].correct&&!t.turns[2].correct).length,holdouts:hn,holdoutBaselineCorrect:hpre,holdoutCorrect:hcorrect,holdoutDeltaPercentagePoints:hn?100*(hcorrect-hpre)/hn:null};
}
export function createObservatory(initial){
 let bridge=createBridge(initial?.bridge),held=new Map();
 if(initial!==undefined){
  if(!initial||!Array.isArray(initial.holdouts)||initial.holdouts.length>IDS.size)throw Error('Invalid holdouts');
  for(const a of initial.holdouts){if(!bridge.has(a.id)||held.has(a.id))throw Error('Invalid or duplicate holdout');held.set(a.id,holdoutRecord(a.id,a.input));}
 }
 function metrics(){return {...summarize(bridge.payload().trials,held),authority:false};}
 function matrix(){
  const buckets=new Map();for(const t of bridge.payload().trials){const k=t.id.split('/').slice(0,2).join('/');if(!buckets.has(k))buckets.set(k,[]);buckets.get(k).push(t);}
  return COUNTIES.flatMap(c=>DOMAINS.map(domain=>({county:c.id,name:c.name,domain,capacity:4,...summarize(buckets.get(c.id+'/'+domain)??[],held)})));
 }
 function payload(){return {schema:SCHEMA,provenance:'SYNTHETIC_PRACTICE_ONLY',bridge:bridge.payload(),holdouts:[...held.values()].map(h=>({...h})),metrics:metrics(),authority:false,qualified:false};}
 if(initial!==undefined&&JSON.stringify(initial)!==JSON.stringify(payload()))throw Error('History replay mismatch');
 return Object.freeze({
  start:id=>bridge.start(id),question:id=>bridge.question(id),submit:(id,input)=>bridge.submit(id,input),has:id=>bridge.has(id),inProgress:id=>bridge.inProgress(id),
  holdoutQuestion(id){if(!bridge.has(id)||held.has(id))throw Error('Complete paired trial first; one holdout only');const q=lesson(id,holdoutVariant(id));return {phase:'holdout',prompt:q.prompt,unit:q.unit};},
  submitHoldout(id,input){if(!bridge.has(id)||held.has(id))throw Error('Holdout unavailable');const h=holdoutRecord(id,input);held.set(id,h);return {phase:'holdout',complete:true};},
  hasHoldout:id=>held.has(id),metrics,matrix,payload
 });
}
export async function replayObservatory(receipt,subtle){try{return JSON.stringify(receipt)===JSON.stringify(await makeReceipt(createObservatory(receipt.payload),subtle));}catch{return false;}}
export async function saveObservatory(storage,model,subtle){const r=await makeReceipt(model,subtle);storage.setItem(KEY,JSON.stringify(r));return r;}
export async function loadObservatory(storage,subtle){const raw=storage.getItem(KEY);if(raw===null)return createObservatory();if(raw.length>4000000)throw Error('History too large');const r=JSON.parse(raw);if(!await replayObservatory(r,subtle))throw Error('History integrity mismatch');return createObservatory(r.payload);}
export async function import007(receipt,subtle){if(!await replayBridge(receipt,subtle))throw Error('Invalid 007 receipt');const b=createBridge(receipt.payload);const empty=createObservatory().payload();empty.bridge=b.payload();empty.metrics={...summarize(b.payload().trials,new Map()),authority:false};return createObservatory(empty);}
export async function candidate(model,subtle){const receipt=await makeReceipt(model,subtle);return {format:'GOPHER-008-LOCAL-CANDIDATE',receipt,receipt_hash:'sha256:'+receipt.sha256,alms_schema:'RECEIPT_V1',promotion:'BLOCKED',JMATH:BRIDGE.JMATH,authority:false};}
export async function replayCandidate(c,subtle){try{if(!await replayObservatory(c.receipt,subtle))return false;return JSON.stringify(c)===JSON.stringify(await candidate(createObservatory(c.receipt.payload),subtle));}catch{return false;}}
