/**
 * CWaaS LIVE 060 — Computer Wisdom as a Service
 * Customer portal + real evidence pipeline.
 *
 * Reuses (does not duplicate):
 *   - cwaas-knowledge-recovery  (service binding KNOWLEDGE) — public source retrieval
 *   - cwaas-receipt-first-audit (service binding AUDIT)     — canonical audit offer + evidence standard
 *
 * No paid inference. No external model calls. All work is deterministic:
 * retrieval, byte counting, SHA-256 digesting, token overlap scoring.
 * A hash does not establish truth. Nothing is reported as successful unless it actually ran.
 */

const DEADLINE_MS = 60_000;
const MAX_SOURCES = 3;
const SRC_TIMEOUT_MS = 8_000;
const REC_TTL = 60 * 60 * 24 * 30;

const STOP = new Set(("a an the and or but if then than that this these those of to in on at by for with from as is are was were be been being " +
  "do does did doing have has had having i me my we our you your he she it its they them their not no yes can could should would will shall may might must " +
  "about into over under again more most some any all each few other such only own same so too very just now how what when where who whom why which " +
  "please need want make made get got give take use used using via per out up down off").split(" "));

function tokens(s) {
  const raw = String(s || "").toLowerCase().match(/[a-z0-9][a-z0-9._-]{2,}/g) || [];
  const seen = new Set();
  for (const t of raw) if (!STOP.has(t)) seen.add(t);
  return [...seen];
}

function hexOf(buf) {
  const b = new Uint8Array(buf);
  let s = "";
  for (let i = 0; i < b.length; i++) s += b[i].toString(16).padStart(2, "0");
  return s;
}

async function sha256Hex(input) {
  const bytes = typeof input === "string" ? new TextEncoder().encode(input) : input;
  return hexOf(await crypto.subtle.digest("SHA-256", bytes));
}

function byteLen(str) {
  return new TextEncoder().encode(str).length;
}

function canonical(obj) {
  return JSON.stringify(obj, Object.keys(obj).sort());
}

const SEC = {
  "content-type": "application/json; charset=utf-8",
  "cache-control": "no-store",
  "x-content-type-options": "nosniff",
  "referrer-policy": "no-referrer",
  "access-control-allow-origin": "*",
  "access-control-allow-headers": "content-type",
  "access-control-allow-methods": "GET, POST, HEAD, OPTIONS",
};

function json(data, status = 200, extra = {}) {
  return new Response(JSON.stringify(data, null, 2), { status, headers: { ...SEC, ...extra } });
}

async function getRec(env, id) {
  const raw = await env.EVIDENCE.get("req:" + id);
  return raw ? JSON.parse(raw) : null;
}

async function saveRec(env, rec) {
  rec.updated_at = new Date().toISOString();
  await env.EVIDENCE.put("req:" + rec.id, JSON.stringify(rec), { expirationTtl: REC_TTL });
}

/* ------------------------------------------------------------------ */
/* Real pipeline                                                       */
/* ------------------------------------------------------------------ */

