// ALMS Purposeful Librarian 001. Local-only, deterministic, authority=false.
// No network, external publication, authentication, or adjudication.
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const sha256 = x => createHash('sha256').update(x).digest('hex');
export const canonical = x => JSON.stringify(sort(x));
function sort(v) {
  if (Array.isArray(v)) return v.map(sort);
  if (v && typeof v === 'object') return Object.fromEntries(Object.keys(v).sort().map(k => [k,sort(v[k])]));
  return v;
}
const dispositions = new Set(['PASS','FAIL','HOLD','UNKNOWN']);
const roles = ['Recover','Classify','Relate','Contradict','Construct','Verify','Inherit'];
const safe = v => typeof v === 'string' && v.length > 0 && v.length <= 4096;
function intervalOverlap(a,b) {
  const fromA = a.valid_from || '0000-01-01', toA = a.valid_to || '9999-12-31';
  const fromB = b.valid_from || '0000-01-01', toB = b.valid_to || '9999-12-31';
  return fromA <= toB && fromB <= toA;
}
function normalize(r) {
  if (!r || !safe(r.id) || !safe(r.source) || !safe(r.revision) || typeof r.content !== 'string')
    throw Error('Artifact requires id, source, revision, content');
  if (r.disposition && !dispositions.has(r.disposition)) throw Error('Invalid disposition');
  if ((r.valid_from && !/^\d{4}-\d{2}-\d{2}$/.test(r.valid_from)) ||
      (r.valid_to && !/^\d{4}-\d{2}-\d{2}$/.test(r.valid_to))) throw Error('Invalid validity date');
  if (r.valid_from && r.valid_to && r.valid_from > r.valid_to) throw Error('Inverted validity interval');
  const actual = sha256(Buffer.from(r.content, 'utf8'));
  return {
    id:r.id, source:r.source, revision:r.revision, title:r.title || r.id,
    ...(r.sophia ? {sophia:r.sophia} : {}),
    source_type:r.source_type || 'unspecified', captured_at:r.captured_at || null,
    sha256:actual, claimed_sha256:r.claimed_sha256 || null,
    integrity:!r.claimed_sha256 ? 'UNANCHORED' : actual === r.claimed_sha256 ? 'MATCH_UNTRUSTED_REFERENCE' : 'MISMATCH',
    claim_id:r.claim_id || null, scope:r.scope || 'unspecified',
    valid_from:r.valid_from || null, valid_to:r.valid_to || null,
    disposition:r.disposition || 'UNKNOWN', value:r.value ?? null,
    unit:r.unit || null, denominator:r.denominator ?? null,
    links:Array.isArray(r.links) ? r.links.filter(safe).sort() : [],
    content:r.content
  };
}
function flag(kind,a,b,detail) {
  return {kind, ids:b ? [a.id,b.id].sort() : [a.id], sources:b ? [a.source,b.source] : [a.source],
    evidence:b ? [a.sha256,b.sha256] : [a.sha256], detail, disposition:'HOLD'};
}
export function analyze(input, vectors={}) {
  if (!Array.isArray(input)) throw Error('Corpus must be array');
  if (input.length > 2048) throw Error('Corpus exceeds bounded 2048-artifact limit');
  const indexed = input.filter(r=>!r?.sophia || (r.sophia.access_scope==='public' && r.sophia.consent_status==='not_applicable')).map(normalize).sort((a,b)=>a.id.localeCompare(b.id)||a.sha256.localeCompare(b.sha256));
  const ids=new Set();
  for (const r of indexed) { if (ids.has(r.id)) throw Error('Duplicate artifact id: '+r.id); ids.add(r.id); }
  const flags=[], updates=[], relations=[];
  for (const a of indexed) {
    if (a.integrity==='MISMATCH') flags.push(flag('SOURCE_HASH_MISMATCH',a,null,'Claimed source hash disagrees with locally computed bytes'));
    for (const target of a.links) if (ids.has(target)) relations.push({from:a.id,to:target,kind:'EXPLICIT_LINK'});
    if (Object.hasOwn(vectors,a.id) && vectors[a.id]!==a.sha256)
      flags.push(flag('GOLDEN_VECTOR_MISMATCH',a,null,'External expected hash differs; authority of vector not assumed'));
  }
  for (let i=0;i<indexed.length;i++) for(let j=i+1;j<indexed.length;j++) {
    const a=indexed[i], b=indexed[j];
    if (a.source===b.source && a.revision===b.revision && a.sha256!==b.sha256)
      flags.push(flag('SAME_REVISION_DIFFERENT_BYTES',a,b,'Same source and revision have different bytes'));
    if (!a.claim_id || a.claim_id!==b.claim_id || a.scope!==b.scope) continue;
    if (a.sophia || b.sophia) {
      if (!a.sophia || !b.sophia || a.sophia.jurisdiction!==b.sophia.jurisdiction || a.sophia.population_scope!==b.sophia.population_scope) continue;
    }
    if (!intervalOverlap(a,b)) {
      updates.push({ids:[a.id,b.id],kind:'NONOVERLAPPING_VALIDITY_NOT_CONTRADICTION'});
      continue;
    }
    if (a.disposition!==b.disposition && a.disposition!=='UNKNOWN' && b.disposition!=='UNKNOWN')
      flags.push(flag('DISPOSITION_CONFLICT',a,b,a.disposition+' versus '+b.disposition+' for overlapping claim and scope'));
    if (a.value!==null && b.value!==null && a.value!==b.value) {
      if (a.unit===b.unit && a.denominator===b.denominator)
        flags.push(flag('VALUE_CONFLICT',a,b,'Different values under equal unit and denominator'));
      else updates.push({ids:[a.id,b.id],kind:'NONCOMPARABLE_MEASURE_NOT_CONTRADICTION'});
    }
  }
  const compact=indexed.map(({content,...r})=>({...r,bytes:Buffer.byteLength(content,'utf8')}));
  const report={version:'ALMS_LIBRARIAN_001',authority:false,source_authority:'NOT_ESTABLISHED',
    adjudication:false,roles,artifacts:compact,relations,flags,updates,
    stats:{documents:compact.length,linked_edges:relations.length,held_flags:flags.length,noncontradictory_updates:updates.length}};
  return {...report,report_sha256:sha256(canonical(report))};
}
function writeAtomic(filename,content) {
  fs.mkdirSync(path.dirname(filename),{recursive:true});
  const temp=filename+'.tmp-'+process.pid;
  fs.writeFileSync(temp,content,{flag:'wx'});
  try { fs.renameSync(temp,filename); } finally { if (fs.existsSync(temp)) fs.unlinkSync(temp); }
}
export function verifiedHistory(out) {
  const statefile=path.join(out,'history.json');
  const history=fs.existsSync(statefile) ? JSON.parse(fs.readFileSync(statefile,'utf8')) : [];
  if (!Array.isArray(history)) throw Error('Corrupt checkpoint history');
  let prev='0'.repeat(64);
  for (let i=0;i<history.length;i++) {
    const x=history[i];
    if (x.sequence!==i+1 || x.previous!==prev || x.hash!==sha256(canonical({sequence:x.sequence,previous:x.previous,report_sha256:x.report_sha256})))
      throw Error('Checkpoint continuity failure');
    const saved=path.join(out,'pulse-'+String(x.sequence).padStart(4,'0')+'.json');
    if (!fs.existsSync(saved)) throw Error('Missing previous pulse');
    const {report_sha256,...body}=JSON.parse(fs.readFileSync(saved,'utf8'));
    if(report_sha256!==x.report_sha256 || sha256(canonical(body))!==x.report_sha256)
      throw Error('Previous pulse content mismatch');
    prev=x.hash;
  }
  return history;
}
export function searchReport(report,query) {
  const terms=String(query).toLowerCase().split(/\s+/).filter(Boolean);
  if (!terms.length) return [];
  return report.artifacts.filter(r=>{
    const haystack=[r.id,r.title,r.source,r.claim_id,r.scope,r.disposition,r.source_type].join(' ').toLowerCase();
    return terms.every(t=>haystack.includes(t));
  }).map(r=>({id:r.id,title:r.title,source:r.source,revision:r.revision,sha256:r.sha256,integrity:r.integrity,disposition:r.disposition,claim_id:r.claim_id,scope:r.scope}));
}
export function searchLocal(out,query) {
  const history=verifiedHistory(out);
  if(!history.length) return [];
  const p=path.join(out,'pulse-'+String(history.length).padStart(4,'0')+'.json');
  return searchReport(JSON.parse(fs.readFileSync(p,'utf8')),query);
}
export function checkpoint(out,report) {
  const statefile=path.join(out,'history.json');
  const history=verifiedHistory(out);
  const sequence=history.length+1;
  const entry={sequence,previous:history.length ? history[history.length-1].hash : '0'.repeat(64),report_sha256:report.report_sha256};
  entry.hash=sha256(canonical(entry));
  const reportfile=path.join(out,'pulse-'+String(sequence).padStart(4,'0')+'.json');
  if (fs.existsSync(reportfile)) throw Error('Existing report cannot be overwritten');
  writeAtomic(reportfile,JSON.stringify(report,null,2)+'\n');
  writeAtomic(statefile,JSON.stringify([...history,entry],null,2)+'\n');
  return {sequence,hash:entry.hash,reportfile,checkpoint:statefile,independent_anchor:false};
}
export function run(inputPath,out,vectorsPath=null) {
  const input=JSON.parse(fs.readFileSync(inputPath,'utf8'));
  const vectors=vectorsPath ? JSON.parse(fs.readFileSync(vectorsPath,'utf8')) : {};
  return checkpoint(out,analyze(input,vectors));
}
const isCLI=process.argv[1] && path.resolve(process.argv[1])===path.resolve(fileURLToPath(import.meta.url));
if(isCLI) {
  const [input,out,...rest]=process.argv.slice(2);
  if(!input||!out){console.error('Usage: node alms/librarian/librarian.mjs corpus.json output-dir [golden-vectors.json] | --query output-dir words');process.exitCode=2;}
  else try {
    console.log(JSON.stringify(input==='--query' ? searchLocal(out,rest.join(' ')) : run(input,out,rest[0]||null),null,2));
  } catch(e){console.error('HOLD:',e.message);process.exitCode=1;}
}
