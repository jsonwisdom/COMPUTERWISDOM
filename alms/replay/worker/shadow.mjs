// ALMS058: isolated read-only receipt replay. Never call put/run/batch/fetch.
export const TRUSTED_SHA = '5373fd2f6dac7bdc67cbd3e72478b6388bf86dee5f32db4c34ffebb38649f150';
export const OBJECT_KEY = `alms049/${TRUSTED_SHA}.json`;
export const VERSION = 'alms056-r1.1';
export const SCOPE = 'mn-county-audit/2025/receipt-record-replay';
const MAX = 65536, SIZE = 7669;
const enc = new TextEncoder();
export async function sha(bytes) { return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),b=>b.toString(16).padStart(2,'0')).join(''); }
// Compatible with Python's canonical JSON for this pinned receipt (ASCII keys,
// safe integers, no floats). Reject unsupported types rather than generalize.
export function canonical(v) {
  if(v===null || typeof v==='boolean' || typeof v==='string') return JSON.stringify(v);
  if(typeof v==='number' && Number.isSafeInteger(v)) return JSON.stringify(v);
  if(Array.isArray(v)) return '['+v.map(canonical).join(',')+']';
  if(typeof v==='object' && v!==null) return '{'+Object.keys(v).sort().map(k=>{if(!/^[\x20-\x7e]+$/.test(k)) throw Error('KEY_ENCODING'); return JSON.stringify(k)+':'+canonical(v[k]);}).join(',')+'}';
  throw Error('UNSUPPORTED_CANONICAL_TYPE');
}
function replay(j){
  const docs=j.authenticated_documents, findings=j.accountability_records;
  if(j.mission!=='ALMS049'||j.authority!==false||!Array.isArray(docs)||docs.length!==7||!Array.isArray(findings)||findings.length!==7) throw Error('RECEIPT_STRUCTURE');
  const byHash=new Map();
  for(const d of docs){if(typeof d.local_sha256!=='string'||!/^[0-9a-f]{64}$/.test(d.local_sha256)||d.official_sha256!==d.local_sha256||d.byte_match!=='MATCH'||byHash.has(d.local_sha256)||!Array.isArray(d.source_candidates))throw Error('DOCUMENT_LINK');byHash.set(d.local_sha256,d);}
  const keys=new Set();
  for(const f of findings){const d=byHash.get(f.document_sha256), k=canonical([f.document_sha256,f.finding,f.page]); if(!d||f.county!==d.county||f.year!==d.year||!d.source_candidates.includes(f.source)||keys.has(k)||f.independent_implementation!=='UNKNOWN')throw Error('FINDING_LINK');keys.add(k);}
  return enc.encode(canonical({document_records:docs,findings,authority:false,receipt_integrity:'PASS',original_pdf_revalidation:'NOT_EXECUTED',independent_factual_validation:'UNKNOWN'}));
}
// The master manifest table is diagnostic only, not an ALMS index or trust root.
export async function shadowReplay(env){
  const started=performance.now(); let stage='BINDINGS'; let index_status='NOT_CHECKED';
  try {
    if(!env.CW_RECEIPTS||!env.MASTER_DB)throw Error('BINDING_MISSING');
    stage='R2_GET';const obj=await env.CW_RECEIPTS.get(OBJECT_KEY);if(!obj)throw Error('MISSING');
    if(obj.size!==SIZE||obj.size>MAX)throw Error('SIZE');
    stage='R2_HASH';const raw=await obj.arrayBuffer();if(raw.byteLength!==SIZE||await sha(raw)!==TRUSTED_SHA)throw Error('DIGEST');
    stage='REPLAY';const result= replay(JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(raw)));
    const result_sha256=await sha(result);
    if(result_sha256!==REFERENCE_RESULT_SHA)throw Error('REFERENCE_PARITY');
    stage='D1_DIAGNOSTIC';const rows=await env.MASTER_DB.prepare('SELECT receipt_id,sha256,object_key FROM cw_master_receipts WHERE sha256=? OR object_key=? LIMIT 3').bind(TRUSTED_SHA,OBJECT_KEY).all();
    if(rows.success!==true||!Array.isArray(rows.results))throw Error('INDEX_QUERY');
    index_status=rows.results.length===0?'NOT_INDEXED_IN_MASTER_TABLE':rows.results.length===1&&rows.results[0].sha256===TRUSTED_SHA&&rows.results[0].object_key===OBJECT_KEY?'MATCH_REQUIRES_NAMESPACE_REVIEW':'HOLD_INDEX_CONFLICT';
    if(index_status==='HOLD_INDEX_CONFLICT')throw Error('INDEX_CONFLICT');
    // Summary only; no evidence or private finding text returned.
    return {status:'PASS_RECEIPT_REPLAY_ONLY',index_status,receipt_sha256:TRUSTED_SHA,result_sha256,document_records:7,linked_findings:7,independent_factual_validation:'UNKNOWN',original_pdf_revalidation:'NOT_EXECUTED',authority:false,production:'HOLD',wall_ms:performance.now()-started};
  } catch { return {status:'HOLD',stage,index_status,authority:false,production:'HOLD'}; }
}
const REFERENCE_RESULT_SHA = '0f8b2f52bc591f29b8b442ab04ea3e0d1808eb2a198ec8375af8cc6fce971b98';
