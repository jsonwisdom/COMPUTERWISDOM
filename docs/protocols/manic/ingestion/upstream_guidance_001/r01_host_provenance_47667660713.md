# R01 — Exact finding-aid URL routing and second-run byte replay

**Control state:** Draft PR #786, no merge, Cloudflare unchanged, production HOLD, authority_created=false.

## Government source address verification

NARA's public presidential-libraries directory lists the Obama Presidential Library website as `https://www.obamalibrary.gov/`. The Segment 4 finding aid is publicly accessible at `https://obamalibrary.archives.gov/digital-research-room/finding-aids/records-national-security-advisor-susan-rice-regarding-russian-1` and links to three PDFs under `/sites/default/files/2023-11/` using these exact names:
- Notes on Intel Product Provided in December 2016 (t148424790-463147-70724-2226840F).pdf
- FBI Product for PC Meeting (t148424790-463148-70724-2226840F).pdf
- NSC Staff Internal Update (t148424790-463144-70724-2226840F).pdf

NARA official site directory: https://www.archives.gov/presidential-libraries/visit/obama

## Independently replayed R01 network results

Workflow run: https://github.com/jsonwisdom/COMPUTERWISDOM/actions/runs/47667660713

Commit tested: `2f5479055ea6d71c26416c9d172451f00220959a`

Toolchain: independent `curl` client with `--max-redirs 0` (no redirects silently followed), DNS queries, `sha256sum` and Poppler `pdfinfo` on a separate GitHub-hosted runner execution. Three bounded matrix jobs and the existing synthetic evidence-boundary job all completed **success**. Recurring live acquisition job was **skipped**.

For **each of 463147, 463148, 463144**:
1. `obamalibrary.archives.gov` DNS CNAME response: `www.obamalibrary.gov`. Both hosts returned A and AAAA answers; addresses varied by runner.
2. Request to the *exact finding-aid link* returned **HTTP 302** with the `Location` URL `https://www.obamalibrary.gov/sites/default/files/2023-11/<identical percent-encoded filename>`. Requested pathname and redirected pathname matched exactly. A 302 has no source PDF body to hash.
3. Direct request to that `www.obamalibrary.gov` destination returned **HTTP 200**, `application/pdf`, parsed successfully, and was hashed again with a separate implementation.
4. The new SHA-256 matched the original Node 2026-12-06 run 47666917682 SHA-256 exactly.

| Target | Second-run bytes | Pages | Independent curl/sha256sum digest | Comparison |
| --- | ---: | ---: | --- | --- |
| 463147 | 236652 | 2 | `fa74f8947f05068281ece6a51a5f4c0a31419613d31532b9c5e92bc3166c562f` | MATCH |
| 463148 | 286414 | 3 | `38279085f523c4cbe6ea0b7a656c9e3ab5b90612a8c9b08acebbf7f050fd576d` | MATCH |
| 463144 | 236902 | 2 | `7b54da27ca4976af3c4b2cf095e1074e911c2a3681bd5c7ae98eb6cd4f76fab0` | MATCH |

## Gate accounting

- R01 **CLOSED for public URL routing/provenance to the NARA-named public PDFs**: exact finding-aid URL -> 302 exact-path target -> 200 from NARA's official alternate hostname, DNS CNAME documented.
- R02 **TECHNICAL_REPLAY_PASS 3/3**: different runner execution + curl + sha256sum matched earlier Node digests. **INDEPENDENT_HUMAN_OR_CUSTODIAN_AUTHENTICATION = 0/3**.
- R03 original PDF bytes: **NOT DURABLY RE-HOSTED**; manifest and this report are durable text in the draft-branch Git history. Original artifacts have 7-day retention and expire approximately 2026-12-13 15:26:36–15:26:40 UTC (see JSON manifest for individually verified times).
- New R01 text-receipt artifacts on this run also expire 2026-12-13 15:33:50–15:34:16 UTC.
- P4 page-level content findings: **PENDING**. These seven publicly accessible PDF pages are **not** the 2016 underlying classified records.
- G01–G05 **OPEN**, recovery **0/5**; timezone of the December 8, 2016 cutoff **OPEN**.

This does **not** establish that underlying withheld records were retrieved, the legitimacy of classification decisions, authenticity of any undisclosed government record, or the source of December 8 guidance. No production authority created.
