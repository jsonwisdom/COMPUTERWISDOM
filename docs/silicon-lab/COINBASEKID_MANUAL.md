# CoinBaseKid — Silicon Lab Manual v0.1

**Gotta be a kid to get ahead.**  
Computer Wisdom / Classes with Glasses · 30 November 2026  
Status: LEARNING MANUAL / DRAFT REVIEW / NO FINANCIAL AUTHORITY

## 1. Flip the stack

Start with a curious learner, not a wallet balance. CoinBaseKid is an unofficial, age-appropriate educational simulation about Coinbase and public blockchain technology; it is not Coinbase, an exchange account, a custody service, or a trading bot. Children do not need accounts, wallets, signatures, real money, or cryptocurrency. Adults can play too.

| Layer, top to bottom | Job |
| --- | --- |
| CoinBaseKid | Ask, predict, play, explain |
| Silicon Lab | Select a challenge and a read-only instrument |
| HEX64 | Represent and compare bytes, hashes, integers and evidence |
| Instruments | Observe, decode, replay, compare, falsify |
| Fixtures | Original captured data or explicitly synthetic copies |
| CI-FIRST Base Batches | Source-and-test receipts; enforce scope before promotion |
| Ethereum / Base | External public network observations, not user authorization |

The Coinbase brand and exchange, Ethereum L1, Base L2, native ETH, cbETH and cbBTC are separate concepts. cbETH represents wrapped staked ETH; cbBTC represents wrapped BTC. Token contract observations are not reserve attestations. Both networks use ETH for gas; native ETH is not an ERC-20 contract in this exercise.

## 2. The game

One to four learners; 15–30 minutes per round. A learner may also play alone with Silicon as a coach. No login required. In this manual the game is tabletop or chat-assisted; the buttons describe intended actions, not a deployed interface.

Round: PICK A FIXTURE → MAKE A PREDICTION → RUN OR READ AN INSTRUMENT → TRY TO BREAK THE CLAIM → EXPLAIN → RECORD A LEARNING RECEIPT.

Award one **nonredeemable knowledge point** each for a correct prediction, correct evidence reference, valid falsification attempt and accurately scoped explanation. Maximum four per round. An evidence-supported HOLD earns the same credit as an evidence-supported PASS. A guessed PASS earns no credit. No money, token rewards, wagers, market timing, purchase prompts, leaderboards based on wealth or paid progression.

Roles: KID asks and predicts; SILICON coaches and checks arithmetic; FIXTURE KEEPER preserves the original; REVIEWER decides whether the claim is supported. Rotate roles. The AI cannot certify authority or promote its own unsupported output.

## 3. Playable missions

| Mission | Challenge | Acceptance check |
| --- | --- | --- |
| 01 Network detective | Sort Ethereum, Base, ETH, cbETH and cbBTC | Identify L1, L2, native asset and two token types without conflating them |
| 02 Hex hunter | Locate the network chain ID and a 32-byte block hash | Ethereum = 1; Base = 8453; a 32-byte hash has 64 hex digits excluding 0x |
| 03 Decimal detective | Decode Base cbBTC raw supply 5033034237632 at eight decimals | 50330.34237632 cbBTC; not dollars, wallet balance or reserves |
| 04 Twin telescope | Compare two providers at the same captured block | Compare chain, block hash, state root, bytecode hash, symbol, decimals and supply |
| 05 Broken mirror | Change one digit of a copied token supply or chain ID | Detect divergence; never mutate the original; reject the changed copy |
| 06 Signature school | Compare historical Wallet2 PASS with A380 UNKNOWN | Explain why missing signature is not failure or proof; never request a real signature |
| 07 Receipt court | Distinguish archive hash, parsed RPC response and raw HTTP response | Archive PASS; semantic replay PASS; exact raw HTTP byte replay HOLD |
| 08 Big kid boss | Explain whether two agreeing endpoints prove Coinbase reserves | No; independent consensus and reserve backing remain HOLD |
| 09 Challenge the teacher | Ask another Silicon to test an AI claim | Evidence-backed verdict; no unsupported promotion |

