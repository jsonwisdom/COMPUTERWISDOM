#!/usr/bin/env python3
"""Independent read-only integrity and evidence-join verifier. No network or writes."""
import hashlib, hmac, json, pathlib, sys

REQUIRED={'EVIDENCE.json','GRAPH.json','CONTRADICTIONS.json','LESSONS.json',
          'METRICS.json','RECEIPT.json','CHANGELOG.md','REPORT.md'}
def verify(folder):
    root=pathlib.Path(folder); errs=[]
    manifest=root/'SHA256SUMS.txt'
    if not manifest.is_file(): return ['MISSING_MANIFEST']
    records={}
    for line in manifest.read_text(encoding='ascii').splitlines():
        if len(line)<67 or line[64:66]!='  ': errs.append('BAD_MANIFEST_LINE');continue
        digest,name=line[:64],line[66:]
        if '/' in name or '\\' in name or name in records or not name:
            errs.append('INVALID_PATH_OR_DUPLICATE');continue
        if len(digest)!=64 or any(c not in '0123456789abcdef' for c in digest):
            errs.append('INVALID_HASH');continue
        records[name]=digest
    allfiles={x.name for x in root.iterdir() if x.is_file()}-{'SHA256SUMS.txt'}
    if set(records)!=allfiles: errs.append('MANIFEST_COVERAGE')
    if not REQUIRED.issubset(records): errs.append('MISSING_REQUIRED')
    if list(records)!=sorted(records): errs.append('UNSORTED_MANIFEST')
    for name,digest in records.items():
        if (root/name).is_file() and not hmac.compare_digest(
            hashlib.sha256((root/name).read_bytes()).hexdigest(),digest):
            errs.append('HASH_MISMATCH:'+name)
    if errs:return errs
    def read(name):
        try:return json.loads((root/name).read_text(encoding='utf8'))
        except (ValueError,OSError): errs.append('INVALID_JSON:'+name);return {}
    evidence,graph,contradictions,metrics,receipt=[
        read(n) for n in ['EVIDENCE.json','GRAPH.json','CONTRADICTIONS.json',
                         'METRICS.json','RECEIPT.json']]
    sources=evidence.get('sources',[])
    ids=[e.get('id') for e in sources]
    if any(not x for x in ids) or len(ids)!=len(set(ids)):errs.append('DUPLICATE_SOURCE')
    for e in sources:
        if not e.get('source_url','').startswith('https://') or not e.get('authenticity_status'):
            errs.append('UNSUPPORTED_SOURCE')
    nodes=[n.get('id') for n in graph.get('nodes',[])]
    if len(nodes)!=len(set(nodes)):errs.append('DUPLICATE_NODE')
    for edge in graph.get('edges',[]):
        if edge.get('from') not in nodes or edge.get('to') not in nodes:
            errs.append('ORPHAN_NODE')
        evidence_ids=edge.get('evidence_ids',[])
        if not evidence_ids or not set(evidence_ids).issubset(ids):
            errs.append('UNPROVEN_EDGE')
    for contradiction in contradictions.get('items',[]):
        if not set(contradiction.get('evidence_ids',[])).issubset(ids):
            errs.append('ORPHAN_CONTRADICTION')
    if receipt.get('authority') is not False or receipt.get('human_authority_retained') is not True:
        errs.append('AUTHORITY_ESCALATION')
    if receipt.get('membrane')!='HOLDS':errs.append('MEMBRANE_ESCALATION')
    if receipt.get('version')=='0.0.0-bootstrap' and metrics.get('minnesota_verified_edges_added')!=0:
        errs.append('BOOTSTRAP_PROMOTION')
    return errs

if __name__=='__main__':
    issues=verify(sys.argv[1] if len(sys.argv)>1 else '.')
    print(json.dumps({'status':'PASS_LOCAL' if not issues else 'HOLD',
                      'issues':issues},indent=2))
    sys.exit(bool(issues))
