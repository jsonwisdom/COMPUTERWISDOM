import argparse, hashlib, io, json, re, shutil, zipfile
from pathlib import Path

SOURCES = {
    "ethereum": (1, 15397158618, 89779, "860be22cecb1124a092cafc8598a130cbbc2a4dc23eb17ff815ec769fc32fb33"),
    "base": (8453, 15397594231, 13334, "8306964430002fb30831534520b8ee2bf8b5c175e96977d267bd17712ea973b8"),
}
MEMBERS = ("evm-receipt.json", "evm-rpc-trace.json")
def sha(b): return hashlib.sha256(b).hexdigest()
def require(ok, message):
    if not ok: raise ValueError(message)
def unique(pairs):
    d = {}
    for k,v in pairs:
        require(k not in d, "duplicate JSON key: "+k)
        d[k]=v
    return d
def load(b): return json.loads(b, object_pairs_hook=unique)
def dump(d): return (json.dumps(d, sort_keys=True, ensure_ascii=True, indent=2)+"\n").encode()
def read_archive(net, raw):
    chain, aid, size, digest = SOURCES[net]
    require(len(raw)==size and sha(raw)==digest, "original archive mismatch: "+net)
    with zipfile.ZipFile(io.BytesIO(raw)) as z:
        require(sorted(z.namelist())==sorted(MEMBERS), "unexpected ZIP members")
        require(all(x.file_size<5_000_000 for x in z.infolist()), "member limit")
        require(z.testzip() is None, "ZIP CRC")
        rb,tb=(z.read(x) for x in MEMBERS)
    r,t=load(rb),load(tb)
    require(r["network"]==net and r["expected_chain_id"]==chain and r["run_id"]=="46460322333", "source binding")
    require(r["authority_created"] is False and r["wallet_reads"]==r["transactions"]==0, "source boundary")
    return {"artifact_id":aid,"chain_id":chain,"archive_sha256":sha(raw),"archive_bytes":len(raw),
            "receipt_sha256":sha(rb),"trace_sha256":sha(tb),"rpc_records":sum(map(len,t.values())),
            "block_hash":r["matched"]["block"]["hash"],"matched":r["matched"]}
def build(src, witness_path):
    result={"schema":"jsonwisdom.hex64.silicon-batch.v1","source_run":"46460322333",
            "networks":{},"fixtures":[],"signature":None,"authority_created":False,
            "raw_http_byte_verification":"HOLD","reserve_verification":"HOLD","consensus_verification":"HOLD",
            "historical_A380":"UNKNOWN","independent_copilot_execution":"NOT_ESTABLISHED","verdict":"HOLD"}
    if not witness_path.is_file(): result["reason"]="MISSING_WITNESS"; return result
    try:
        wb=witness_path.read_bytes(); w=load(wb)
        require(w["schema"]=="jsonwisdom.hex64.microsoft-dotnet-witness.v1" and w["run_id"]=="46460322333", "witness binding")
        require(w["signature"] is None and w["authority_created"] is False, "witness boundary")
        result["witness_sha256"]=sha(wb)
        for net in SOURCES:
            p=src/f"hex64-{net}-original.zip"
            if not p.is_file():
                result["reason"]="MISSING_ORIGINAL:"+net
                return result
            n=read_archive(net,p.read_bytes())
            for key in ("artifact_id","archive_sha256","receipt_sha256","trace_sha256","rpc_records","matched"):
                require(n[key]==w["networks"][net][key], "witness mismatch:"+net+":"+key)
            result["networks"][net]=n
            for asset in sorted(n["matched"]["assets"]):
                result["fixtures"].append({"network":net,"chain_id":n["chain_id"],"block_hash":n["block_hash"],
                    "artifact_id":n["artifact_id"],"archive_sha256":n["archive_sha256"],
                    "member":"evm-rpc-trace.json","asset":asset,"transform":"NONE",
                    "lane":"OBSERVED_CAPTURE","expected_verdict":"PASS"})
        result["hash_checks"]=6
        result["rpc_records_in_archives"]=sum(x["rpc_records"] for x in result["networks"].values())
        result["verdict"]="PASS"
        result["verdict_scope"]="Original archive and member bytes match supplied unsigned witness; no independent signature or raw HTTP body proof."
    except (ValueError, KeyError, TypeError, zipfile.BadZipFile, OSError) as exc:
        result.update(verdict="FAIL",reason=str(exc))
    return result
def main():
    p=argparse.ArgumentParser();p.add_argument("--source",type=Path,required=True);p.add_argument("--witness",type=Path,required=True);p.add_argument("--out",type=Path,required=True)
    a=p.parse_args();r=build(a.source,a.witness)
    a.out.mkdir(parents=True,exist_ok=False)
    (a.out/"BATCH_RECEIPT.json").write_bytes(dump(r))
    print(r["verdict"],r.get("reason",r.get("verdict_scope")))
    if r["verdict"]=="PASS":
        for net in SOURCES: shutil.copyfile(a.source/f"hex64-{net}-original.zip",a.out/f"hex64-{net}-original.zip")
        shutil.copyfile(a.witness,a.out/"HEX64_MICROSOFT_WITNESS.json")
        # Verify copied bytes, not a reserialization.
        require(build(a.out,a.out/"HEX64_MICROSOFT_WITNESS.json")==r,"delivery readback")
        (a.out/"SHA256SUMS.txt").write_bytes("".join(f"{sha(x.read_bytes())}  {x.name}\n" for x in sorted(a.out.iterdir())).encode())
    return {"PASS":0,"HOLD":2,"FAIL":1}[r["verdict"]]
if __name__=="__main__": raise SystemExit(main())
