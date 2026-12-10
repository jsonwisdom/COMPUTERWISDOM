import json, tempfile, sqlite3, unittest, statistics, concurrent.futures
from pathlib import Path
from kernel import *
RAW=Path(__file__).with_name('ALMS049-authentic-receipt.json').read_bytes()
assert sha(RAW)==TRUSTED_SHA
class Tests(unittest.TestCase):
    def setUp(self): self.tmp=tempfile.TemporaryDirectory(); self.k=Kernel(Path(self.tmp.name)/'cache.db')
    def tearDown(self): self.tmp.cleanup()
    def counts(self):
        with self.k.connect() as d: return [d.execute('SELECT count(*) FROM '+t).fetchone()[0] for t in ('evidence','cache','quarantine')]
    def test_cold_warm(self):
        a,r=self.k.resolve_or_compute(RAW); b,s=self.k.resolve_or_compute(RAW); self.assertEqual((r['action'],s['action']),('COMPUTED','REUSED')); self.assertEqual(a,b); self.assertEqual(a,replay(RAW)); self.assertEqual(self.counts(),[1,1,0])
        j=json.loads(a); self.assertEqual(len(j['findings']),7); self.assertEqual(len(j['document_records']),7); self.assertTrue(all(f['independent_implementation']=='UNKNOWN' for f in j['findings']))
    def test_missing_digest(self):
        with self.assertRaises(Rejected): self.k.resolve_or_compute(RAW,None)
        self.assertEqual(self.counts(),[0,0,1])
    def test_corrupt_input(self):
        with self.assertRaises(Rejected): self.k.resolve_or_compute(RAW+b'!')
        self.assertEqual(self.counts(),[0,0,1])
    def test_scope_and_version(self):
        for opts in ({'scope':'different'},{'version':'different'}):
            with self.assertRaises(Rejected): self.k.resolve_or_compute(RAW,**opts)
        self.assertEqual(self.counts(),[0,0,2])
    def test_interrupt(self):
        with self.assertRaises(RuntimeError): self.k.resolve_or_compute(RAW,interrupt=True)
        self.assertEqual(self.counts(),[0,0,0]); self.assertEqual(self.k.resolve_or_compute(RAW)[1]['action'],'COMPUTED')
    def test_concurrency(self):
        with concurrent.futures.ThreadPoolExecutor(max_workers=8) as e: r=list(e.map(lambda _:self.k.resolve_or_compute(RAW),range(8)))
        self.assertEqual(sum(x[1]['action']=='COMPUTED' for x in r),1); self.assertEqual(len({x[0] for x in r}),1); self.assertEqual(self.counts(),[1,1,0])
    def test_corrupt_cache(self):
        self.k.resolve_or_compute(RAW)
        with self.k.connect() as d: d.execute('UPDATE cache SET result=?',(b'damaged',))
        with self.assertRaises(Rejected): self.k.resolve_or_compute(RAW)
        with self.k.connect() as d: self.assertEqual(d.execute('SELECT result FROM cache').fetchone()[0],b'damaged')
        self.assertEqual(self.counts(),[1,1,1])
    def test_corrupt_stored_evidence(self):
        self.k.resolve_or_compute(RAW)
        with self.k.connect() as d: d.execute('UPDATE evidence SET raw=?',(b'damaged',))
        with self.assertRaises(Rejected): self.k.resolve_or_compute(RAW)
        self.assertEqual(self.counts(),[1,1,1])
    def test_stale_metadata(self):
        self.k.resolve_or_compute(RAW)
        with self.k.connect() as d: d.execute('UPDATE cache SET version=?',('stale',))
        with self.assertRaises(Rejected): self.k.resolve_or_compute(RAW)
        self.assertEqual(self.counts(),[1,1,1])

def benchmark(n=30):
    pairs=[]
    for _ in range(n):
        with tempfile.TemporaryDirectory() as t:
            k=Kernel(Path(t)/'db'); a,c=k.resolve_or_compute(RAW); b,w=k.resolve_or_compute(RAW); assert a==b==replay(RAW)
            pairs.append({'cold':c,'warm':w,'wall_dividend':1-w['wall_ns']/c['wall_ns'],'cpu_dividend':1-w['cpu_ns']/c['cpu_ns']})
    report={'pairs':pairs,'n':n,'equivalent':n,'wall_cold_median_ns':statistics.median(x['cold']['wall_ns'] for x in pairs),'wall_warm_median_ns':statistics.median(x['warm']['wall_ns'] for x in pairs),'cpu_cold_median_ns':statistics.median(x['cold']['cpu_ns'] for x in pairs),'cpu_warm_median_ns':statistics.median(x['warm']['cpu_ns'] for x in pairs),'wall_pair_dividend_median':statistics.median(x['wall_dividend'] for x in pairs),'cpu_pair_dividend_median':statistics.median(x['cpu_dividend'] for x in pairs),'negative_wall_pairs':sum(x['wall_dividend']<0 for x in pairs),'negative_cpu_pairs':sum(x['cpu_dividend']<0 for x in pairs),'network_bytes_per_local_call':0,'input_bytes_per_call':len(RAW),'model_tokens':'NOT_MEASURED; no model invoked by kernel','scope':'local receipt replay only; fresh path includes transaction and cache creation'}
    Path(__file__).with_name('benchmark.json').write_text(json.dumps(report,indent=2)); print(json.dumps({k:v for k,v in report.items() if k!='pairs'},indent=2))
if __name__=='__main__':
    suite=unittest.defaultTestLoader.loadTestsFromTestCase(Tests); result=unittest.TextTestRunner(verbosity=2).run(suite)
    if not result.wasSuccessful(): raise SystemExit(1)
    benchmark()
