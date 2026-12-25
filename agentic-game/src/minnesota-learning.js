// Anonymous local practice history; no identity, authority or credentials.
import {COUNTIES} from './minnesota-graph.js';
import {DOMAINS,lessonIds,lesson,gradeLesson} from './minnesota-curriculum.js';
import {makeReceipt} from './minnesota-coop.js';
export const HISTORY_KEY='gopher-006-history-v1',MAX_ATTEMPTS=8192;
const IDS=new Set(lessonIds()),COUNTYSET=new Set(COUNTIES.map(c=>c.id));
function attempt(id,input){if(!IDS.has(id))throw Error('Unknown lesson');const r=gradeLesson(id,input);if(r.status==='INVALID_ANSWER')throw Error('Invalid numeric answer');return {id,input:input.trim(),correct:r.correct};}
function validate(p){if(!p||!Array.isArray(p.attempts)||p.attempts.length>MAX_ATTEMPTS)throw Error('Invalid history');const expected={schema:'GOPHER-006-V1',provenance:'SYNTHETIC_PRACTICE_ONLY',attempts:p.attempts.map(a=>attempt(a.id,a.input)),authority:false,qualified:false};if(JSON.stringify(p)!==JSON.stringify(expected))throw Error('History mismatch');return expected.attempts;}
export function createLearning(initial){
 const log=initial===undefined?[]:validate(initial);
 const latest=new Map(log.map(a=>[a.id,a]));
 function scope(c,d){if(!COUNTYSET.has(c)||!DOMAINS.includes(d))throw Error('Invalid scope');return c+'/'+d+'/';}
 function metrics(county){const entries=[...latest.values()].filter(a=>!county||a.id.startsWith(county+'/'));return {covered:entries.length,correct:entries.filter(a=>a.correct).length,capacity:county?24:2088};}
 return Object.freeze({
 submit(id,input){if(log.length>=MAX_ATTEMPTS)throw Error('History limit reached; export and reset');const a=attempt(id,input);log.push(a);latest.set(id,a);return gradeLesson(id,a.input);},
 recommend(c,d){const prefix=scope(c,d);for(let l=1;l<=4;l++){const id=prefix+l;if(!latest.get(id)?.correct)return {id,reason:latest.has(id)?'Review latest mistake':'Learn next prerequisite'};}return {id:prefix+4,reason:'All four levels correct on latest attempts; optional review'};},
 mistakes(c,d){const prefix=scope(c,d);return [1,2,3,4].map(l=>{const id=prefix+l,all=log.filter(a=>a.id===id),last=latest.get(id);return {level:l,attempts:all.length,errors:all.filter(a=>!a.correct).length,needsReview:!!last&&!last.correct,concept:lesson(id).trap};});},
 progress(){return {...metrics(),attempts:log.length,authority:false};},
 counties(){return COUNTIES.map(c=>({...c,...metrics(c.id)}));},
 payload(){return {schema:'GOPHER-006-V1',provenance:'SYNTHETIC_PRACTICE_ONLY',attempts:log.map(a=>({...a})),authority:false,qualified:false};}
 });
}
export function loadLearning(storage){const raw=storage.getItem(HISTORY_KEY);if(raw===null)return createLearning();if(raw.length>2000000)throw Error('History too large');return createLearning(JSON.parse(raw));}
export function saveLearning(storage,model){storage.setItem(HISTORY_KEY,JSON.stringify(model.payload()));}
export async function replayLearning(receipt,subtle){try{const model=createLearning(receipt.payload);return JSON.stringify(receipt)===JSON.stringify(await makeReceipt(model,subtle));}catch{return false;}}
