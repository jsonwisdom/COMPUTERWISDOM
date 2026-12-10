// Local measurement only. Reuses 005 generation/grading and 004 hashing.
import {lesson,gradeLesson,lessonIds} from './minnesota-curriculum.js';
import {makeReceipt} from './minnesota-coop.js';
const IDS=new Set(lessonIds());
export const BRIDGE=Object.freeze({schema:'GOPHER-007-V1',authority:false,qualified:false,
 JAYSPACE:'READ_ONLY_SOURCE_RECOVERED',JOYSPACE:'READ_ONLY_SOURCE_RECOVERED',JMATH:'UNRESOLVED',ALMS:'CANDIDATE_ONLY',HEX64:'SHA256_FORMAT_ONLY'});
// Match the same concept, but use disjoint numeric forms and distinct correct answers.
// No random allocation or independent human assessor is claimed.
export function forms(id){
 if(!IDS.has(id))throw Error('Unknown lesson');
 const used=new Set(),prompts=new Set(),out=[];
 for(let v=1;v<=4096&&out.length<3;v++){
  const q=lesson(id,v),a=gradeLesson(id,'0',v).answer;
  if(used.has(a)||prompts.has(q.prompt))continue;
  used.add(a);prompts.add(q.prompt);out.push(v);
 }
 if(out.length!==3)throw Error('Distinct forms unavailable');
 return out;
}
const roles=['baseline','practice','post'];
export function createBridge(initial){
 const done=new Map(),active=new Map();
 function start(id){if(done.has(id)||active.has(id))throw Error('Lesson already started');active.set(id,{id,variants:forms(id),turns:[]});}
 function question(id){const m=active.get(id);if(!m)throw Error('Start a trial first');const i=m.turns.length,q=lesson(id,m.variants[i]);return {phase:roles[i],prompt:q.prompt,unit:q.unit};}
 function submit(id,value){
  const m=active.get(id);if(!m)throw Error('No active trial');
  const i=m.turns.length,v=m.variants[i],r=gradeLesson(id,value,v);
  if(r.status==='INVALID_ANSWER')throw Error('Invalid numeric answer');
  m.turns.push({phase:roles[i],variant:v,input:value.trim(),correct:r.correct});
  if(m.turns.length===3){done.set(id,m);active.delete(id);}
  // Baseline and post do not reveal the key. Practice supplies instruction.
  return {phase:roles[i],complete:i===2,...(i===1?{correct:r.correct,explanation:r.explanation,trap:r.trap}:{})};
 }
 function metrics(){const pairs=[...done.values()],n=pairs.length,pre=pairs.filter(m=>m.turns[0].correct).length,post=pairs.filter(m=>m.turns[2].correct).length;return {pairs:n,preCorrect:pre,postCorrect:post,deltaPercentagePoints:n?100*(post-pre)/n:null,improved:pairs.filter(m=>!m.turns[0].correct&&m.turns[2].correct).length,regressed:pairs.filter(m=>m.turns[0].correct&&!m.turns[2].correct).length,authority:false};}
 function payload(){return {schema:BRIDGE.schema,provenance:'SYNTHETIC_PRACTICE_ONLY',trials:[...done.values()].map(m=>({id:m.id,variants:[...m.variants],turns:m.turns.map(t=>({...t}))})),metrics:metrics(),authority:false,qualified:false};}
 if(initial!==undefined){if(!Array.isArray(initial.trials)||initial.trials.length>IDS.size)throw Error('Invalid trials');for(const m of initial.trials){if(!Array.isArray(m.turns)||m.turns.length!==3)throw Error('Incomplete trial');start(m.id);for(const t of m.turns)submit(m.id,t.input);}if(JSON.stringify(initial)!==JSON.stringify(payload()))throw Error('Replay mismatch');}
 return Object.freeze({start,question,submit,metrics,payload,has:id=>done.has(id),inProgress:id=>active.has(id)});
}
export async function replayBridge(receipt,subtle){try{return JSON.stringify(receipt)===JSON.stringify(await makeReceipt(createBridge(receipt.payload),subtle));}catch{return false;}}
export async function exportCandidate(model,subtle){const receipt=await makeReceipt(model,subtle);return {format:'GOPHER-007-LOCAL-CANDIDATE',receipt,receipt_hash:'sha256:'+receipt.sha256,alms_schema:'RECEIPT_V1',promotion:'BLOCKED',missing:['actor_hash','verifier_env_hash','execution_block_hash','observed_roots','JCS_SHA256 conformance','other required AL receipt fields'],authority:false};}
