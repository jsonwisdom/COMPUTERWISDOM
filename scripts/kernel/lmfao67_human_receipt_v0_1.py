#!/usr/bin/env python3
"""Read-only LMFAO67 JMath observation adapter for the existing ERS replay protocol.
No source authentication, institutional liability determination, or production writes.
"""
import argparse
import datetime as dt
import hashlib
import json
import re
from pathlib import Path

ROOT = "808f2b1c6c339eb46e68a2161da3cca22f7b0eeb"
TYPES = {"event", "observation", "dispute", "adjudication", "protocol"}
HEX = re.compile(r"^sha256:[a-fA-F0-9]{64}$")
RFC3339 = re.compile(r"^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:\d{2})$")

class Reject(ValueError):
    pass

def date_value(value):
    if not isinstance(value, str) or not RFC3339.fullmatch(value):
        raise Reject("timestamp_not_RFC3339")
    try:
        result = dt.datetime.fromisoformat(value[:-1] + "+00:00" if value.endswith("Z") else value)
    except ValueError:
        raise Reject("invalid_datetime") from None
    return result.astimezone(dt.timezone.utc)

def canonical(obj):
    return json.dumps(obj, sort_keys=True, separators=(",", ":"), ensure_ascii=False, allow_nan=False).encode("utf-8")

def validate_ers(a):
    required = {"artifact_type", "artifact_id", "timestamp", "lineage_root", "constitutional_root",
                "schema_version", "authority", "authority_boundary", "hash"}
    allowed = required | {"source", "metadata", "payload"}
    if not isinstance(a, dict) or required - a.keys() or a.keys() - allowed:
        raise Reject("ers_shape")
    if a["artifact_type"] not in TYPES or not isinstance(a["artifact_id"], str) or not a["artifact_id"]:
        raise Reject("ers_identity")
    if not isinstance(a["lineage_root"], str) or not a["lineage_root"]:
        raise Reject("ers_lineage")
    if (a["schema_version"] != "ERS_V0_1" or a["authority"] is not False or
        a["authority_boundary"] != "NONE" or a["constitutional_root"] != ROOT):
        raise Reject("ers_authority_or_root")
    if not isinstance(a["hash"], str) or not HEX.fullmatch(a["hash"]):
        raise Reject("ers_hash_format")
    if "metadata" in a and not isinstance(a["metadata"], dict):
        raise Reject("ers_metadata")
    if "payload" in a and not isinstance(a["payload"], dict):
        raise Reject("ers_payload")
    date_value(a["timestamp"])
    return a

def nonnegative_integer(value):
    if value is None:
        return None
    if isinstance(value, bool) or not isinstance(value, (int, str)):
        raise Reject("integer_required")
    try:
        result = int(value)
    except (ValueError, TypeError):
        raise Reject("invalid_integer") from None
    if str(result) != str(value) or result < 0:
        raise Reject("invalid_integer")
    return result

def assess(receipt):
    if not isinstance(receipt, dict):
        raise Reject("human_receipt_shape")
    fields = {"case_id", "start_utc", "end_utc", "documented_labor_seconds",
              "documented_damages_cents", "received_remedy_cents", "original_evidence_refs",
              "evidence_class", "responsible_institution", "remedy_verified"}
    if not {"case_id", "start_utc", "end_utc"} <= receipt.keys() or receipt.keys() - fields:
        raise Reject("human_receipt_fields")
    if not isinstance(receipt["case_id"], str) or not receipt["case_id"]:
        raise Reject("case_id")
    start, end = date_value(receipt["start_utc"]), date_value(receipt["end_utc"])
    if end < start:
        raise Reject("negative_elapsed_time")
    for key in ("documented_labor_seconds", "documented_damages_cents", "received_remedy_cents"):
        nonnegative_integer(receipt.get(key))
    sources = receipt.get("original_evidence_refs", [])
    if not isinstance(sources, list) or not all(isinstance(s, str) and s for s in sources):
        raise Reject("evidence_refs")
    evidence_class = receipt.get("evidence_class", "UNVERIFIED")
    if evidence_class not in ("USER_REPORTED", "SECONDARY_SUMMARY", "PRIMARY_SOURCE_BYTES_VERIFIED", "UNVERIFIED"):
        raise Reject("evidence_class")
    if receipt.get("remedy_verified", False) not in (False, True) or not isinstance(receipt.get("remedy_verified", False), bool):
        raise Reject("remedy_verified")
    if receipt.get("remedy_verified") is True and (
        receipt.get("received_remedy_cents") is None or not sources or evidence_class != "PRIMARY_SOURCE_BYTES_VERIFIED"
    ):
        raise Reject("unsubstantiated_remedy_verified")
    damage = nonnegative_integer(receipt.get("documented_damages_cents"))
    paid = nonnegative_integer(receipt.get("received_remedy_cents"))
    delta = end - start
    micros = (delta.days * 86400 + delta.seconds) * 1000000 + delta.microseconds
    return {
        "case_id": receipt["case_id"],
        "elapsed_microseconds": micros,
        "documented_labor_seconds": nonnegative_integer(receipt.get("documented_labor_seconds")),
        "documented_damages_cents": damage,
        "received_remedy_cents": paid,
        "unremedied_monetary_cents": (damage - paid if damage is not None and paid is not None else None),
        "verified_remedy": bool(receipt.get("remedy_verified", False)),
        "responsible_institution": receipt.get("responsible_institution"),
        "evidence_class": evidence_class,
        "external_causation_established": False,
        "authority": False
    }

def replay(package):
    if not isinstance(package, dict) or set(package) != {"artifacts", "human_receipts"}:
        raise Reject("package_shape")
    aa, rr = package["artifacts"], package["human_receipts"]
    if not isinstance(aa, list) or not isinstance(rr, list):
        raise Reject("package_types")
    for entry in aa:
        validate_ers(entry)
    ordered = sorted(aa, key=lambda a: (date_value(a["timestamp"]), a["artifact_id"], a["hash"]))
    observations = sorted((assess(r) for r in rr), key=lambda x: x["case_id"])
    if len({x["case_id"] for x in observations}) != len(observations):
        raise Reject("duplicate_case_id")
    if len({x["artifact_id"] for x in aa}) != len(aa):
        raise Reject("duplicate_artifact_id")
    core = {
        "schema": "LMFAO67_HUMAN_RECEIPT_V0_1",
        "source_schema": "ERS_V0_1",
        "constitutional_root": ROOT,
        "ordered_artifact_ids": [a["artifact_id"] for a in ordered],
        "source_artifact_hashes": [a["hash"] for a in ordered],
        "observations": observations,
        "authority": False,
        "truth_adjudicated": False,
        "hash_scope": "canonical_adapter_output_only_not_source_authenticity"
    }
    core["replay_sha256"] = hashlib.sha256(b"LMFAO67-OBS-V0.1\0" + canonical(core)).hexdigest()
    return core

def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--input", type=Path, required=True)
    args = parser.parse_args()
    try:
        result = replay(json.loads(args.input.read_text(encoding="utf-8")))
    except (Reject, ValueError, OSError) as exc:
        parser.exit(2, "HOLD: " + str(exc) + "\n")
    print(json.dumps(result, indent=2, ensure_ascii=False, sort_keys=True))

if __name__ == "__main__":
    main()
