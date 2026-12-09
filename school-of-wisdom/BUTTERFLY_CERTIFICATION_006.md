# BUTTERFLY CERTIFICATION 006 — Educational Release Candidate

**Status:** Educational release candidate. Features frozen.  
**Namespace:** jaywisdom.base.eth (candidate label only)  
**Girls First. Seven Gray Babies. JOYSPACE. Super Secret Sister Syntax.**  
**CI FIRST · JASON FIRST · CP161 HOLD · AUTHORITY=false**  
**No merge. No deployment. No real secrets. No spending.**

## Source integrity
- Laboratory: `school-of-wisdom/shamir-comms-lab.html`
- Full source SHA-256: `cff3f52590286f27d021b81ba835af6cbe0e32e06619d890fea38441dbbc9787`
- Computed: `sha256sum school-of-wisdom/shamir-comms-lab.html`

## Published AES-GCM vector provenance
- Educational known-answer vector (not historical original, not recovered silicon).
- Key (hex): `000102030405060708090a0b0c0d0e0f101112131415161718191a1b1c1d1e1f`
- Nonce (hex): `000000000000000000000000`
- Plaintext: `ProjectButterfly`
- Expected ciphertext (hex): `5ecedab4d04ff7ff7ddcdd506a4afde0`
- Expected authentication tag (hex): `a14ff7d05ffdf1024ced715ea31ff615`
- Provenance: independently precomputed with Node.js `crypto.createCipheriv("aes-256-gcm")` and verified for exact match. Not claimed as NIST official vector or historical Golden Vector.

## HMAC key-custody assumptions
- Custody key is an ephemeral HMAC-SHA-256 key generated in-browser via `crypto.subtle.generateKey`.
- Key is not persisted, not exported for production use, and exists only for the session.
- Binding covers: share index, epoch, threshold, session identity, and share y-values.
- Assumption: browser Web Crypto implementation is trusted for the educational demonstration only. No independent HSM or external attestation.

## Exact test counts (verification suite structure)
- Forged share detection
- Replay protection
- Nonce collision rejection
- Cross-session substitution
- Administrative concentration
- Mesh partition availability
- AES-GCM exact KAT (CT + TAG match)
Total structured cases: 7. Failures preserved when asserted.

## Reproducible commands
```bash
# Source hash
sha256sum school-of-wisdom/shamir-comms-lab.html

# Independent mathematical check of published KAT (Node)
node -e '
const crypto=require("crypto");
const key=Buffer.from("000102030405060708090a0b0c0d0e0f101112131415161718191a1b1c1d1e1f","hex");
const nonce=Buffer.from("000000000000000000000000","hex");
const c=crypto.createCipheriv("aes-256-gcm",key,nonce);
const ct=Buffer.concat([c.update("ProjectButterfly"),c.final()]);
const tag=c.getAuthTag();
console.log(ct.toString("hex"));
console.log(tag.toString("hex"));
'
# Expected:
# 5ecedab4d04ff7ff7ddcdd506a4afde0
# a14ff7d05ffdf1024ced715ea31ff615
```

Browser regression (independent of self-reporting): open `shamir-comms-lab.html`, generate shares, execute KAT button, execute verification suite button, observe panels. Do not rely solely on internal PASS strings; compare displayed CT/TAG hex against published values above.

## Unresolved findings
- Historical Lady War Silicon RTL, SHAMIR-006, SHAMIR-015B and original Golden Vectors: **HOLD**. No authenticated originals with provenance located. Search continues concurrently. No fabricated provenance.
- Feature expansion remains frozen pending further independent verification.
- Browser Web Crypto and HMAC custody are educational only; not a production custody system.
- Mesh, partition, and availability results are simulated.

## Replay instructions
1. Clone the branch at the certification commit.
2. Verify source hash matches above.
3. Open the laboratory in a browser with Web Crypto support.
4. Run the published KAT and verification suite.
5. Confirm displayed ciphertext and tag match the published hex values.
6. Treat all outputs as synthetic educational results under CP161 HOLD.

**Disposition:** Self-contained educational release candidate packaged. Independent verification artifacts preserved. Recovery HOLD concurrent. No merge or deployment. Jason retains final authority.