Bonus: calculate 2^256 or compare Ethereum and Base cbBTC contract addresses. The same address string on two chains does not prove common state or authority. Use chain ID plus contract address as the identity key.

## 4. Instrument rack and fixture reach

| Instrument | Input | Output | Scope |
| --- | --- | --- | --- |
| Network telescope | Captured eth_chainId and finalized headers | Network ID, block hash, state root | Provider observation |
| Contract microscope | eth_getCode and eth_call | Code hash, symbol, decimals, totalSupply | Captured contract state |
| HEX64 byte scale | Original ZIP bytes | SHA-256 | Archive identity only |
| Twin provider comparator | Same-block responses | MATCH or DIVERGE | Agreement, not consensus |
| Signature replay | Existing EIP-191 batch | PASS / FAIL / UNKNOWN | Exact message/key check |
| Nonce laboratory | Existing synthetic EIP-712 replay tests | Duplicate rejection | Local single-host SQLite only |
| Silicon witness | Two original artifacts and separate decoder | Scoped review receipt | Unsigned AI review, not production witness |
| Raw-byte microscope | Original HTTP body bytes | Digest replay | HOLD: source bytes missing |

Fixture rules: OBSERVED_CAPTURE and SYNTHETIC_MUTATION are distinct lanes. Never rewrite originals. Each derivative records parent artifact hash, member path, transform, instrument version and expected verdict. Use integer arithmetic for raw token amounts. A fixture ID is chain + block hash + source artifact ID + member path; a hash identifies bytes, not legal or financial authority.

## 5. Source cabinet — current observed batch

