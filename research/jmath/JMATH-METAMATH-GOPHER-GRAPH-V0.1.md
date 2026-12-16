# JMATH × MetaMath × Minnesota Gopher Math — Graph Evidence Registry V0.1
Date: 2026-12-15 (America/Chicago)
Authority: FALSE | Promotion: LOCKED | Funding submission: NONE | Financial exposure: $0

## Research question
Can a JMATH-centered directed knowledge graph connect MetaMath, Minnesota Gopher Math, School of Wisdom/Silicon, Golden Fleece, and Watchtower with a reproducible betweenness-centrality claim?

JMATH is a reference point for *testing knowledge*, not the physical center of the universe. MetaMath and Minnesota Gopher Math associations are research hypotheses until independent source evidence is linked. Avoid assuming institutional affiliation, endorsement, or software equivalence.

## Reported proposal quantities — not proven graph evidence
- Six graph nodes: REPORT ONLY; named candidates: JMATH, MetaMath, Minnesota Gopher Math, Silicon, Golden Fleece, Watchtower. Original node IDs unverified.
- Eight directed edges: REPORTED; canonical edge list NOT RECOVERED.
- JMATH betweenness = 10: REPORTED; graph value HOLD until all eight edges and the centrality convention are recovered.
- 365 × 24 = 8,760 hourly periods in a standard 365-day year: WOLFRAM COMPUTED. This is a window count, not evidence of successful checks or learning outcomes.
- Distinguish unnormalized versus normalized betweenness; directed versus undirected; shortest-path ties and weights.

## Wolfram replay (fail closed)
```wolfram
vertices = {"JMATH","MetaMath","GopherMath","Silicon","GoldenFleece","Watchtower"};
edges = {}; (* HOLD: do not invent eight edges *)
g = Graph[vertices, edges, DirectedEdges -> True];
<|"vertices" -> VertexCount[g], "edges" -> EdgeCount[g],
  "betweenness" -> AssociationThread[VertexList[g], BetweennessCentrality[g]],
  "windowCount" -> 365*24|>
```
Observed Wolfram result for zero edges: vertices 6; edges 0; JMATH betweenness 0.; windowCount 8760. This is a *missing-input fixture*, NOT a replay of the claimed eight-edge graph.

## Validation gates
G01 Source-of-truth original six node IDs: HOLD.
G02 Exact eight directed edges with provenance: HOLD.
G03 SHA-256 of original canonical graph bytes: HOLD.
G04 Wolfram computation after source recovery: HOLD.
G05 Independent reimplementation (NetworkX or manual shortest paths): HOLD.
G06 Claim framing and science outcomes: HOLD.
G07 Funding eligibility and current solicitation terms: HOLD. $50,000 is an internal POC illustration only, not an award.
G08 Librarian preservation pointer and human review: documented as research, not proof.

## Related recovered librarian sources
- Gray Baby Librarian Math V0.1, locked / AUTHORITY=false: https://docs.google.com/document/d/1pwD9APfyR2kE9ZJsiQgFOXZoDfL1ErCMrsSXroEYeaE/edit
- Silicon Lab 020 Golden Standard deterministic Fraction/SHA-256 tests: https://docs.google.com/document/d/1pnzOcPlTCkVI7lNXZTPqMY-wMQNK75a0JihZFp4LpT4/edit
- Existing Master Daily Document: https://docs.google.com/document/d/1hugZWiPLOdqozYfeKv-71iT_Y1TxFUj4gfvh_MheRQ8/edit

## Next acceptance
Recover edge list from original JMATH/MetaMath/Gopher Math design; pin hashes; replay in Wolfram and independent reference; only then draft scientific metric into NSF Pitch or IES prototype. No external proposal submitted.

Librarian rule: Missing ≠ False; claim ≠ receipt; receipt ≠ corroboration; corroboration ≠ truth.