async function runPipeline(env, rec, deadlineAt) {
  const t0 = Date.now();
  const steps = [];
  const sources = [];
  let deadlineMissed = false;
  let fatal = null;

  const step = async (name, status, detail) => {
    steps.push({ name, status, at_ms: Date.now() - t0, detail: detail === undefined ? null : detail });
    rec.steps = steps;
    await saveRec(env, rec);
  };

  const expired = () => Date.now() > deadlineAt;

  // --- 1. Arc index from the reused knowledge-recovery service -----------
  let arcs = [];
  try {
    const r = await env.KNOWLEDGE.fetch("https://knowledge.internal/arcs", {
      headers: { accept: "application/json" },
      signal: AbortSignal.timeout(SRC_TIMEOUT_MS),
    });
    if (!r.ok) throw new Error("arcs_http_" + r.status);
    const body = await r.json();
    arcs = Array.isArray(body.arcs) ? body.arcs : [];
    await step("knowledge_index", "OK", {
      service: "cwaas-knowledge-recovery",
      endpoint: "/arcs",
      http_status: r.status,
      arc_count: arcs.length,
      schema: body.schema || null,
    });
  } catch (e) {
    await step("knowledge_index", "FAILED", { service: "cwaas-knowledge-recovery", error: String(e.message || e) });
    fatal = "knowledge_index_unavailable";
  }

  // --- 2. Deterministic relevance selection ------------------------------
  const reqTokens = tokens(rec.request_text);
  let selected = [];
  let selectionMode = "relevance";
  if (arcs.length) {
    const scored = arcs.map((a) => {
      const hay = (a.id + " " + a.label + " " + (a.repository || "") + " " + (a.path || "")).toLowerCase();
      let score = 0;
      for (const t of reqTokens) if (hay.includes(t)) score++;
      return { arc: a, meta_score: score };
    });
    scored.sort((x, y) => (y.meta_score - x.meta_score) || String(x.arc.id).localeCompare(String(y.arc.id)));
    const top = scored.slice(0, MAX_SOURCES);
    if (top.every((s) => s.meta_score === 0)) selectionMode = "index_order_no_metadata_match";
    selected = top;
  }
  await step("source_selection", selected.length ? "OK" : "SKIPPED", {
    mode: selectionMode,
    request_term_count: reqTokens.length,
    candidates: arcs.length,
    selected: selected.map((s) => ({ id: s.arc.id, meta_score: s.meta_score })),
  });

  // --- 3. Real retrieval of source bytes --------------------------------
  if (selected.length && !expired()) {
    const results = await Promise.allSettled(
      selected.map(async (s) => {
        const r = await env.KNOWLEDGE.fetch("https://knowledge.internal/source?id=" + encodeURIComponent(s.arc.id), {
          headers: { accept: "application/json" },
          signal: AbortSignal.timeout(SRC_TIMEOUT_MS),
        });
        const body = await r.json().catch(() => ({}));
        if (!r.ok) throw new Error("source_http_" + r.status + (body.error ? ":" + body.error : ""));
        return { arc: s.arc, meta_score: s.meta_score, body };
      })
    );

    for (let i = 0; i < results.length; i++) {
      const res = results[i];
      const arc = selected[i].arc;
      if (res.status !== "fulfilled") {
        sources.push({
          arc_id: arc.id,
          label: arc.label,
          retrieved: false,
          error: String(res.reason && res.reason.message ? res.reason.message : res.reason),
        });
        continue;
      }
      const b = res.value.body;
      const content = typeof b.content === "string" ? b.content : "";
      const digest = await sha256Hex(content);
      const recomputedBytes = byteLen(content);
      const reportedBytes = typeof b.bytes === "number" ? b.bytes : null;
      const contentTokens = new Set(tokens(content));
      const matched = reqTokens.filter((t) => contentTokens.has(t));
      sources.push({
        arc_id: arc.id,
        label: arc.label,
        retrieved: true,
        source: b.source || null,
        provenance: b.provenance || null,
        reported_bytes: reportedBytes,
        recomputed_bytes: recomputedBytes,
        byte_length_consistent: reportedBytes === null ? null : reportedBytes === recomputedBytes,
        sha256: digest,
        line_count: content ? content.split("\n").length : 0,
        distinct_terms_in_source: contentTokens.size,
        matched_request_terms: matched,
        match_count: matched.length,
        meta_score: res.value.meta_score,
      });
    }

    const okCount = sources.filter((s) => s.retrieved).length;
    await step("source_retrieval", okCount ? "OK" : "FAILED", {
      attempted: selected.length,
      retrieved: okCount,
      failed: selected.length - okCount,
      total_bytes: sources.reduce((a, s) => a + (s.recomputed_bytes || 0), 0),
    });
  } else {
    await step("source_retrieval", "SKIPPED", { reason: expired() ? "deadline_exceeded" : "no_sources_selected" });
    if (expired()) deadlineMissed = true;
  }

  // --- 4. Digest verification (self-consistency of retrieved bytes) ------
  const retrieved = sources.filter((s) => s.retrieved);
  if (retrieved.length) {
    const consistent = retrieved.filter((s) => s.byte_length_consistent === true).length;
    const inconsistent = retrieved.filter((s) => s.byte_length_consistent === false).length;
    await step("digest_verification", inconsistent ? "PARTIAL" : "OK", {
      digests_computed: retrieved.length,
      byte_length_consistent: consistent,
      byte_length_inconsistent: inconsistent,
      note: "SHA-256 recomputed locally over retrieved bytes; a digest proves byte identity, not truth.",
    });
  } else {
    await step("digest_verification", "SKIPPED", { reason: "no_retrieved_bytes" });
  }

  // --- 5. Reused audit service liveness + byte digest --------------------
  let audit = null;
  if (!expired()) {
    try {
      const r = await env.AUDIT.fetch("https://audit.internal/", {
        headers: { accept: "text/html" },
        signal: AbortSignal.timeout(SRC_TIMEOUT_MS),
      });
      const body = await r.text();
      audit = {
        service: "cwaas-receipt-first-audit",
        http_status: r.status,
        bytes: byteLen(body),
        sha256: await sha256Hex(body),
        reachable: r.ok,
      };
      await step("audit_service_check", r.ok ? "OK" : "FAILED", audit);
    } catch (e) {
      audit = { service: "cwaas-receipt-first-audit", reachable: false, error: String(e.message || e) };
      await step("audit_service_check", "FAILED", audit);
    }
  } else {
    await step("audit_service_check", "SKIPPED", { reason: "deadline_exceeded" });
    deadlineMissed = true;
  }

  // --- 6. Findings ------------------------------------------------------
  const coveredTerms = new Set();
  for (const s of retrieved) for (const t of s.matched_request_terms) coveredTerms.add(t);
  const unresolvedTerms = reqTokens.filter((t) => !coveredTerms.has(t));

  const findings = {
    observed: [
      "Request text received and canonicalized by the portal.",
      "Request fingerprint computed as SHA-256 over canonical JSON {request_text, submitted_at, nonce}.",
      "Knowledge arc index read live from cwaas-knowledge-recovery (" + arcs.length + " arcs).",
      "Source retrieval attempted through the reused knowledge service; verified fields include only successfully retrieved byte hashes.",
      "cwaas-receipt-first-audit reached over a service binding (" + (audit && audit.reachable ? "HTTP " + audit.http_status : "unreachable") + ").",
    ],
    verified: retrieved.map(
      (s) => s.arc_id + ": " + s.recomputed_bytes + " bytes, SHA-256 " + s.sha256 + (s.byte_length_consistent === false ? " (BYTE LENGTH MISMATCH)" : "")
    ),
    unresolved: [
      unresolvedTerms.length
        ? unresolvedTerms.length + " request term(s) had no match in the retrieved public evidence: " + unresolvedTerms.slice(0, 24).join(", ")
        : "No unmatched request terms against retrieved evidence.",
      "A SHA-256 digest establishes byte identity only. It does not establish truth, ownership, or payment.",
      "No inference model was used. No claim is made beyond the retrieved bytes and computed digests.",
    ],
  };

  const totalBytes = retrieved.reduce((a, s) => a + (s.recomputed_bytes || 0), 0);
  const coverage = reqTokens.length ? Math.round((coveredTerms.size / reqTokens.length) * 1000) / 10 : 0;

  const summary =
    retrieved.length === 0
      ? "No public evidence bytes were retrieved. The request could not be grounded in recovered sources."
      : "Retrieved " + retrieved.length + " public evidence source(s) totalling " + totalBytes + " bytes and recomputed " +
        retrieved.length + " SHA-256 digest(s). " + coveredTerms.size + " of " + reqTokens.length +
        " request term(s) matched recovered evidence (" + coverage + "% term coverage). " +
        unresolvedTerms.length + " term(s) remain unresolved.";

  // --- 7. Finalize ------------------------------------------------------
  const completedAt = Date.now();
  const missed = deadlineMissed || completedAt > deadlineAt;

  rec.status = (missed || fatal || retrieved.length === 0 || sources.some(s => !s.retrieved) || (reqTokens.length > 0 && coveredTerms.size === 0)) ? "INCOMPLETE" : "COMPLETE";
  rec.completed_at = new Date(completedAt).toISOString();
  rec.elapsed_ms = completedAt - t0;
  rec.deadline_missed = missed;
  rec.incomplete_reason = missed ? "deadline_exceeded_60s" : fatal ? fatal : retrieved.length === 0 ? "no_evidence_bytes" : sources.some(s => !s.retrieved) ? "partial_source_failure" : (reqTokens.length > 0 && coveredTerms.size === 0) ? "no_relevant_evidence" : null;
  rec.summary = summary;
  rec.findings = findings;
  rec.sources = sources;
  rec.audit_service = audit;
  rec.coverage_percent = coverage;
  rec.total_evidence_bytes = totalBytes;

  rec.receipt = {
    schema: "cwaas-live-060/evidence-receipt/1",
    receipt_id: rec.id,
    issued_at: new Date(completedAt).toISOString(),
    authority: { principal: "Jason Wisdom", statement: "Jason authorizes this portal deployment and retains final authority." },
    status: rec.status,
    incomplete_reason: rec.incomplete_reason,
    request: {
      text: rec.request_text,
      submitted_at: rec.submitted_at,
      canonical_form: rec.canonical_form,
      nonce: rec.nonce,
      sha256_fingerprint: rec.fingerprint,
    },
    deadline: { window_seconds: 60, deadline_at: rec.deadline_at, completed_at: rec.completed_at, elapsed_ms: rec.elapsed_ms, deadline_missed: missed },
    execution: { steps: steps, engine: "deterministic-retrieval-and-digest", inference_used: false, paid_services_used: false },
    reused_services: [
      { name: "cwaas-knowledge-recovery", binding: "KNOWLEDGE", interface: "GET /arcs, GET /source?id=", mode: "service_binding" },
      { name: "cwaas-receipt-first-audit", binding: "AUDIT", interface: "GET /", mode: "service_binding" },
    ],
    evidence: { sources: sources, total_bytes: totalBytes, digests_computed: retrieved.length },
    findings: findings,
    summary: summary,
    limitations: [
      "A SHA-256 digest proves byte identity, not truth.",
      "Public source content is retrieved live and may change between runs; digests are of the bytes as retrieved at issued_at.",
      "No penetration test, legal opinion, forensic certification, or fraud determination is provided.",
    ],
  };

  await step("receipt_assembly", "OK", { receipt_schema: rec.receipt.schema, receipt_bytes: byteLen(JSON.stringify(rec.receipt)) });
  await saveRec(env, rec);
  return rec;
}

