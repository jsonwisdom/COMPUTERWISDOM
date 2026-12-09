import fs from 'node:fs';
import path from 'node:path';
import {performance} from 'node:perf_hooks';
import assert from 'node:assert/strict';
import {ingest,researchPaths,parent,dashboard} from './sophia.mjs';
import {analyze,searchReport,sha256,checkpoint,verifiedHistory} from './librarian.mjs';
export const cases=[
 ['purpose.md',['docs/PURPOSE.md']],
 ['fetch_spec',['docs/alms_fetch_spec_v1.md']],
 ['9_route',['alms/ALMS_REPLAY_MEMORY_9_ROUTE_V0_1.md']],
 ['baseline_receipt',['receipts/alms/ALMS_BASELINE_RECEIPT_V0_1.json']],
 ['receipt_index',['docs/alms_receipt_index_v1.md']],
 ['joy_alms_plugin',['docs/base_mcp/plugins/joy_alms_plugin_v0_1.md']],
 ['reference_mapping',['docs/protocols/manic/ALMS_REFERENCE_MAPPING_V1.md']],
 ['librarian.test',['alms/librarian/tests/librarian.test.mjs']],
 ['nonexistent-evidence-004',[]]
];
export function evaluate(root,out){
 const manifest=researchPaths.map(p=>({path:p,source_revision:parent,access_scope:'public',consent_status:'not_applicable',sha256:sha256(fs.readFileSync(path.join(root,p)))}));
 const rows=ingest(root,manifest,{research:true});
 const report=analyze(rows);
 const prior=verifiedHistory(out);
 assert(prior.length===1,'Expected original five-document checkpoint');
 const old=JSON.parse(fs.readFileSync(path.join(out,'pulse-0001.json')));
 const reused=report.artifacts.filter(a=>old.artifacts.some(b=>a.id===b.id&&a.sha256===b.sha256)).length;
 assert.equal(reused,5);
 const results=cases.map(([q,expected])=>({q,expected,actual:searchReport(report,q).map(x=>x.id)}));
 let tp=0,fp=0,fn=0;
 for(const x of results){tp+=x.actual.filter(a=>x.expected.includes(a)).length;fp+=x.actual.filter(a=>!x.expected.includes(a)).length;fn+=x.expected.filter(a=>!x.actual.includes(a)).length;}
 assert.equal(fp+fn,0);
 const rounds=100;
 // Matched metadata lookup, with and without repeated source ingestion and hashing.
 const timings={cold:[],reuse:[]};
 for(let i=0;i<rounds;i++){
  for(const mode of i%2?['reuse','cold']:['cold','reuse']){
   const t=performance.now();
   for(const [q,expected] of cases){
    const current=mode==='cold'?analyze(ingest(root,manifest,{research:true})):report;
    assert.deepEqual(searchReport(current,q).map(a=>a.id),expected);
   }
   timings[mode].push(performance.now()-t);
  }
 }
 const median=a=>a.sort((a,b)=>a-b)[Math.floor(a.length/2)];
 const cold=median(timings.cold),warm=median(timings.reuse);
 const cp=checkpoint(out,report);
 assert.equal(verifiedHistory(out).length,2);
 const receipt={authority:false,parent,previous:prior[0].hash,checkpoint:cp.hash,report:report.report_sha256,documents:rows.length,reused,added:rows.length-reused,results,tp,fp,fn,precision:tp/(tp+fp),recall:tp/(tp+fn),rounds,queries_per_round:cases.length,cold_median_ms:cold,reuse_median_ms:warm,computational_saving_ms:cold-warm,human_time_saved:null,human_benefit:null,independent_labels:false,global_publication:false};
 fs.writeFileSync(path.join(out,'applied-wisdom-004.json'),JSON.stringify(receipt,null,2));
 fs.writeFileSync(path.join(out,'joyspace-004.html'),dashboard(report));
 console.log(JSON.stringify(receipt));
 return receipt;
}
if(process.argv[2]==='--evaluate')evaluate(process.argv[3],process.argv[4]);
