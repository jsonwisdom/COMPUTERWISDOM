import copy
import importlib.util
import unittest
from pathlib import Path

PATH=Path(__file__).resolve().parents[1]/"scripts/kernel/lmfao67_human_receipt_v0_1.py"
spec=importlib.util.spec_from_file_location("human_kernel",PATH)
kernel=importlib.util.module_from_spec(spec)
spec.loader.exec_module(kernel)

BASE={"artifact_type":"observation","artifact_id":"A","timestamp":"2026-12-12T00:00:00.000Z",
      "lineage_root":"source","constitutional_root":kernel.ROOT,"schema_version":"ERS_V0_1",
      "authority":False,"authority_boundary":"NONE","hash":"sha256:"+"a"*64}
CASE={"case_id":"C1","start_utc":"2026-04-06T00:00:00.000Z",
      "end_utc":"2026-12-12T00:00:00.000Z"}

class HumanReceiptTests(unittest.TestCase):
    def pkg(self,artifact=None,case=None):
        return {"artifacts":[artifact or copy.deepcopy(BASE)],"human_receipts":[case or copy.deepcopy(CASE)]}

    def test_250_days_in_microseconds(self):
        self.assertEqual(kernel.assess(CASE)["elapsed_microseconds"],250*86400*1000000)

    def test_fractional_seconds_exact(self):
        case=dict(CASE,end_utc="2026-12-12T00:00:00.123456Z")
        self.assertEqual(kernel.assess(case)["elapsed_microseconds"],250*86400*1000000+123456)

    def test_unknowns_are_null_not_zero(self):
        observation=kernel.assess(CASE)
        for field in ("documented_labor_seconds","documented_damages_cents","received_remedy_cents","unremedied_monetary_cents"):
            self.assertIsNone(observation[field])

    def test_deterministic_replay(self):
        self.assertEqual(kernel.replay(self.pkg()),kernel.replay(self.pkg()))

    def test_sorted_replay(self):
        b=dict(BASE,artifact_id="B",timestamp="2026-12-13T00:00:00.000Z",hash="sha256:"+"b"*64)
        first=kernel.replay({"artifacts":[b,BASE],"human_receipts":[]})
        second=kernel.replay({"artifacts":[BASE,b],"human_receipts":[]})
        self.assertEqual(first,second)

    def test_authority_false(self):
        self.assertFalse(kernel.replay(self.pkg())["authority"])
        self.assertFalse(kernel.replay(self.pkg())["truth_adjudicated"])

    def test_authority_true_rejected(self):
        with self.assertRaises(kernel.Reject):
            kernel.replay(self.pkg(artifact=dict(BASE,authority=True)))

    def test_wrong_root_rejected(self):
        with self.assertRaises(kernel.Reject):
            kernel.replay(self.pkg(artifact=dict(BASE,constitutional_root="wrong")))

    def test_bad_hash_rejected(self):
        with self.assertRaises(kernel.Reject):
            kernel.replay(self.pkg(artifact=dict(BASE,hash="sha256:no")))

    def test_invalid_time_rejected(self):
        with self.assertRaises(kernel.Reject):
            kernel.replay(self.pkg(case=dict(CASE,start_utc="yesterday")))

    def test_negative_time_rejected(self):
        with self.assertRaises(kernel.Reject):
            kernel.replay(self.pkg(case=dict(CASE,start_utc="2026-12-13T00:00:00Z")))

    def test_offset_equivalence(self):
        case=dict(CASE,start_utc="2026-04-05T19:00:00-05:00")
        self.assertEqual(kernel.assess(case)["elapsed_microseconds"],250*86400*1000000)

    def test_causation_not_assigned(self):
        self.assertFalse(kernel.assess(CASE)["external_causation_established"])

    def test_exact_integer_cents(self):
        result=kernel.assess(dict(CASE,documented_damages_cents=12000,received_remedy_cents=3000))
        self.assertEqual(result["unremedied_monetary_cents"],9000)

    def test_negative_difference_not_clamped(self):
        result=kernel.assess(dict(CASE,documented_damages_cents=200,received_remedy_cents=300))
        self.assertEqual(result["unremedied_monetary_cents"],-100)

    def test_unknown_damages(self):
        self.assertIsNone(kernel.assess(dict(CASE,received_remedy_cents=300))["unremedied_monetary_cents"])

    def test_no_fake_verified_remedy(self):
        with self.assertRaises(kernel.Reject):
            kernel.assess(dict(CASE,remedy_verified=True,received_remedy_cents=42))

    def test_verified_requires_primary_evidence_class(self):
        r=kernel.assess(dict(CASE,remedy_verified=True,received_remedy_cents=42,
                original_evidence_refs=["private://payment-receipt"],evidence_class="PRIMARY_SOURCE_BYTES_VERIFIED"))
        self.assertTrue(r["verified_remedy"])

    def test_boolean_money_rejected(self):
        with self.assertRaises(kernel.Reject):
            kernel.assess(dict(CASE,documented_damages_cents=True))

    def test_float_money_rejected(self):
        with self.assertRaises(kernel.Reject):
            kernel.assess(dict(CASE,documented_damages_cents=1.5))

    def test_hash_changes_if_human_receipt_changes(self):
        first=kernel.replay(self.pkg())
        next=kernel.replay(self.pkg(case=dict(CASE,documented_labor_seconds=65)))
        self.assertNotEqual(first["replay_sha256"],next["replay_sha256"])

    def test_duplicate_case_rejected(self):
        with self.assertRaises(kernel.Reject):
            kernel.replay({"artifacts":[],"human_receipts":[CASE,CASE]})

    def test_duplicate_artifact_rejected(self):
        with self.assertRaises(kernel.Reject):
            kernel.replay({"artifacts":[BASE,BASE],"human_receipts":[]})

    def test_extra_ers_field_rejected(self):
        with self.assertRaises(kernel.Reject):
            kernel.replay(self.pkg(artifact=dict(BASE,hidden_authority=True)))

    def test_invalid_verified_flag_rejected(self):
        with self.assertRaises(kernel.Reject):
            kernel.assess(dict(CASE,remedy_verified="true"))

if __name__=="__main__":
    unittest.main()
