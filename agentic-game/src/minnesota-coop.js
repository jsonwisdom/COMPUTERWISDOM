// Pass-and-play: two roles, no identity or real geography claims.
import {COUNTIES,practiceGraph,graphQuestion,gradeGraph} from './minnesota-graph.js';
import {listMinnesotaChallenges,gradeMinnesotaAnswer} from './minnesota.js';
export const VOCAB=Object.freeze({
 Civics:'Quorum: the minimum attendance required to conduct specified business.',
 Education:'Enrollment: registered learners, not necessarily completed lessons.',
 Energy:'Megawatt-hour: a measure of energy, not instantaneous power.',
 Healthcare:'Sample: the people measured, not automatically the whole population.',
 Banking:'Credit union: a member-owned financial cooperative.',
 Transportation:'Lane-mile: one mile of one traffic lane.'
});
const ids=new Set(COUNTIES.map(c=>c.id));
const domainChallenges=new Map(listMinnesotaChallenges().filter(c=>c.level!==4).map(c=>[c.domain,c]));
function config(c){if(!c||!ids.has(c.a)||!ids.has(c.b)||c.a===c.b||!domainChallenges.has(c.domain))throw Error('Choose distinct counties and a domain');return {a:c.a,b:c.b,domain:c.domain};}
function numeric(v){if(typeof v!=='string'||v.length>32||!/^\d+(?:\.\d+)?$/.test(v.trim())||!Number.isFinite(Number(v)))throw Error('Enter a nonnegative number');return v.trim();}
export function createMission(c){
 const settings=config(c),g=practiceGraph(),lesson=domainChallenges.get(settings.domain),q=graphQuestion(g,settings.a,settings.b,2);
 const turns=[];
 return Object.freeze({
  settings:()=>({...settings}),
  prompt:()=>turns.length===0?{role:'Navigator',text:q.prompt,unit:'edges'}:turns.length===1?{role:'Civic analyst',text:lesson.prompt,unit:lesson.unit}:null,
  submit(value){
   if(turns.length>=2)throw Error('Mission complete');
   const input=numeric(value);
   const r=turns.length===0?gradeGraph(q,input):gradeMinnesotaAnswer(lesson.id,input);
   if(r.status==='INVALID_ANSWER')throw Error('Invalid answer for this role');
   const turn={role:turns.length===0?'Navigator':'Civic analyst',input,status:r.status,explanation:r.explanation};
   turns.push(turn);return {...turn};
  },
  payload(){if(turns.length!==2)throw Error('Complete both roles first');return {schema:'GOPHER-004-V1',provenance:'SYNTHETIC_PRACTICE_ONLY',settings:{...settings},turns:turns.map(t=>({...t})),correct:turns.filter(t=>t.status==='PRACTICE_CORRECT').length,authority:false,qualified:false};}
 });
}
export async function hashBytes(bytes,subtle=globalThis.crypto?.subtle){if(!subtle)throw Error('SHA-256 unavailable');return Array.from(new Uint8Array(await subtle.digest('SHA-256',bytes)),b=>b.toString(16).padStart(2,'0')).join('');}
async function digest(payload,subtle){return hashBytes(new TextEncoder().encode(JSON.stringify(payload)),subtle);}
export async function makeReceipt(mission,subtle){const payload=mission.payload();return {payload,sha256:await digest(payload,subtle)};}
export async function replayReceipt(receipt,subtle){
 try{
  const p=receipt.payload;if(!Array.isArray(p.turns)||p.turns.length!==2)return false;
  const mission=createMission(p.settings);for(const turn of p.turns)mission.submit(turn.input);
  const expected=await makeReceipt(mission,subtle);
  return JSON.stringify(receipt)===JSON.stringify(expected);
 }catch{return false;}
}
