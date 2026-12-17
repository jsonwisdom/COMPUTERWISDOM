import {hashBytes,makeReceipt} from './minnesota-coop.js';
import {createObservatory,replayObservatory} from './minnesota-observatory.js';
import {COUNTIES} from './minnesota-graph.js';
import {RESEARCH} from './minnesota-forest-research.js';
const HEX=/^[a-f0-9]{64}$/,encoder=new TextEncoder();
function canonical(x){if(x===null||typeof x==='boolean'||typeof x==='string'||(typeof x==='number'&&Number.isFinite(x)))return JSON.stringify(x);if(Array.isArray(x))return '['+x.map(canonical).join(',')+']';if(x&&Object.getPrototypeOf(x)===Object.prototype)return '{'+Object.keys(x).sort().map(k=>JSON.stringify(k)+':'+canonical(x[k])).join(',')+'}';throw Error('Unsupported JSON');}
function bytes(h){if(typeof h!=='string'||!HEX.test(h))throw Error('Invalid hash');return Uint8Array.from(h.match(/../g),x=>parseInt(x,16));}
const leaf=(record,s)=>hashBytes(new Uint8Array([0,...encoder.encode(canonical(record))]),s);
const node=(a,b,s)=>hashBytes(new Uint8Array([1,...bytes(a),...bytes(b)]),s);
export async function merkle(records,s){
 if(!Array.isArray(records)||!records.length||records.length>10000)throw Error('Invalid leaf count');
 const layers=[await Promise.all(records.map(r=>leaf(r,s)))];
 while(layers.at(-1).length>1){const a=layers.at(-1),next=[];for(let i=0;i<a.length;i+=2)next.push(node(a[i],a[i+1]??a[i],s));layers.push(await Promise.all(next));}
 return {root:layers.at(-1)[0],leaves:layers[0].slice(),proof(index){if(!Number.isInteger(index)||index<0||index>=records.length)throw Error('Invalid index');const siblings=[];let i=index;for(const a of layers.slice(0,-1)){siblings.push(a[i^1]??a[i]);i=Math.floor(i/2);}return {index,count:records.length,siblings};}};
}
export async function verifyProof(record,p,root,s){try{if(!HEX.test(root)||!Number.isInteger(p.count)||p.count<1||p.count>10000||!Number.isInteger(p.index)||p.index<0||p.index>=p.count||!Array.isArray(p.siblings))return false;let h=await leaf(record,s),i=p.index,n=p.count,k=0;while(n>1){const b=p.siblings[k++];if(typeof b!=='string'||!HEX.test(b)||(i%2===0&&i+1===n&&b!==h))return false;h=i%2?await node(b,h,s):await node(h,b,s);i=Math.floor(i/2);n=Math.ceil(n/2);}return k===p.siblings.length&&h===root;}catch{return false;}}
const CASES=[
 {id:'missing-leaf',title:'The Missing Leaf',prompt:'A fictional goblin clerk cannot find a document online. What follows?',choices:['It was destroyed.','Check authorized access channels and provenance.','The clerk is guilty.'],answer:1,why:'Absence from one access channel is not proof of destruction.'},
 {id:'golden-hash',title:'The Golden Hash',prompt:'A fictional goblin waves a matching SHA-256 hash. What does it establish?',choices:['Matching committed bytes under the stated algorithm.','Every claim is true.','The court approved it.'],answer:0,why:'Integrity is not truth, provenance or legal authority.'},
 {id:'budget-bungle',title:'Budget Bungle',prompt:'A fictional county reports 100 revenue units and 105 spending units. What can the difference establish?',choices:['A conviction.','Exactly five stolen units.','A five-unit arithmetic gap requiring context.'],answer:2,why:'Balances, fund transfers and accounting scope need review.'},
 {id:'audit-owl',title:'Audit Owl',prompt:'A fictional rule requires an audit. What evidence shows the audit actually happened?',choices:['The rule itself.','A completed audit report with scope and date.','A cartoon badge.'],answer:1,why:'A mandate is not evidence of its execution.'}
];
export function civicCases(){return CASES.map(({answer,why,...c})=>({...c,choices:[...c.choices]}));}
export function gradeCivic(id,choice){const c=CASES.find(x=>x.id===id);if(!c||!Number.isInteger(choice)||choice<0||choice>=c.choices.length)throw Error('Invalid civic response');return {id,choice,correct:choice===c.answer,why:c.why,provenance:'FICTIONAL_EDUCATION',authority:false};}
export async function buildForest(receipt,attempts=[],s){
 if(!await replayObservatory(receipt,s))throw Error('Invalid 008 receipt');
 if(!Array.isArray(attempts)||attempts.length>CASES.length)throw Error('Invalid civic attempts');
 const seen=new Set(),civic=attempts.map(a=>{if(seen.has(a.id))throw Error('Duplicate civic attempt');seen.add(a.id);return gradeCivic(a.id,a.choice);});
 const research=await merkle(RESEARCH.records,s);if(research.root!==RESEARCH.summary_merkle_root||JSON.stringify(research.leaves)!==JSON.stringify(RESEARCH.leaf_sha256))throw Error('Historical summary mismatch');
 const obs=createObservatory(receipt.payload),p=obs.payload(),by=new Map(),held=new Map(p.holdouts.map(h=>[h.id,h]));
 for(const t of p.bridge.trials){const county=t.id.split('/')[0];if(!by.has(county))by.set(county,[]);by.get(county).push({kind:'paired-assessment',trial:t,holdout:held.get(t.id)??null});}
 const groups=[{id:'research-summary',records:RESEARCH.records}];
 if(civic.length)groups.push({id:'fictional-civic',records:civic});
 for(const c of COUNTIES)if(by.has(c.id))groups.push({id:'county/'+c.id,records:by.get(c.id).sort((a,b)=>a.trial.id<b.trial.id?-1:1)});
 groups.sort((a,b)=>a.id<b.id?-1:1);
 const trees=await Promise.all(groups.map(async g=>({id:g.id,records:g.records,tree:await merkle(g.records,s)})));
 const roots=trees.map(t=>({id:t.id,count:t.records.length,root:t.tree.root})),forest=await merkle(roots,s);
 const payload={schema:'GOPHER-009-FOREST-V1',provenance:'LOCAL_LEARNING_AND_RECOVERED_SUMMARIES',observatory:receipt,civic,trees:roots,forestRoot:forest.root,authority:false,qualified:false,promotion:'BLOCKED'};
 return {payload:()=>JSON.parse(JSON.stringify(payload)),proof(treeId,index){const k=trees.findIndex(t=>t.id===treeId);if(k<0)throw Error('Unknown tree');const t=trees[k];return {record:JSON.parse(JSON.stringify(t.records[index])),tree:roots[k],leafProof:t.tree.proof(index),treeProof:forest.proof(k),forestRoot:forest.root};}};
}
export async function verifyForestProof(p,expectedRoot,s){try{return p.forestRoot===expectedRoot&&p.tree.count===p.leafProof.count&&await verifyProof(p.record,p.leafProof,p.tree.root,s)&&await verifyProof(p.tree,p.treeProof,expectedRoot,s);}catch{return false;}}
export async function replayForest(receipt,s){try{const p=receipt.payload,f=await buildForest(p.observatory,p.civic,s);return JSON.stringify(receipt)===JSON.stringify(await makeReceipt(f,s));}catch{return false;}}
