# CW023 — worker candidate (NOT DEPLOYED)

Read-only naming dependency and NVIDIA capability manifest. This is **not** NVIDIA skill execution: NeMo Retriever, RAG Eval and SkillEvaluator require compatible Python/service runtimes, so all remain HOLD.

## Dependency correction
- `jsonwisdom.com`: DNS; separate registrar, authoritative nameserver, Cloudflare and origin checks.
- `jaywisdom.eth`: Ethereum mainnet ENS registry and resolver checks.
- `jaywisdom.base.eth`: Basenames, an ENS-based Base name resolved with L1 and CCIP-Read dependencies. Not a Stacks BNS `.btc` name and not the discontinued Base Name Service.
- Shared wallet and gateway failure domains must not be counted as independent backups.

## Fail-closed acceptance
- No wallet signing, no secrets, no on-chain writes, no external network requests, no routing or DNS changes.
- Status remains HOLD even if the Worker responds HTTP 200.
- This artifact has no independent replay, live name-owner verification, or published recovery endpoint.
- Approval required for routing or deployment; keep the existing 80 Worker scripts unchanged until tests and human review.

## Test
`node audit/cw023/test.cjs` from repository root, then inspect script, bindings and Cloudflare deployment settings before publication.

NVIDIA catalog: https://github.com/NVIDIA/skills/tree/main/skills