Hosted run: [46460322333](https://github.com/jsonwisdom/COMPUTERWISDOM/actions/runs/46460322333), completed success. Source head: `2f414876458344e5facd57ff98e4f1b9c7eada05`. PR checkout: `a69b734277cc2d212e5a8133a893ad89c54cee22`.

| Network | Artifact | SHA-256 | Bytes |
| --- | --- | --- | ---: |
| Ethereum | [15397158618](https://github.com/jsonwisdom/COMPUTERWISDOM/actions/runs/46460322333/artifacts/15397158618) | 860be22cecb1124a092cafc8598a130cbbc2a4dc23eb17ff815ec769fc32fb33 | 89779 |
| Base | [15397594231](https://github.com/jsonwisdom/COMPUTERWISDOM/actions/runs/46460322333/artifacts/15397594231) | 8306964430002fb30831534520b8ee2bf8b5c175e96977d267bd17712ea973b8 | 13334 |

The locally retrieved archives matched these digests. Each contains evm-receipt.json and evm-rpc-trace.json. The separate AI witness receipt reports 48 captured RPC records replayed and 8 negative controls rejected. Its SHA-256 is `ca7084c3f55f25db9f83ebcb7156052da26b34ed2794a31b6c2b8807119f2915`; local decoder SHA-256 `cf4f5ea13c542d50feecaf2f1ba2277d9221d3a46801bbbd53e94aeefff5b3fb`. Neither local witness file nor decoder is published by this manual. The witness is unsigned and same-conversation, not an independent organization or enrolled production witness.

| Fixture | Chain | Block hex | Token | Raw totalSupply | Decimals |
| --- | ---: | --- | --- | ---: | ---: |
| ETH-CBETH | 1 | 0x194cd8e | cbETH | 393750601365061869784889 | 18 |
| ETH-CBBTC | 1 | 0x194cd8e | cbBTC | 5354944842586 | 8 |
| BASE-CBETH | 8453 | 0x3d5762c | cbETH | 98664516303777101183073 | 18 |
| BASE-CBBTC | 8453 | 0x3d5762c | cbBTC | 5033034237632 | 8 |

Historical snapshots, not current quotes. The artifacts are retained for 30 days, not permanent storage. Original HTTP bodies were not retained; 26/48 compact JSON re-encodings happened to match recorded body digests, which does not reconstruct all original bytes. No live RPC requery was done by the AI witness.

## 6. Older instruments stay distinct

- [Wallet2 EIP-191 CI replay](https://github.com/jsonwisdom/COMPUTERWISDOM/actions/runs/46459399624): one PASS, one UNKNOWN, seven negative controls. Does not meet the newer EIP-712 policy.
- [REPLAY 005 / 007 Base Batches](../../services/confucius-compute-wisdom/base-batches/README.md): separate EIP-712 candidate, seven gates, replay ledger, no live fund authority.
- [Acceptance witness](../../services/confucius-compute-wisdom/base-batches/acceptance-witness.README.md): no production witness enrolled; independent creator and acceptance block provenance open.
- [REPLAY 008 sealed source-and-test manifest](https://github.com/jsonwisdom/receipts-engine-v1/blob/69684daca3be4eb7cfa990cf5b521442c4a33143/sealed/COINBASEKID_REPLAY008_SEALED_MANIFEST.json): code-complete engineering handoff, governance pending, trust roots unenrolled, x402 HOLD.
- [Public recovery index](../../flywheel-connect/recovery-index.json): catalog only, not an identity certificate. Do not ask learners to use the live signing page.

## 7. Learning receipt

Record on paper or in a local scratch document; this template does not sign or transmit anything.

```json
{
  "schema": "coinbasekid.silicon-lab.learning-receipt.v1",
  "learner_alias": "KID",
  "mission": "03",
  "fixture_id": "BASE-CBBTC",
  "source_artifact_id": 15397594231,
  "prediction": "50330.34237632 cbBTC",
  "instrument": "integer decimal scale",
  "result": "PASS",
  "scope": "captured token total supply only",
  "knowledge_points": 4,
  "financial_value": 0,
  "authority_created": false
}
```

This is an illustrative synthetic learning receipt, not a newly executed student activity.

## 8. Open the Proof / Add Silicon

**Open the Proof** opens the original GitHub run or exact artifact. **Add Silicon** asks a separate replay instrument to verify bytes and falsify a bounded claim. **Play** starts the missions above. These are manual actions; a deployed application and buttons are not part of this file.

The next engineering mission is to add original HTTP response bytes to a new capture format, retain the original batch unchanged, and run a separate CI witness replay over those bytes. Add stable artifact retention only after explicit review. No wallet signing, private data, payment, x402, deployment, merge or promotion.

**Big kids do not get ahead by guessing. They get ahead by learning how to prove what they know — and how to say HOLD when they cannot.**

## 9. Mission 009 — Challenge the Teacher

Silicon is a laboratory subject, not the final authority. Pick a claim made by an AI, predict its status, retrieve the original evidence, verify it, and explain what is still unknown. Award the same knowledge points for evidence-supported HOLD as PASS.

**Demonstrated claim:** the baseline manual exists at commit `37dd6f7cbfec6c7c2afefb8a4671d0c62f17002a`, blob `a6cee73586308583a5d2f06c30de8b08e11049e5`. GitHub read-back confirmed one added file and 120 inserted lines. Human UI screenshot corroborated the commit and displayed 15/15 checks; the screenshot is a user observation, not an independent signed attestation. The earlier connector read listed nine successful PR-triggered workflows. These are different observation surfaces, not contradictory counts.

[Microsoft Silicon work order](MICROSOFT_SILICON_PROMPT.md) · [Button source / local launcher](mission-009.html). Open the HTML in a browser to generate and copy the prompt, then open Microsoft Copilot separately. The launcher sends nothing automatically, requires no wallet, and does not claim Microsoft has executed the work. GitHub source view does not execute HTML; this file is not deployed.

**Acceptance:** distinguish source assertion, observed fact, inference and HOLD; demand actual tool execution and a separate witness receipt. The second AI must be challenged too. No real-money rewards or authority.