async function processRequest(env, id) {
  let rec;
  try {
    rec = await getRec(env, id);
    if (!rec) return;
    rec.status = "PROCESSING";
    rec.steps = [];
    await saveRec(env, rec);
    await runPipeline(env, rec, new Date(rec.deadline_at).getTime());
  } catch (e) {
    try {
      const r = rec || (await getRec(env, id));
      if (r) {
        r.status = "INCOMPLETE";
        r.incomplete_reason = "pipeline_error";
        r.error = String(e && e.message ? e.message : e);
        r.completed_at = new Date().toISOString();
        await saveRec(env, r);
      }
    } catch (_) {}
  }
}

/* ------------------------------------------------------------------ */
/* Portal                                                              */
/* ------------------------------------------------------------------ */

const PAGE = "<!doctype html><html lang=\"en\"><head><meta charset=\"utf-8\"><meta name=\"viewport\" content=\"width=device-width,initial-scale=1\"><title>CWaaS · Computer Wisdom</title>\n<style>*{box-sizing:border-box}body{background:radial-gradient(at top,#1b3953,#08121d 75%);color:#e8f5ff;font:16px/1.5 system-ui;margin:0;padding:35px 16px}main{max-width:730px;margin:auto}header{text-align:center}h1{font-size:clamp(30px,5vw,44px);margin:7px 0}small{color:#70e6d6;letter-spacing:3px}p{color:#adbfcd}.card{border:1px solid #3c5a70;background:#102336;border-radius:17px;padding:23px;margin:20px 0}textarea{width:100%;min-height:100px;background:#081827;color:white;border:1px solid #58718a;border-radius:9px;padding:13px;font:inherit}button{background:#70e6d6;border:0;border-radius:9px;color:#051a23;padding:13px 22px;font-size:15px;font-weight:800;cursor:pointer}button:disabled{opacity:.45}.wheel{width:206px;height:206px;position:relative;margin:20px auto}.wheel svg{width:100%;height:100%;transform:rotate(-90deg)}circle{fill:none;stroke-width:8}#progress{stroke:#70e6d6;stroke-dasharray:552.92;stroke-linecap:round}.track{stroke:#314b60}#seconds{font:300 65px system-ui;position:absolute;inset:45px 0;text-align:center}#state{text-align:center;color:#70e6d6}#detail{text-align:center}code{color:#70e6d6;overflow-wrap:anywhere}pre{background:#081827;padding:14px;border-radius:9px;white-space:pre-wrap;overflow-wrap:anywhere;max-height:360px;overflow:auto}a{color:#70e6d6}.hint{font-size:12px}</style></head><body><main><header><small>COMPUTERWISDOM · JASON WISDOM</small><h1>Get Shit Done Democracy</h1><p>Request → evidence → verified receipt. Not instantaneous. Accountable.</p></header>\n<section class=\"card\"><h2>Audit Machine 025</h2><label>Customer role <select id=\"role\"><option>Citizen</option><option>Congressional researcher</option><option>Journalist</option><option>Business researcher</option></select></label><p><label>Subject <input id=\"subject\" maxlength=\"300\"></label></p><div id=\"audits\" style=\"display:grid;grid-template-columns:repeat(auto-fit,minmax(140px,1fr));gap:8px\"></div><h3>Daily intelligence opportunities</h3><div id=\"news\">Live news feed not connected — no rankings fabricated.</div></section><script>(()=>{const labels=[\"Viral News\",\"Breaking News\",\"Contradictions\",\"Fact Check\",\"Timeline\",\"Congress\",\"White House\",\"Judiciary\",\"Federal Agencies\",\"State & County\",\"Follow the Money\",\"Federal Spending\",\"Government Contracts\",\"Corporate Filings\",\"Fraud Indicators\",\"Artificial Intelligence\",\"Cybersecurity\",\"Semiconductors\",\"Blockchain\",\"Data Integrity\",\"Burden of Proof\",\"Knowledge Gaps\",\"Risk Analysis\",\"Independent Opinion\",\"Full Spectrum Audit\"];for(const label of labels){const b=document.createElement('button');b.textContent=label;b.type='button';b.onclick=()=>{document.getElementById('request').value='Customer role: '+document.getElementById('role').value+'. Audit: '+label+'. Subject: '+(document.getElementById('subject').value||'Specify subject')+'. Provide evidence-supported analysis, alternative explanations and unresolved questions.'};document.getElementById('audits').append(b)}})();</script><section class=\"card\"><label for=\"request\">Your public-research request</label><textarea id=\"request\" maxlength=\"8000\" placeholder=\"What should Computer Wisdom investigate using existing public evidence?\"></textarea><p><button id=\"go\">GET SHIT DONE</button></p><p class=\"hint\">Do not submit sensitive information. No paid AI inference.</p></section>\n<section class=\"card\"><div class=\"wheel\"><svg viewBox=\"0 0 206 206\"><circle class=\"track\" cx=\"103\" cy=\"103\" r=\"88\"/><circle id=\"progress\" cx=\"103\" cy=\"103\" r=\"88\"/></svg><div id=\"seconds\">60</div></div><h2 id=\"state\">AWAITING REQUEST</h2><p id=\"detail\">The 60-second window begins only when the server accepts your request.</p></section>\n<section class=\"card\"><h3>Evidence &amp; result</h3><p>SHA-256 request fingerprint: <code id=\"hash\">Pending</code></p><p id=\"receipt\"></p><pre id=\"output\">No request submitted. Only actual processing steps are reported.</pre></section><p class=\"hint\">A hash verifies byte identity, not factual truth. <a href=\"https://knowledge.jsonwisdom.com\">Knowledge</a> · <a href=\"https://audit.jsonwisdom.com\">Audit</a></p></main>\n<script>\n(()=>{const el=id=>document.getElementById(id),go=el('go'),state=el('state'),detail=el('detail'),output=el('output');let job=null,deadline=0,timer=null,busy=false;function tick(){const left=Math.max(0,Math.ceil((deadline-Date.now())/1000));el('seconds').textContent=String(left);el('progress').style.strokeDashoffset=String(552.92*(1-left/60));if(left===0&&busy){state.textContent='60-SECOND DEADLINE';detail.textContent='Awaiting server status. Unfinished work must be classified INCOMPLETE.'}}async function poll(){try{const r=await fetch('/api/status/'+encodeURIComponent(job),{cache:'no-store'}),d=await r.json();if(!r.ok)throw Error(d.error||'status unavailable');output.textContent=JSON.stringify({status:d.status,summary:d.summary,steps:d.steps,sources:d.sources,findings:d.findings,incomplete_reason:d.incomplete_reason},null,2);state.textContent=d.status;detail.textContent=d.summary||('Steps: '+(d.steps||[]).length);if(['COMPLETE','INCOMPLETE','FAILED'].includes(d.status)){busy=false;clearInterval(timer);go.disabled=false;go.textContent='NEW REQUEST';if(d.receipt_available){const link=document.createElement('a');link.href='/api/receipt/'+encodeURIComponent(job);link.textContent='DOWNLOAD JSON RECEIPT';el('receipt').replaceChildren(link)}}}catch(e){state.textContent='STATUS CHECK FAILED';detail.textContent=String(e);if(Date.now()>=deadline){busy=false;go.disabled=false;clearInterval(timer)}}}go.onclick=async()=>{if(busy)return;const text=el('request').value.trim();if(text.length<8){detail.textContent='Enter at least 8 characters.';return}busy=true;go.disabled=true;state.textContent='SUBMITTING';el('receipt').replaceChildren();try{const r=await fetch('/api/request',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({text})}),d=await r.json();if(!r.ok)throw Error(d.error||'intake failed');job=d.id;deadline=Date.parse(d.deadline_at);el('hash').textContent=d.fingerprint;tick();clearInterval(timer);timer=setInterval(()=>{tick();poll()},1200);poll()}catch(e){busy=false;go.disabled=false;state.textContent='FAILED';detail.textContent=String(e)}}})();\n</script></body></html>";

