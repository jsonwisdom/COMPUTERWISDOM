import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {sha256,canonical,analyze,checkpoint,run,searchReport,searchLocal} from '../librarian.mjs';

const a=(id,rest={})=>({id,source:'synthetic/review.json',revision:'r1',content:'sample '+id,claim_id:'X',scope:'state-A',valid_from:'2026-01-01',valid_to:'2026-12-31',disposition:'PASS',...rest});
test('SHA256 known answer independent standard',()=>assert.equal(sha256('abc'),'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad'));
test('same revision different bytes gets HOLD with source pointers',()=>{
  const r=analyze([a('A'),a('B')]);
  assert.equal(r.flags.filter(x=>x.kind==='SAME_REVISION_DIFFERENT_BYTES').length,1);
  assert.equal(r.flags[0].disposition,'HOLD');
});
test('overlapping PASS vs HOLD flagged, no automatic verdict',()=>{
  const r=analyze([a('A'),a('B',{disposition:'HOLD'})]);
  assert(r.flags.some(x=>x.kind==='DISPOSITION_CONFLICT'));
  assert.equal(r.adjudication,false);
});
test('non-overlapping revisions are not temporal contradictions',()=>{
  const r=analyze([a('A',{revision:'r1',valid_to:'2026-02-01'}),a('B',{revision:'r2',valid_from:'2026-02-02',disposition:'FAIL'})]);
  assert(!r.flags.some(x=>x.kind==='DISPOSITION_CONFLICT'));
  assert(r.updates.some(x=>x.kind==='NONOVERLAPPING_VALIDITY_NOT_CONTRADICTION'));
});
test('different democratic jurisdictions or denominators not falsely collapsed',()=>{
  const r=analyze([a('A',{scope:'state-A',value:10,unit:'%',denominator:100,revision:'r1'}),a('B',{scope:'state-B',value:20,unit:'%',denominator:100,revision:'r2'}),a('C',{scope:'state-A',value:20,unit:'%',denominator:200,revision:'r3'})]);
  assert(!r.flags.some(x=>x.kind==='VALUE_CONFLICT'));
  assert(r.updates.some(x=>x.kind==='NONCOMPARABLE_MEASURE_NOT_CONTRADICTION'));
});
test('overlapping equal-unit equal-denominator values flagged',()=>{
  const r=analyze([a('A',{value:10,unit:'people',denominator:100,revision:'r1'}),a('B',{value:20,unit:'people',denominator:100,revision:'r2'})]);
  assert(r.flags.some(x=>x.kind==='VALUE_CONFLICT'));
});
test('source claim mismatch and golden vector mismatch hold separately',()=>{
  const r=analyze([a('A',{claimed_sha256:'0'.repeat(64)})],{A:'f'.repeat(64)});
  assert.deepEqual(r.flags.map(x=>x.kind).sort(),['GOLDEN_VECTOR_MISMATCH','SOURCE_HASH_MISMATCH']);
});
test('deterministic across input permutations and explicit links',()=>{
  const x=[a('A',{links:['B']}),a('B',{source:'synthetic/other.json'})];
  assert.equal(analyze(x).report_sha256,analyze(x.reverse()).report_sha256);
  assert.equal(analyze(x).relations[0].to,'B');
});
test('checkpoint survives repeated invocation and rejects history tampering',()=>{
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'alms-librarian-'));
  try {
    const report=analyze([a('A')]);
    const first=checkpoint(dir,report),second=checkpoint(dir,report);
    assert.equal(first.sequence,1);assert.equal(second.sequence,2);
    const state=JSON.parse(fs.readFileSync(second.checkpoint,'utf8'));
    state[0].previous='f'.repeat(64);
    fs.writeFileSync(second.checkpoint,JSON.stringify(state));
    assert.throws(()=>checkpoint(dir,report),/continuity/);
  } finally {fs.rmSync(dir,{recursive:true,force:true});}
});
test('CLI-compatible fixture emits actual local report',()=>{
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'alms-pulse-'));
  try {
    const input=path.join(dir,'fixtures.json');fs.writeFileSync(input,JSON.stringify([a('A')]));
    const result=run(input,path.join(dir,'out'));
    assert(fs.existsSync(result.reportfile));assert(fs.existsSync(result.checkpoint));
    assert.equal(JSON.parse(fs.readFileSync(result.reportfile)).stats.documents,1);
  } finally {fs.rmSync(dir,{recursive:true,force:true});}
});

