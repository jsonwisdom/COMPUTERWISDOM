# Acceptance gates v1

Proposed adapter; not a replacement for the historical Quad Onion. All four gates must explicitly pass to accept the scoped component. Missing material evidence is HOLD. No system-wide PASS from component results.

## Skill pin and mapping

Upstream commit: [77df7e6e2c3d0183984e589eec71739a415a0f66](https://github.com/NVIDIA/skills/commit/77df7e6e2c3d0183984e589eec71739a415a0f66).

| Skill (complete SKILL.md) | Git blob SHA (not SHA-256) | Proposed binding | Recovered behavior / constraint |
|---|---|---|---|
| [nemo-retriever](https://github.com/NVIDIA/skills/blob/77df7e6e2c3d0183984e589eec71739a415a0f66/skills/nemo-retriever/SKILL.md) | f35badee5781315eed6b89c7a839367fc39b7c39 | O1 | Existing index/service; evidence output; no rebuild |
| [rag-eval](https://github.com/NVIDIA/skills/blob/77df7e6e2c3d0183984e589eec71739a415a0f66/skills/rag-eval/SKILL.md) | 010478c61d867cdedb7b1764ee0edae7218ca039 | O3/O4 | Filesystem RAG Blueprint benchmark, not production monitoring; dependencies and key required |
| [nemo-relay-plugin-observability](https://github.com/NVIDIA/skills/blob/77df7e6e2c3d0183984e589eec71739a415a0f66/skills/nemo-relay-plugin-observability/SKILL.md) | f92808ae1a1fd0414a70ecac54f19022b7aa1d54 | O3/O4 | Establish Relay 0.6/0.7 first; use one local ATOF JSONL exporter with synthetic payloads; verify sanitization before production |

O2 requires separate authorization and evidence review. No NVIDIA skill confers legal authority.

## Executable synthetic fixture

Run in Wolfram Language (no external services required):

```wl
Module[{gate, cases, actual},
 gate[x_] := If[MemberQ[x, False], "HOLD",
   If[AllTrue[x, TrueQ], "PASS", "HOLD"]];
 cases = {{True,True,True,True},{False,True,True,True},
 {True,False,True,True},{True,True,False,True},
 {True,True,True,False},{True,True,Missing["Receipt"],True}};
 actual = gate /@ cases;
 <|"Actual" -> actual, "ExpectedMatches" ->
 Count[MapThread[SameQ,{actual,{"PASS","HOLD","HOLD","HOLD","HOLD","HOLD"}}],True],
 "Total" -> Length[cases]|>
]
```

Observed Wolfram output: Actual = PASS,HOLD,HOLD,HOLD,HOLD,HOLD; ExpectedMatches = 6; Total = 6. This tests only the Boolean fixture, not actual evidence authenticity or NVIDIA runtime.

## First real acceptance test

- O1: recover one authorized synthetic or public record, identify exact source and ancestry.
- O2: independently establish scope and authorization before action.
- O3: use existing instrumented runtime, generate one local sanitized ATOF JSONL event, record exact byte count and SHA-256 of retained bytes. Skill load alone does not pass.
- O4: independently replay result and verify source, receipt, scope and digest; preserve discrepancies.
- Record the actual environment and Relay version, source pin, UTC timestamps at actual precision, evidence IDs, expected and actual outcomes, and unresolved gaps. No secrets or personal data in public receipts.

Runtime HOLD until these checks execute. No new service, install, deployment or publishing of private data authorized. 

## DELTA — Wisdom Onion eight-condition repair

The preceding four-gate fixture is historical, not sufficient for Multi Pass. The recovered August 19 BoxD specification requires O1–O4 plus J12 (record/authority), J23 (authority/execution), J34 (execution/oversight), J41 (oversight/record). All eight states must PASS. Precedence: REJECT > CONFLICT > HOLD > PASS. Unknown or malformed input is HOLD.

Run `python quad-onion/tests/synthetic_acceptance/classify_state.py` from repository root. The bounded synthetic implementation enumerates 65,536 states once, compares forward/reverse classifications directly and checks a numeric severity oracle. Observed local result: 58,975 REJECT, 6,305 CONFLICT, 255 HOLD, 1 PASS; 10/10 regression cases; zero oracle/reversal mismatches. SHA-256 of tested source: 8fb38c230810c508ae0596ae8a84df3d5c52a67e2061433b182e4da9fdec506d. This does not prove real evidence-chain replay. The exact discrepant pasted classifier remains unrecovered.

Research continues through versioned changes. Branch-scoped engineering writes authorized; no merge or production deployment. AUTHORITY = FALSE.