/* ------------------------------------------------------------------ */
/* Router                                                              */
/* ------------------------------------------------------------------ */

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    const path = url.pathname;

    if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: SEC });

    if ((path === "/" || path === "/index.html") && (request.method === "GET" || request.method === "HEAD")) {
      return new Response(request.method === "HEAD" ? null : PAGE, {
        status: 200,
        headers: {
          "content-type": "text/html; charset=utf-8",
          "cache-control": "no-store",
          "x-content-type-options": "nosniff",
          "referrer-policy": "no-referrer",
          "content-security-policy":
            "default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; connect-src 'self'; img-src 'self' data:; base-uri 'none'; form-action 'none'; frame-ancestors 'none'",
        },
      });
    }

    if (path === "/health") {
      return json({
        ok: true,
        service: "cwaas-live-060",
        mode: "DETERMINISTIC_NO_INFERENCE",
        deadline_seconds: 60,
        bindings: {
          KNOWLEDGE: typeof env.KNOWLEDGE?.fetch === "function",
          AUDIT: typeof env.AUDIT?.fetch === "function",
          EVIDENCE: typeof env.EVIDENCE?.get === "function",
        },
        paid_services: false,
      });
    }

    if (path === "/api/request" && request.method === "POST") {
      let body;
      try {
        body = await request.json();
      } catch (_) {
        return json({ error: "invalid_json" }, 400);
      }
      const text = typeof body.text === "string" ? body.text.trim() : "";
      if (text.length < 8) return json({ error: "request_too_short", minimum_characters: 8 }, 400);
      if (text.length > 8000) return json({ error: "request_too_long", maximum_characters: 8000 }, 413);

      const id = crypto.randomUUID();
      const now = Date.now();
      const submitted_at = new Date(now).toISOString();
      const nonce = hexOf(crypto.getRandomValues(new Uint8Array(16)));
      const canonical_form = canonical({ request_text: text, submitted_at, nonce });
      const fingerprint = await sha256Hex(canonical_form);
      const deadline_at = new Date(now + DEADLINE_MS).toISOString();

      const rec = {
        id,
        status: "QUEUED",
        request_text: text,
        submitted_at,
        nonce,
        canonical_form,
        fingerprint,
        fingerprint_algorithm: "SHA-256 over canonical JSON {request_text, submitted_at, nonce}",
        deadline_at,
        deadline_ms: DEADLINE_MS,
        steps: [],
        created_at: submitted_at,
      };
      await saveRec(env, rec);
      await env.EVIDENCE.put("fp:" + fingerprint, id, { expirationTtl: REC_TTL });

      ctx.waitUntil(processRequest(env, id));

      return json(
        { id, fingerprint, submitted_at, deadline_at, status: "QUEUED", deadline_seconds: 60 },
        202,
        { location: "/api/status/" + id }
      );
    }

    if (path.startsWith("/api/status/") && request.method === "GET") {
      const id = decodeURIComponent(path.slice("/api/status/".length));
      const rec = await getRec(env, id);
      if (!rec) return json({ error: "not_found" }, 404);
      const overdue = !["COMPLETE","INCOMPLETE","FAILED"].includes(rec.status) && Date.now() >= new Date(rec.deadline_at).getTime();
      return json({
        id: rec.id,
        status: overdue ? "INCOMPLETE" : rec.status,
        submitted_at: rec.submitted_at,
        deadline_at: rec.deadline_at,
        completed_at: rec.completed_at || null,
        elapsed_ms: rec.elapsed_ms || null,
        deadline_missed: !!rec.deadline_missed,
        incomplete_reason: overdue ? "deadline_exceeded_processing_unfinished" : (rec.incomplete_reason || null),
        fingerprint: rec.fingerprint,
        steps: rec.steps || [],
        summary: rec.summary || null,
        findings: rec.findings || null,
        sources: rec.sources || [],
        coverage_percent: rec.coverage_percent ?? null,
        total_evidence_bytes: rec.total_evidence_bytes ?? null,
        receipt_available: !!rec.receipt,
      });
    }

    if (path.startsWith("/api/receipt/") && request.method === "GET") {
      const id = decodeURIComponent(path.slice("/api/receipt/".length));
      const rec = await getRec(env, id);
      if (!rec) return json({ error: "not_found" }, 404);
      if (!rec.receipt) {
        return json(
          { error: "receipt_not_issued", status: rec.status, incomplete_reason: rec.incomplete_reason || null },
          409
        );
      }
      return new Response(JSON.stringify(rec.receipt, null, 2), {
        status: 200,
        headers: {
          ...SEC,
          "content-type": "application/json; charset=utf-8",
          "content-disposition": 'attachment; filename="cwaas-receipt-' + rec.id + '.json"',
        },
      });
    }

    // Pre-publication diagnostic: runs the REAL pipeline synchronously and returns the real receipt.
    if (path === "/api/selftest" && request.method === "GET") {
      const text =
        url.searchParams.get("q") ||
        "Verify the continuity of the Computer Wisdom operating root and the Classes With Glasses curriculum against public evidence.";
      const id = "selftest-" + crypto.randomUUID();
      const now = Date.now();
      const submitted_at = new Date(now).toISOString();
      const nonce = hexOf(crypto.getRandomValues(new Uint8Array(16)));
      const canonical_form = canonical({ request_text: text, submitted_at, nonce });
      const fingerprint = await sha256Hex(canonical_form);
      const rec = {
        id,
        status: "PROCESSING",
        request_text: text,
        submitted_at,
        nonce,
        canonical_form,
        fingerprint,
        deadline_at: new Date(now + DEADLINE_MS).toISOString(),
        steps: [],
      };
      await saveRec(env, rec);
      const done = await runPipeline(env, rec, now + DEADLINE_MS);
      return json({
        selftest: true,
        status: done.status,
        elapsed_ms: done.elapsed_ms,
        deadline_missed: done.deadline_missed,
        incomplete_reason: done.incomplete_reason,
        fingerprint: done.fingerprint,
        steps: done.steps,
        sources: done.sources,
        audit_service: done.audit_service,
        summary: done.summary,
        receipt_sha256: await sha256Hex(JSON.stringify(done.receipt)),
      });
    }

    return json({ error: "not_found" }, 404);
  },
};
