// Global Pulse 003: bounded, read-only WIKI ATOM projection of existing ALMS metadata.
// No external transport, independent attestation, adjudication or new engine.
const allowed=a=>a?.sophia?.access_scope==='public'&&a.sophia.consent_status==='not_applicable';
const validHash=h=>typeof h==='string'&&/^[0-9a-f]{64}$/.test(h);
export function wikiAtoms(report){
  if(report?.authority!==false||report.adjudication!==false||!Array.isArray(report.artifacts))
    throw Error('ALMS non-authoritative report required');
  const records=report.artifacts.filter(allowed);
  const visible=new Set(records.map(r=>r.id));
  return records.map(r=>{
    const flags=(report.flags||[]).filter(f=>f.ids?.includes(r.id)&&f.disposition==='HOLD')
      .map(f=>f.kind).sort();
    return {
      id:r.id,
      K:{kind:'source-hash-pointer',sha256:r.sha256,bytes:r.bytes},
      P:{source:r.source,revision:r.revision,integrity:r.integrity},
      U:{status:flags.length?'HOLD':r.disposition==='PASS'?'REVIEW_REQUIRED':r.disposition||'UNKNOWN',
         hold_kinds:flags},
      C:{access_scope:'public',consent_status:'not_applicable',release_authorized:false},
      R:(report.relations||[]).filter(e=>e.from===r.id&&visible.has(e.to))
         .map(e=>({to:e.to,kind:e.kind})),
      jurisdiction:r.sophia.jurisdiction||'unspecified',
      population_scope:r.sophia.population_scope||'not_specified'
    };
  }).sort((a,b)=>a.id.localeCompare(b.id));
}
// This is a LOCAL REVIEW PROJECTION. Human consent alone does not certify provenance.
// Until independent source authentication exists, nothing is transmitted or published.
export function globalPulse(report,authorizations={}){
  const atoms=wikiAtoms(report);
  const localCandidates=[],held=[];
  for(const atom of atoms){
    const approval=Object.hasOwn(authorizations,atom.id)?authorizations[atom.id]:null;
    const consent=approval?.release_authorized===true &&
      approval?.revision===atom.P.revision &&
      approval?.sha256===atom.K.sha256;
    if(consent&&validHash(atom.K.sha256)&&atom.P.integrity==='MATCH_UNTRUSTED_REFERENCE')
      localCandidates.push({...atom,C:{...atom.C,release_authorized:true}});
    else held.push({id:atom.id,reason:consent?'INDEPENDENT_SOURCE_VERIFICATION_REQUIRED':'NO_MATCHING_EXPLICIT_AUTHORIZATION'});
  }
  return {version:'SOPHIA_GLOBAL_PULSE_003_LOCAL',authority:false,
    transmitted:false,published:false,independently_verified:false,
    local_candidates:localCandidates,held,
    inheritance_status:'EXTERNAL_ATTESTATION_AND_HUMAN_REVIEW_REQUIRED'};
}
