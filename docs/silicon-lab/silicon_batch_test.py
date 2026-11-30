import json, shutil, sys, tempfile, unittest
from pathlib import Path
from silicon_batch import build, SOURCES
source=Path(sys.argv.pop(1)); witness=Path(sys.argv.pop(1))
class Batch(unittest.TestCase):
    def setUp(self):
        self.t=tempfile.TemporaryDirectory(); self.root=Path(self.t.name)
        for net in SOURCES: shutil.copyfile(source/f"hex64-{net}-original.zip",self.root/f"hex64-{net}-original.zip")
        self.w=self.root/"witness.json"; shutil.copyfile(witness,self.w)
    def tearDown(self): self.t.cleanup()
    def test_original(self):
        r=build(self.root,self.w); self.assertEqual(r["verdict"],"PASS"); self.assertEqual(r["hash_checks"],6); self.assertEqual(len(r["fixtures"]),4); self.assertEqual(r["rpc_records_in_archives"],48); self.assertEqual(r["raw_http_byte_verification"],"HOLD")
    def test_missing_archive(self):
        (self.root/"hex64-base-original.zip").unlink(); self.assertEqual(build(self.root,self.w)["verdict"],"HOLD")
    def test_missing_witness(self):
        self.w.unlink(); self.assertEqual(build(self.root,self.w)["verdict"],"HOLD")
    def test_archive_mutation(self):
        p=self.root/"hex64-base-original.zip"; b=bytearray(p.read_bytes());b[100]^=1;p.write_bytes(b);self.assertEqual(build(self.root,self.w)["verdict"],"FAIL")
    def test_claim_mutation(self):
        d=json.loads(self.w.read_bytes());d["networks"]["base"]["trace_sha256"]="0"*64;self.w.write_text(json.dumps(d));self.assertEqual(build(self.root,self.w)["verdict"],"FAIL")
    def test_signature_claim(self):
        d=json.loads(self.w.read_bytes());d["signature"]="unsupported";self.w.write_text(json.dumps(d));self.assertEqual(build(self.root,self.w)["verdict"],"FAIL")
if __name__=="__main__": unittest.main(verbosity=2)
