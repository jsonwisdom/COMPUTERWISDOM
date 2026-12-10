// Fictional investigations. County labels are learning scopes, never actual cases.
import {COUNTIES,gradeGraph} from './minnesota-graph.js';
import {merkle,verifyForestProof} from './minnesota-forest.js';
import {makeReceipt} from './minnesota-coop.js';
const counties=new Set(COUNTIES.map(c=>c.id)),SCHEMA='GOPHER-010-ARCADE-V1';
const CASES=[
 {id:'total-drift',title:'The Crooked Calculator',claim:'A fictional clerk reports a total of 140 units.',records:[{id:'A',kind:'ledger',value:60},{id:'B',kind:'ledger',value:70}],question:'Add the two ledger entries.',answer:130,choices:['The reported total agrees.','The same-scope total differs.','An individual committed fraud.'],classification:1,corrections:['Replace the total with 130; preserve the original claim.','Delete the original claim.','Declare guilt.'],correction:0,why:'130 differs from 140 by 10 units. The mismatch does not establish intent.'},
 {id:'missing-record',title:'The Missing Folder',claim:'A fictional clerk says three listed documents are online.',records:[{id:'A',kind:'listed',available:true},{id:'B',kind:'listed',available:true},{id:'C',kind:'listed',available:false}],question:'How many listed documents are available in this fictional portal?',answer:2,choices:['All three are available.','The absent document was destroyed.','One listed item is unavailable through this channel.'],classification:2,corrections:['Declare destruction.','Record two available; seek another authorized source for the third.','Remove the third listing.'],correction:1,why:'Unavailability in one channel does not prove destruction.'},
 {id:'scope-drift',title:'The Denominator Goblin',claim:'A fictional report says 30% of 100 eligible participants attended.',records:[{id:'A',kind:'eligible',value:100},{id:'B',kind:'attended',value:30},{id:'C',kind:'residents',value:200}],question:'What percentage of eligible participants attended?',answer:30,choices:['The same-scope rate agrees.','The rate must use all 200 residents.','The data prove corruption.'],classification:0,corrections:['Replace with 15%.','Invent an additional attendance record.','Retain the 30% claim and record the denominator.'],correction:2,why:'30 / 100 × 100 = 30%; switching denominators changes the claim.'},
 {id:'audit-mandate',title:'The Invisible Audit',claim:'A fictional rule requires two audits; the clerk says both are complete.',records:[{id:'A',kind:'completed-report',available:true},{id:'B',kind:'mandate-only',available:false}],question:'How many completed audit reports are supplied?',answer:1,choices:['Two audits are proven complete.','One report is present; the other completion is unverified.','The second audit definitely never occurred.'],classification:1,corrections:['Record one supplied report; request the other.','Treat mandate as a completed report.','Issue a verdict.'],correction:0,why:'A requirement is not proof of execution.'}
];
const find=id=>{const c=CASES.find(c=>c.id===id);if(!c)throw Error('Unknown fictional case');return c;};
export function arcadeCases(){return CASES.map(({id,title})=>({id,title}));}
export function caseFile(id){const c=find(id);return {id:c.id,title:c.title,claim:c.claim,records:c.records.map(r=>({...r})),provenance:'FICTIONAL_EDUCATION',authority:false};}
const roles=['Goblin Courts — investigator','Karen Audits — reviewer','Receipts — correction'];
export function createArcade(initial){
 const done=new Map(),active=new Map();
 function key(county,id){if(!counties.has(county))throw Error('Unknown county learning scope');find(id);return county+'/'+id;}
 function start(county,id){const k=key(county,id);if(done.has(k)||active.has(k))throw Error('Mission already started');active.set(k,{county,id,turns:[]});return k;}
 function question(k){const m=active.get(k);if(!m)throw Error('No active mission');const c=find(m.id),i=m.turns.length;return {role:roles[i],phase:i,kind:i===0?'number':'choice',prompt:i===0?c.question:i===1?'Classify the relationship between claim and records.':'Choose the correction or clarification to append.',choices:i===0?[]:[...(i===1?c.choices:c.corrections)]};}
 function submit(k,input){const m=active.get(k);if(!m)throw Error('No active mission');const c=find(m.id),i=m.turns.length;let correct;
  if(i===0){if(typeof input!=='string'||input.length>32)throw Error('Enter a whole number');const r=gradeGraph({answer:c.answer,explanation:c.why},input);if(r.status==='INVALID_ANSWER')throw Error('Enter a whole number');input=input.trim();correct=r.status==='PRACTICE_CORRECT';}
  else {if(!Number.isInteger(input)||input<0||input>2)throw Error('Invalid choice');correct=input===(i===1?c.classification:c.correction);}
  const event={phase:i,role:roles[i],input,correct};m.turns.push(event);
  if(i===2){done.set(k,m);active.delete(k);}
  // Original claim and records are never edited; correction event records learner choice and result.
  return {correct,complete:i===2,feedback:i===0?'Arithmetic: '+c.answer+'. '+c.why:i===1?c.why:'Suggested append: '+c.corrections[c.correction],authority:false};
 }
 function payload(){return {schema:SCHEMA,provenance:'FICTIONAL_EDUCATION',missions:[...done.values()].map(m=>({county:m.county,id:m.id,original:caseFile(m.id),turns:m.turns.map(t=>({...t})),recommendedCorrection:find(m.id).corrections[find(m.id).correction]})),authority:false,qualified:false,promotion:'BLOCKED'};}
 if(initial!==undefined){if(!initial||!Array.isArray(initial.missions)||initial.missions.length>348)throw Error('Invalid mission history');for(const m of initial.missions){if(!Array.isArray(m.turns)||m.turns.length!==3)throw Error('Incomplete mission');const k=start(m.county,m.id);for(const t of m.turns)submit(k,t.input);}if(JSON.stringify(initial)!==JSON.stringify(payload()))throw Error('Replay mismatch');}
 return Object.freeze({start,question,submit,payload,has:(county,id)=>done.has(key(county,id)),count:()=>done.size});
}
export async function buildArcadeForest(model,subtle){
 const history=createArcade(model.payload()).payload(),groups=new Map();
 for(const m of history.missions){if(!groups.has(m.county))groups.set(m.county,[]);groups.get(m.county).push(m);}
 const trees=await Promise.all([...groups.entries()].sort(([a],[b])=>a.localeCompare(b)).map(async ([county,records])=>{records.sort((a,b)=>a.id.localeCompare(b.id));return {id:'fictional-county/'+county,records,tree:await merkle(records,subtle)};}));
 const roots=trees.map(t=>({id:t.id,count:t.records.length,root:t.tree.root})),forest=roots.length?await merkle(roots,subtle):null;
 const p={schema:'GOPHER-010-ARCADE-FOREST-V1',history,trees:roots,forestRoot:forest?.root??null,authority:false,qualified:false,promotion:'BLOCKED'};
 return {payload:()=>JSON.parse(JSON.stringify(p)),proof(treeId,index){const k=trees.findIndex(t=>t.id===treeId);if(k<0)throw Error('Unknown tree');const t=trees[k],leafProof=t.tree.proof(index);return {record:JSON.parse(JSON.stringify(t.records[index])),tree:{...roots[k]},leafProof,treeProof:forest.proof(k),forestRoot:forest.root};}};
}
export async function replayArcade(receipt,subtle){try{const f=await buildArcadeForest(createArcade(receipt.payload.history),subtle);return JSON.stringify(receipt)===JSON.stringify(await makeReceipt(f,subtle));}catch{return false;}}
export {verifyForestProof};
