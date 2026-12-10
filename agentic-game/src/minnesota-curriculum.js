import {COUNTIES} from './minnesota-graph.js';
import {VOCAB,makeReceipt} from './minnesota-coop.js';
import {gradeMinnesotaChallenge,DESIGN_CAPACITY} from './minnesota.js';
import {createRng} from './engine.js';
export const DOMAINS=Object.freeze(Object.keys(VOCAB));
const contexts={
 Civics:['eligible voters','cast ballots','turnout','Eligible voters are the denominator, not all residents.'],
 Education:['enrolled students','completed the lesson','completion','Completion is not mastery.'],
 Energy:['megawatt-hours generated','came from renewable sources','renewable share','Generation is not consumption.'],
 Healthcare:['survey respondents','reported insurance coverage','reported coverage','A sample is not the entire county.'],
 Banking:['financial institutions','are credit unions','credit union share','Counts do not measure deposits.'],
 Transportation:['road segments inspected','passed inspection','inspection pass rate','Segment counts do not measure road mileage.']
};
const counties=new Map(COUNTIES.map(c=>[c.id,c]));
export function lessonIds(){return COUNTIES.flatMap(c=>DOMAINS.flatMap(d=>[1,2,3,4].map(l=>c.id+'/'+d+'/'+l)));}
function build(id,variant=0){
 if(!Number.isInteger(variant)||variant<0||variant>4096)throw Error('Invalid variant');
 if(typeof id!=='string')throw Error('Invalid lesson ID');
 const [county,domain,l,...rest]=id.split('/'),level=Number(l);
 if(rest.length||!counties.has(county)||!DOMAINS.includes(domain)||![1,2,3,4].includes(level)||l!==String(level))throw Error('Invalid lesson ID');
 const name=counties.get(county).name,rng=createRng(Number(county)*100+DOMAINS.indexOf(domain)*10+level+variant*1000003),n=(a,b)=>a+Math.floor(rng()*(b-a+1));
 const total=100*n(1,4),part=total*n(20,80)/100,other=100*n(1,4),part2=other*n(20,80)/100;
 const [population,event,metric,trap]=contexts[domain],story='Synthetic exercise — '+name+' County: ',facts={total,part,other,part2};
 let prompt,answer,unit,explanation;
 if(level===1){prompt=story+'Of '+total+' '+population+', '+part+' '+event+'. How many are outside that subgroup?';answer=total-part;unit='units';explanation=total+' − '+part+' = '+answer;}
 if(level===2){prompt=story+'Of '+total+' '+population+', '+part+' '+event+'. What percentage is in that subgroup?';answer=100*part/total;unit='%';explanation=part+' / '+total+' × 100 = '+answer+'%';}
 if(level===3){prompt=story+'Two disjoint groups of '+population+' contain '+total+' and '+other+' respectively; '+part+' and '+part2+' '+event+'. Calculate the combined '+metric+' percentage, rounded to two decimals.';answer=Math.round(10000*(part+part2)/(total+other))/100;unit='%';explanation='('+part+' + '+part2+') / ('+total+' + '+other+') × 100 ≈ '+answer+'%';}
 if(level===4){const actual=100*part/total,reported=actual+n(1,15);facts.reported=reported;prompt=story+'Of '+total+' '+population+', '+part+' '+event+'. A report claims '+reported+'% '+metric+'. By how many percentage points does the report exceed the calculated rate?';answer=reported-actual;unit='percentage points';explanation=reported+' − '+actual+' = '+answer+' percentage points. Arithmetic alone does not establish motive.';}
 return {id,county,domain,level,template:domain+'-L'+level,prompt,answer,unit,explanation,trap,vocabulary:VOCAB[domain],facts,provenance:'SYNTHETIC_PRACTICE_ONLY',authority:false,qualified:false};
}
export function lesson(id,variant=0){const {answer,...p}=build(id,variant);return p;}
export function gradeLesson(id,v,variant=0){const c=build(id,variant);if(typeof v!=='string'||v.length>32||!/^\d+(?:\.\d+)?$/.test(v.trim())||!Number.isFinite(Number(v)))return {status:'INVALID_ANSWER',correct:false,wisdomPoints:0,authority:false,qualified:false};return gradeMinnesotaChallenge(c,v.trim());}
export function curriculumAudit(){const ids=lessonIds(),cs=ids.map(build);return {capacity:DESIGN_CAPACITY,generated:ids.length,uniqueIds:new Set(ids).size,uniquePrompts:new Set(cs.map(c=>c.prompt)).size,templates:new Set(cs.map(c=>c.template)).size,valid:cs.filter(c=>Number.isFinite(c.answer)&&c.answer>=0&&c.authority===false&&c.qualified===false).length,qualifiedCartridges:0,authority:false};}
export function createSession(){const results=new Map();return Object.freeze({
 submit(id,v){if(results.has(id))return {status:'ALREADY_ANSWERED',wisdomPoints:0,authority:false};const r=gradeLesson(id,v);if(r.status!=='INVALID_ANSWER')results.set(id,{input:v.trim(),correct:r.correct});return r;},
 result(id){const r=results.get(id);return r?gradeLesson(id,r.input):null;},
 progress(){return {attempted:results.size,correct:[...results.values()].filter(r=>r.correct).length,capacity:DESIGN_CAPACITY,authority:false};},
 payload(){return {schema:'GOPHER-005-V1',provenance:'SYNTHETIC_PRACTICE_ONLY',attempts:[...results].map(([id,r])=>({id,...r})),authority:false,qualified:false};}
});}
export async function replayCurriculum(r,subtle){try{if(!Array.isArray(r.payload.attempts)||r.payload.attempts.length>DESIGN_CAPACITY)return false;const s=createSession();for(const a of r.payload.attempts){const v=s.submit(a.id,a.input);if(['INVALID_ANSWER','ALREADY_ANSWERED'].includes(v.status))return false;}return JSON.stringify(r)===JSON.stringify(await makeReceipt(s,subtle));}catch{return false;}}