test('query retrieves exact provenance pointer without implying authority',()=>{
  const r=analyze([a('A',{source:'synthetic/court-one',title:'January ledger'}),a('B',{source:'synthetic/court-two',title:'February ledger'})]);
  const matches=searchReport(r,'January');
  assert.equal(matches.length,1);
  assert.equal(matches[0].source,'synthetic/court-one');
  assert.equal(matches[0].integrity,'UNANCHORED');
});
test('query rejects tampered previous report and accepts intact persisted index',()=>{
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'alms-search-'));
  try{
    const report=analyze([a('A',{title:'Constitutional record'})]);
    const cp=checkpoint(dir,report);
    assert.equal(searchLocal(dir,'Constitutional').length,1);
    fs.writeFileSync(cp.reportfile,fs.readFileSync(cp.reportfile,'utf8').replace('Constitutional','Manipulated'));
    assert.throws(()=>searchLocal(dir,'Constitutional'),/content mismatch/);
  }finally{fs.rmSync(dir,{recursive:true,force:true});}
});

import {informationExperiment} from '../information.mjs';
test('014 exact information, redundancy, replay and fair allocation',()=>{
 const a=informationExperiment(.8,true),b=informationExperiment(.8,false),rev=informationExperiment(.8,false,[6,5,4,3,2,1,0]);
 const near=(x,y)=>assert.ok(Math.abs(x-y)<1e-12);
 near(a.mutualInformation,1+.8*Math.log2(.8)+.2*Math.log2(.2));
 near(a.mass,1);near(b.mass,1);near(b.mutualInformation,rev.mutualInformation);
 for(const z of [a,b,rev]){near(z.marginal.reduce((s,v)=>s+v.bits,0),z.mutualInformation);near(z.fair.reduce((s,v)=>s+v.bits,0),z.mutualInformation);for(const v of z.fair)near(v.bits,z.mutualInformation/7)}
 assert.deepEqual(b,informationExperiment(.8,false));assert.ok(b.mutualInformation>a.mutualInformation);
 near(informationExperiment(.5).mutualInformation,0);near(informationExperiment(1).mutualInformation,1);
 assert.throws(()=>informationExperiment(NaN));assert.throws(()=>informationExperiment(.8,false,[0,0,1,2,3,4,5]));
});

test('015 common-mode, contradictory observers and expected scoring',()=>{
 const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-12);
 const base=informationExperiment(.8),common=informationExperiment(.8,false,[0,1,2,3,4,5,6],{common:.5});
 near(base.mutualInformation,.8601476400970105);near(common.mutualInformation,0);near(common.brier,.25);near(common.logLoss,1);
 const options={common:.15,reliability:[.8,.7,.9,.6,.8,.8,.2],costs:[1,2,3,4,5,6,7]};
 const z=informationExperiment(.8,false,[0,1,2,3,4,5,6],options);
 near(z.mass,1);near(z.logLoss,z.conditionalEntropy);near(z.fair.reduce((s,v)=>s+v.bits,0),z.mutualInformation);near(z.acquisitionCost,28);
 assert.deepEqual(z,informationExperiment(.8,false,[0,1,2,3,4,5,6],options));
 assert.ok(z.brier<=.25);assert.throws(()=>informationExperiment(.8,false,[0,1,2,3,4,5,6],{common:.6}));
});

import {evaluateObserver} from '../observer-evaluation.mjs';
test('016 held-out replay and recovered oscillator convergence',()=>{
 const a=evaluateObserver(),b=evaluateObserver();assert.deepEqual(a,b);assert.notEqual(a.trainHash,a.holdoutHash);
 const {receipt,...payload}=a;assert.equal(receipt,sha256(canonical(payload)));
 for(const v of Object.values(a.scores)){assert.ok(Number.isFinite(v.logLoss));assert.ok(v.brier>=0&&v.brier<=1);assert.equal(v.calibration.reduce((s,b)=>s+b.n,0),1024)}
 for(const p of a.physics)assert.ok(p.steps[2].error<p.steps[0].error);
});

import {maxwellExperiment} from '../maxwell-experiment.mjs';
test('017 regime shift and bounded particle replay',()=>{
 const a=evaluateObserver(),b=evaluateObserver(true);assert.equal(a.trainHash,b.trainHash);assert.notEqual(a.holdoutHash,b.holdoutHash);assert.deepEqual(b,evaluateObserver(true));
 const m=maxwellExperiment();assert.deepEqual(m,maxwellExperiment());assert.equal(m.particles.length,128);assert.ok(m.maxDrift<.001);assert.equal(m.thermodynamicClosure,false);assert.equal(m.netWork,null);
 const {receipt,...payload}=m;assert.equal(receipt,sha256(canonical(payload)));
 assert.equal(maxwellExperiment(42,1).correct,128);assert.throws(()=>maxwellExperiment(-1));
 console.log('017 measured synthetic scores',JSON.stringify({stationary:a.scores,shifted:b.scores,physics:a.physics,maxwell:{correct:m.correct,numericalResidual:m.numericalResidual,receipt:m.receipt}}));
});
