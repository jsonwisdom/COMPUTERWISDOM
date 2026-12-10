"""ALMS056-R1: local transactional receipt replay reference; no remote writes."""
import hashlib, json, re, sqlite3, time
from datetime import datetime, timezone
from pathlib import Path

TRUSTED_SHA = '5373fd2f6dac7bdc67cbd3e72478b6388bf86dee5f32db4c34ffebb38649f150'
BUCKET = 'cw-ooda-ci-first-receipts'
OBJECT_KEY = f'alms049/{TRUSTED_SHA}.json'
VERSION = 'alms056-r1.1'
SCOPE = 'mn-county-audit/2025/receipt-record-replay'

def sha(b): return hashlib.sha256(b).hexdigest()
def canonical(o): return json.dumps(o,sort_keys=True,separators=(',',':'),ensure_ascii=False,allow_nan=False).encode()
def utc(): return datetime.now(timezone.utc).isoformat(timespec='milliseconds').replace('+00:00','Z')
class Rejected(ValueError): pass

def replay(raw):
    j=json.loads(raw)
    docs=j['authenticated_documents']; findings=j['accountability_records']
    if j['mission']!='ALMS049' or j['authority'] is not False or len(docs)!=7 or len(findings)!=7: raise Rejected('receipt structure')
    by_hash={d['local_sha256']:d for d in docs}
    if len(by_hash)!=7: raise Rejected('duplicate evidence')
    for d in docs:
        if not re.fullmatch('[0-9a-f]{64}',d['local_sha256']) or d['official_sha256']!=d['local_sha256'] or d['byte_match']!='MATCH': raise Rejected('document record mismatch')
    keys=set()
    for f in findings:
        d=by_hash.get(f['document_sha256']); k=(f['document_sha256'],f['finding'],f['page'])
        if not d or f['county']!=d['county'] or f['year']!=d['year'] or f['source'] not in d['source_candidates'] or k in keys or f['independent_implementation']!='UNKNOWN': raise Rejected('finding link/status')
        keys.add(k)
    return canonical({'document_records':docs,'findings':findings,'authority':False,'receipt_integrity':'PASS','original_pdf_revalidation':'NOT_EXECUTED','independent_factual_validation':'UNKNOWN'})

class Kernel:
    def __init__(self,path):
        self.path=Path(path)
        with self.connect() as db:
            db.executescript('''CREATE TABLE IF NOT EXISTS evidence(digest TEXT PRIMARY KEY, raw BLOB NOT NULL);
            CREATE TABLE IF NOT EXISTS cache(key TEXT PRIMARY KEY, evidence_digest TEXT NOT NULL REFERENCES evidence(digest), version TEXT NOT NULL, scope TEXT NOT NULL, result BLOB NOT NULL, result_sha TEXT NOT NULL);
            CREATE TABLE IF NOT EXISTS quarantine(id INTEGER PRIMARY KEY, kind TEXT NOT NULL, digest TEXT NOT NULL, raw BLOB NOT NULL, created_utc TEXT NOT NULL);
            CREATE TABLE IF NOT EXISTS events(id INTEGER PRIMARY KEY, key TEXT NOT NULL, action TEXT NOT NULL, created_utc TEXT NOT NULL);''')
    def connect(self):
        db=sqlite3.connect(self.path,timeout=20); db.execute('PRAGMA foreign_keys=ON'); db.execute('PRAGMA synchronous=FULL'); return db
    def resolve_or_compute(self,raw,expected_sha=TRUSTED_SHA,version=VERSION,scope=SCOPE,*,interrupt=False):
        t=time.perf_counter_ns(); cpu=time.process_time_ns(); observed=sha(raw)
        # The trust anchor is configured out-of-band, not accepted from supplied metadata.
        key=sha(canonical([expected_sha,version,scope]))
        error=None; result=None; action='REJECTED'
        db=self.connect()
        try:
            db.execute('BEGIN IMMEDIATE')
            def reject(kind,blob):
                nonlocal error
                error=kind; db.execute('INSERT INTO quarantine(kind,digest,raw,created_utc) VALUES(?,?,?,?)',(kind,sha(blob),blob,utc()))
            if expected_sha!=TRUSTED_SHA or observed!=expected_sha: reject('UNTRUSTED_OR_MISMATCHED_DIGEST',raw)
            elif version!=VERSION or scope!=SCOPE: reject('UNSUPPORTED_VERSION_OR_SCOPE',raw)
            else:
                prior=db.execute('SELECT raw FROM evidence WHERE digest=?',(expected_sha,)).fetchone()
                row=db.execute('SELECT evidence_digest,version,scope,result,result_sha FROM cache WHERE key=?',(key,)).fetchone()
                if prior and sha(prior[0])!=expected_sha: reject('CORRUPT_STORED_EVIDENCE',prior[0])
                elif row:
                    if row[:3]!=(expected_sha,version,scope) or sha(row[3])!=row[4] or not prior: reject('CORRUPT_CACHE',row[3])
                    else: result=row[3]; action='REUSED'
                else:
                    result=replay(raw)
                    db.execute('INSERT OR IGNORE INTO evidence VALUES(?,?)',(expected_sha,raw))
                    if interrupt: raise RuntimeError('injected interruption')
                    db.execute('INSERT INTO cache VALUES(?,?,?,?,?,?)',(key,expected_sha,version,scope,result,sha(result))); action='COMPUTED'
            db.execute('INSERT INTO events(key,action,created_utc) VALUES(?,?,?)',(key,action,utc())); db.commit()
        except BaseException:
            db.rollback(); raise
        finally: db.close()
        if error: raise Rejected(error)
        return result, {'action':action,'key':key,'input_sha256':observed,'result_sha256':sha(result),'wall_ns':time.perf_counter_ns()-t,'cpu_ns':time.process_time_ns()-cpu,'input_bytes':len(raw),'timestamp':utc(),'authority':False}
