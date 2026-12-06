'use strict';
// Bounded read-only evidence-state validator; no network or writes.
const fs = require('node:fs');
const HEX64 = /^[a-f0-9]{64}$/;
const IDS = ['G01','G02','G03','G04','G05'];
function inspect(r) {
  const errors = [];
  const ok=(cond,msg)=>{if(!cond)errors.push(msg)};
  if(!r || typeof r !== 'object') return ['Expected JSON object'];
  ok(r.audit==='UPSTREAM_GUIDANCE_001','Wrong audit');
  ok(r.cutoff_local==='2016-12-08T16:53' && r.cutoff_timezone==='UNVERIFIED','Cutoff or unverified timezone altered');
  ok(r.production==='HOLD' && r.authority_created===false && r.production_promotion==='BLOCKED','Production or human authority boundary breached');
  ok(r.calendar_closure_credit===0 && r.completed===0 && r.recovery_denominator===5,'False closure or wrong recovery denominator');
  ok(r.causation==='UNESTABLISHED' && r.upstream_authority==='UNRESOLVED','Unproven causation or authority advanced');
  ok(r.document_sha256===null && r.evidence_bytes_hashed===0,'Unverified evidence hashes claimed');
  ok(r.guidance_originator===null && r.upstream_guidance_document===null,'Upstream document or official invented');
  ok(Array.isArray(r.objectives) && r.objectives.length===5 && IDS.every((id,i)=>r.objectives[i]?.id===id && r.objectives[i]?.status==='OPEN'),'G01-G05 changed without evidence');
  ok(Array.isArray(r.searches) && r.searches.length>=2,'Search scope missing');
  for(const [i,s] of (Array.isArray(r.searches)?r.searches:[]).entries()){
    const p='searches['+i+']';
    ok(typeof s.scope==='string' && !!s.scope.trim() && typeof s.system==='string' && !!s.system.trim(),p+': source and scope required');
    ok(['ACCOUNT_REPOSITORY','PUBLIC_SEARCH','FORMAL_CUSTODIAN'].includes(s.kind),p+': unknown custodian type');
    ok(['PARTIAL','COMPLETE'].includes(s.coverage),p+': missing coverage');
    ok(Number.isSafeInteger(s.examined)&&s.examined>=0,p+': invalid examined count');
    ok(s.total===null || Number.isSafeInteger(s.total)&&s.total>=s.examined,p+': invalid total');
    if(s.coverage==='COMPLETE') ok(s.total!==null && s.total===s.examined && s.pagination_exhausted===true,p+': unproven complete search');
    if(s.result==='NO_RESPONSIVE_RECORDS'){
      ok(s.kind==='FORMAL_CUSTODIAN' && s.coverage==='COMPLETE',p+': account query is not custodian negative search');
      ok(typeof s.custodian==='string' && !!s.custodian.trim(),p+': named custodian missing');
      ok(typeof s.official_response_url==='string' && /^https:\/\//.test(s.official_response_url),p+': official response missing');
      ok(/^\d{4}-\d{2}-\d{2}$/.test(s.response_date||''),p+': response date missing');
      ok(s.response_disposition==='NO_RESPONSIVE_RECORDS',p+': no official disposition');
    }
    if(s.source_hash!=null)ok(typeof s.source_hash==='string' && HEX64.test(s.source_hash),p+': invalid byte digest');
  }
  ok(r.official_custodian_negative_search_count===0,'Unverified official negative-search credit');
  const v=r.independent_review||{};
  ok(v.checkpoint==='CP161 / BUILD 024.7' && v.status==='PENDING','CP161 independent review incorrectly marked done');
  ok(v.reviewer_id===null && v.reviewer_is_operator===null,'Reviewer identity or independence invented');
  ok(v.read_only_access===false && v.source_bytes_reproduced===false && v.artifact_digest_matches===null,'Independent reproduction claimed without evidence');
  ok(v.discrepancy_log===null && v.production_permissions_granted===false,'Unverified discrepancies or reviewer production permissions');
  ok(r.security_review==='PENDING' && r.feature_freeze==='RETAINED' && r.global_sync_continuity==='UNKNOWN','Security/freezing/sync state altered');
  const h=r.historical_obligation_days||{};
  ok(h.as_of==='2026-12-05' && h.selected_groups===7 && h.historical_tally===1890,'Historical obligation-day state altered');
  ok(h.conditional_2026_12_06_tally===1897 && h.current_legal_status_independently_verified===false && h.may_count_toward_authority_or_closure===false,'Conditional arithmetic promoted into legal finding');
  // Schema boundaries: unknown fields cannot smuggle a second authority or chronology lane.
  const exactKeys=(obj,allowed,where)=>{
    if(!obj || typeof obj!=='object' || Array.isArray(obj)){errors.push(where+': expected object');return;}
    for(const key of Object.keys(obj)) if(!allowed.includes(key))errors.push(where+': unexpected field '+key);
  };
  exactKeys(r,['audit','cutoff_local','cutoff_timezone','objectives','completed','recovery_denominator','calendar_closure_credit','causation','upstream_authority','guidance_originator','upstream_guidance_document','document_sha256','evidence_bytes_hashed','official_custodian_negative_search_count','searches','independent_review','global_sync_continuity','security_review','feature_freeze','production_promotion','historical_obligation_days','production','authority_created','notes'],'root');
  if(Array.isArray(r.objectives)) r.objectives.forEach((o,i)=>exactKeys(o,['id','objective','status'],'objectives['+i+']'));
  const knownResults=['NO_QUALIFYING_RECORD_IDENTIFIED_IN_SCANNED_KEYS','NO_QUALIFYING_RECORD_IDENTIFIED_IN_INSPECTED_TABLES','NO_RESPONSIVE_RECORDS','RESPONSIVE_RECORDS_FOUND','INDETERMINATE'];
  const seenSearches=new Set(),seenHashes=new Set();
  if(Array.isArray(r.searches)) r.searches.forEach((s,i)=>{
    const where='searches['+i+']';
    exactKeys(s,['kind','system','scope','coverage','examined','total','pagination_exhausted','result','source_hash','custodian','official_response_url','response_date','response_disposition'],where);
    ok(knownResults.includes(s.result),where+': unknown result disposition');
    const key=JSON.stringify([s.kind,s.system,s.scope]);
    ok(!seenSearches.has(key),where+': duplicate search claim');
    seenSearches.add(key);
    if(s.source_hash!==null && typeof s.source_hash==='string' && HEX64.test(s.source_hash)){
      ok(!seenHashes.has(s.source_hash),where+': duplicate digest');
      seenHashes.add(s.source_hash);
    }
  });
  exactKeys(r.independent_review,['checkpoint','status','reviewer_id','reviewer_is_operator','read_only_access','source_bytes_reproduced','artifact_digest_matches','discrepancy_log','production_permissions_granted'],'independent_review');
  exactKeys(r.historical_obligation_days,['as_of','selected_groups','historical_tally','conditional_2026_12_06_tally','current_legal_status_independently_verified','may_count_toward_authority_or_closure'],'historical_obligation_days');
  return errors;
}
function validateFile(filename){
  const r=JSON.parse(fs.readFileSync(filename,'utf8'));
  const errors=inspect(r);
  if(errors.length){console.error('CI HOLD: '+errors.join('; '));return false;}
  console.log('CI PASS: bounded local evidence state; 0/5 recovery; no authority');
  return true;
}
if(require.main===module)process.exitCode=process.argv[2] && validateFile(process.argv[2])?0:1;
module.exports={inspect,validateFile};
