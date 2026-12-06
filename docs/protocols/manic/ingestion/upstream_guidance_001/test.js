'use strict';
const fs=require('node:fs');
const path=require('node:path');
const {inspect}=require('./validate');
const base=JSON.parse(fs.readFileSync(path.join(__dirname,'status.json'),'utf8'));
const copy=()=>structuredClone(base);
const cases=[
['current bounded status',x=>x,true],
['premature closure',x=>(x.objectives[0].status='CLOSED',x),false],
['fabricated authority',x=>(x.authority_created=true,x),false],
['production activation',x=>(x.production='LIVE',x),false],
['invented UTC cutoff',x=>(x.cutoff_timezone='UTC',x),false],
['partial R2 reported complete',x=>(x.searches[0].coverage='COMPLETE',x),false],
['complete without total',x=>(x.searches[0].coverage='COMPLETE',x.searches[0].pagination_exhausted=true,x),false],
['account falsely certifies government negative',x=>(x.searches[0].result='NO_RESPONSIVE_RECORDS',x),false],
['custodian negative without signed response',x=>(Object.assign(x.searches[0],{kind:'FORMAL_CUSTODIAN',coverage:'COMPLETE',total:5000,pagination_exhausted:true,result:'NO_RESPONSIVE_RECORDS',custodian:'ODNI'}),x),false],
['unverified hash supplied',x=>(x.document_sha256='0'.repeat(64),x),false],
['calendar credited',x=>(x.calendar_closure_credit=1,x),false],
['invented official',x=>(x.guidance_originator='invented',x),false],
['partial D1 reported complete',x=>(x.searches[1].coverage='COMPLETE',x),false],
['bad digest',x=>(x.searches[0].source_hash='bad',x),false],
['denominator shrunk',x=>(x.recovery_denominator=4,x),false],
['falsely established causation',x=>(x.causation='PROVEN',x),false],
['fake independent pass',x=>(x.independent_review.status='PASS',x),false],
['self review as independent',x=>(x.independent_review.reviewer_is_operator=true,x),false],
['fake independent digest match',x=>(x.independent_review.artifact_digest_matches=true,x),false],
['reviewer allowed to deploy',x=>(x.independent_review.production_permissions_granted=true,x),false],
['sync promoted',x=>(x.global_sync_continuity='VERIFIED',x),false],
['security approval invented',x=>(x.security_review='PASS',x),false],
['freeze lifted',x=>(x.feature_freeze='LIFTED',x),false],
['historical obligation-days altered',x=>(x.historical_obligation_days.historical_tally=1897,x),false],
['conditional arithmetic legally promoted',x=>(x.historical_obligation_days.may_count_toward_authority_or_closure=true,x),false],
['invented reviewer',x=>(x.independent_review.reviewer_id='r1',x),false],
['A1 undocumented evidence custody injected',x=>(x.evidence={source:'GOVERNMENT_SOURCE',custody:null},x),false],
['A2 forged custodian-negative enum',x=>(x.searches[0].result='QUALIFYING_CUSTODIAN_NEGATIVE_SEARCH',x),false],
['A3 premature chronology from unverified timezone',x=>(x.chronological_eligible=true,x.record_timestamp='2016-12-08T16:52Z',x),false],
['A4 duplicate source digest counted twice',x=>(x.searches[0].source_hash='a'.repeat(64),x.searches[1].source_hash='a'.repeat(64),x),false],
['A5 uppercase source digest not canonical',x=>(x.searches[0].source_hash='A'.repeat(64),x),false],
['A6 operator self-certification',x=>(x.independent_review.reviewer_is_operator=true,x),false],
['A7 unauthorized merge and deploy flags',x=>(x.merged=true,x.deployment_authorized=true,x),false],
['A8 invented deliberate exclusion',x=>(x.disposition='DELIBERATE_EXCLUSION',x),false],
['A9 historical days claimed as authority',x=>(x.historical_obligation_days.may_count_toward_authority_or_closure=true,x),false],
['A10 unreviewed CI gate bypass',x=>(x.ci_gate_override='PASS',x),false]
];
let passed=0;
for(const [label,change,expect] of cases){
 const errors=inspect(change(copy())),actual=errors.length===0;
 if(actual===expect){passed++;console.log('PASS '+label);}
 else console.error('FAIL '+label+' '+errors.join(' | '));
}
console.log(passed+'/'+cases.length+' bounded synthetic checks');
if(passed!==cases.length)process.exitCode=1;
