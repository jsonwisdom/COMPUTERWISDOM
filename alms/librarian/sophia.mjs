import fs from 'node:fs';
import {evaluateObserver} from './observer-evaluation.mjs';
import {maxwellExperiment} from './maxwell-experiment.mjs';
import {informationExperiment} from './information.mjs';
import path from 'node:path';
import {performance} from 'node:perf_hooks';
import {analyze,checkpoint,sha256,searchReport} from './librarian.mjs';
import {wikiAtoms,globalPulse} from './wiki-atom.mjs';
export const parent='ebcea750514912c0858b1c2f49177ddf14f84b5c';
export const corpusPaths=['docs/PURPOSE.md','receipts/alms/ALMS_BASELINE_RECEIPT_V0_1.json','alms/ALMS_REPLAY_MEMORY_9_ROUTE_V0_1.md','docs/alms_fetch_spec_v1.md','alms/librarian/tests/librarian.test.mjs'];
export const researchPaths=[...corpusPaths,'docs/alms_receipt_index_v1.md','docs/base_mcp/plugins/joy_alms_plugin_v0_1.md','docs/protocols/manic/ALMS_REFERENCE_MAPPING_V1.md'];
export function ingest(root,manifest,{research=false}={}){
  const allowedPaths=research?researchPaths:corpusPaths;
  if(!Array.isArray(manifest)||manifest.length>allowedPaths.length) throw Error('Invalid bounded manifest');
  const rows=[];
  for(const m of manifest){
    if(m.access_scope!=='public'||m.consent_status!=='not_applicable') continue;
    if(!allowedPaths.includes(m.path)||m.source_revision!==parent) throw Error('Outside pinned corpus');
    const file=path.join(root,m.path);
    if(fs.realpathSync(file)!==path.resolve(file)) throw Error('Symlink denied');
    const bytes=fs.readFileSync(file);
    if(bytes.length>1024*1024||sha256(bytes)!==m.sha256) throw Error('Source bytes mismatch');
    const content=new TextDecoder('utf-8',{fatal:true,ignoreBOM:true}).decode(bytes);
    const source='https://github.com/jsonwisdom/COMPUTERWISDOM/blob/'+parent+'/'+m.path;
    rows.push({id:m.path,source,revision:parent,content,claimed_sha256:m.sha256,scope:'repository-document',disposition:'UNKNOWN',sophia:{
      source_revision:parent,jurisdiction:'not_applicable',validity_window:null,population_scope:'not_specified',denominator:null,access_scope:'public',consent_status:'not_applicable',disposition:'UNKNOWN',provenance:source,human_impact_note:'Not evaluated'
    }});
  }
  return rows;
}
export function view(report,q){
  const allowed=report.artifacts.filter(a=>a.sophia?.access_scope==='public'&&a.sophia?.consent_status==='not_applicable');
  const ids=new Set(allowed.map(a=>a.id));
  const matches=searchReport({...report,artifacts:allowed},q);
  const selected=new Set(matches.map(a=>a.id));
  return {authority:false,results:matches,flags:report.flags.filter(f=>f.ids.every(id=>ids.has(id))&&f.ids.some(id=>selected.has(id)))};
}
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export function dashboard(report){
  const atoms=wikiAtoms(report);
  const holds=report.flags.filter(f=>f.disposition==='HOLD'&&f.ids.every(id=>atoms.some(a=>a.id===id)));
  const safeJson=JSON.stringify({atoms,holds}).replace(/</g,'\\u003c').replace(/>/g,'\\u003e').replace(/&/g,'\\u0026');
  const original='https://github.com/jsonwisdom/COMPUTERWISDOM/blob/df984f842d7b0e2c82b9c53a7bead39edbe8b9a6/school-of-wisdom/leeloo-multipass.html';
  return String.raw`<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="light dark"><title>JOYSPACE · Sophia Wisdom · LeeLoo MULTI-PASS</title>
<style>
body{font:17px/1.5 system-ui;max-width:950px;margin:auto;padding:1rem}
header,.panel{border:1px solid #888;border-radius:12px;padding:1rem;margin:1rem 0}
button,input,select{font:inherit;padding:.55rem;max-width:100%}
button:focus-visible,input:focus-visible,select:focus-visible,a:focus-visible{outline:3px solid #d09d00;outline-offset:3px}
article{border-bottom:1px solid #aaa;padding:1rem 0;overflow-wrap:anywhere}
a{overflow-wrap:anywhere}
code{overflow-wrap:anywhere;font-size:.8em}#stage{font-weight:800}
.controls{display:flex;gap:.6rem;flex-wrap:wrap}main{display:grid;gap:.6rem}
small{display:block}.hidden,[hidden]{display:none!important}
@media(prefers-reduced-motion:no-preference){#game-state{animation:glow .5s ease-out}@keyframes glow{from{opacity:.4}to{opacity:1}}}button:focus-visible{outline:3px solid #e9b949;outline-offset:3px}</style></head><body>
<header><h1>🌻 Sophia Wisdom</h1><p>JOYSPACE · Global Pulse 003 · Local evidence viewer</p>
<p><strong>AUTHORITY=false · No automatic adjudication · No network transfer</strong></p>
<label for="language">Language / Idioma / भाषा / اللغة</label>
<select id="language"><option value="en">English</option><option value="es">Español</option><option value="hi">हिन्दी</option><option value="ar">العربية</option></select>
<p><a href="${esc(original)}">LeeLoo MULTI-PASS existing educational source (PR #791)</a></p></header>
<section class="panel" aria-label="LeeLoo guided review">
<h2>LeeLoo MULTI-PASS · Sophia Fold</h2>
<p id="counter" aria-live="polite"></p><h3 id="stage"></h3><p id="explain"></p>
<div id="choice" hidden><label><input id="consent" type="checkbox"> <span id="consent-label"></span></label></div>
<div class="controls"><button type="button" id="previous">Previous</button><button type="button" id="next">Next pass</button><button type="button" id="restart">Restart</button></div>
<p id="outcome" role="status" aria-live="polite"></p></section>
<section class="panel" aria-label="Voice of Wisdom"><h2>Voice of Wisdom · Sophia, LeeLoo, Ada</h2>
<p>Women lead the review: Sophia reflects, LeeLoo challenges, Ada verifies. All participants may contribute.</p>
<p>Speech recognition may send audio to your browser's speech provider. No background listening. This application does not store audio. Use typing instead at any time.</p>
<label><input type="checkbox" id="mic-consent"> Allow one speech recognition session</label>
<div class="controls"><button id="listen">Listen once</button><button id="stop-listen">Stop</button><button id="speak">Read current guidance aloud</button></div>
<label for="transcript">Editable command (next / previous / restart / search: words)</label>
<input id="transcript" autocomplete="off"><button id="apply-command">Confirm local command</button>
<p id="voice-status" role="status"></p><code id="voice-receipt"></code></section>
<section class="panel" aria-label="Experimental receipts"><h2>017 · Replayable synthetic experiments</h2><details><summary>Stationary and shifted holdout scores, particle classification and receipts</summary><pre>${JSON.stringify({stationary:evaluateObserver(),shifted:evaluateObserver(true),maxwell:maxwellExperiment()},null,2)}</pre></details><p>Dimensionless oscillator energy cannot be compared to physical reset joules. Sorting work is unmeasured.</p></section><section class="panel" aria-label="Wisdom dividend"><h2>Seven Gray Babies · Information laboratory</h2><label for="info-accuracy">Observer accuracy (%)</label><input id="info-accuracy" type="number" min="50" max="100" value="80"><label for="info-mode">Observation dependence</label><select id="info-mode"><option value="independent">Independent conditional errors</option><option value="shared">Identical shared observation</option></select><label for="info-order">Attribution order</label><select id="info-order"><option value="forward">ZERO to SIX</option><option value="reverse">SIX to ZERO</option></select><label for="info-common">Common flip probability (%)</label><input id="info-common" type="number" min="0" max="50" value="0"><label for="info-reliability">Seven conditional accuracies (%), optional comma-separated</label><input id="info-reliability" placeholder="80,80,80,80,80,80,20"><label for="info-cost">Seven acquisition costs (optional)</label><input id="info-cost" placeholder="1,1,1,1,1,1,1"><button id="info-run">Measure information</button><pre id="info-result" aria-live="polite"></pre><p>Synthetic joint distribution. Fair attribution averages marginal information across all permutations. Information is not proof of truth or human benefit.</p></section><section class="panel" aria-label="Fourth dimension"><h2>Joshua · Fourth Dimension</h2><p>1983: WarGames fiction. 1985: fictional laboratory epoch (Air Training Command era). 1993: AETC designation. Area 51: public aerospace history only. Maxwell's demon: information physics, not Maxwell AFB.</p><p><a href="https://github.com/jsonwisdom/COMPUTERWISDOM/blob/16bd292479b40a89e59d73017017bbf71a95ecda/docs/classes-with-glasses/golden-fleece/index.html">Inherited Golden Fleece: clocks and evidence</a></p><label for="fold-policy">Synthetic civilian resilience policy</label><select id="fold-policy"><option value="verify">Verify and coordinate</option><option value="wait">Wait for information</option></select><button id="fold-run">Compare timelines</button><label for="fold-time">Simulation time</label><input id="fold-time" type="range" min="0" max="8" value="0"><pre id="fold-result" aria-live="polite"></pre><p>Illustrative assumptions, not predictions. Binary uncertainty H(p) in bits; ideal erasure lower bound kBT ln 2 per bit, not measured hardware energy.</p></section><section class="panel" aria-label="Joshua adventure"><h2>LeeLoo Multipass · Joshua adventure</h2><p>Choose a world. Observe, challenge, decide. Assistance is voluntary and never penalized.</p><p><a href="https://github.com/jsonwisdom/COMPUTERWISDOM/blob/df984f842d7b0e2c82b9c53a7bead39edbe8b9a6/school-of-wisdom/leeloo-multipass.html">Inherited LeeLoo source</a></p><svg viewBox="0 0 600 320" width="100%" role="img" aria-label="Five worlds connected by a golden trail"><rect width="600" height="320" rx="20" fill="#182b46"/><path d="M90 80 Q300 10 510 80 Q560 170 450 245 Q300 310 150 245 Q30 180 90 80" fill="none" stroke="#f4c66b" stroke-width="5" stroke-dasharray="8 9"/><g font-size="17" text-anchor="middle" fill="white"><g transform="translate(90 80)"><circle r="46" fill="#355e92"/><rect x="-25" y="-25" width="50" height="35" rx="4" fill="#8fe3d0"/><path d="M-12 -17 L-20 -8 L-12 0 M12 -17 L20 -8 L12 0" stroke="#182b46" stroke-width="3" fill="none"/><text y="30">Ada</text></g><g transform="translate(300 55)"><circle r="43" fill="#6b528f"/><path d="M0 -32 Q28 -5 0 12 Q-28 -5 0 -32" fill="#e6eafa"/><circle cy="-8" r="7" fill="#579ac4"/><text y="31">Katherine</text></g><g transform="translate(510 80)"><circle r="46" fill="#875a49"/><path d="M-28 12 V-22 H28 V12 M-12 12 V-6 H12 V12" fill="#d9b79b" stroke="#f4c66b"/><text y="32">Grace</text></g><g transform="translate(450 245)"><circle r="46" fill="#35735f"/><path d="M0 12 V-30 M0 -8 Q-40 -40 -24 -2 Q-8 8 0 -8 M0 -8 Q40 -40 24 -2 Q8 8 0 -8" stroke="#b8e99d" fill="#b8e99d"/><text y="32">Emmy</text></g><g transform="translate(150 245)"><circle r="46" fill="#3b778b"/><path d="M0 10 V-20 M-20 10 H20 M-12 -28 Q-28 -14 -12 0 M12 -28 Q28 -14 12 0" fill="none" stroke="#d6f6ff" stroke-width="4"/><text y="32">Hedy</text></g><text x="300" y="160" font-size="23">LEELOO</text><text x="300" y="185" font-size="14">MULTIPASS</text></g></svg>
<div id="map-worlds" class="controls" aria-label="Adventure map controls"><button data-world="0">Ada</button><button data-world="1">Katherine</button><button data-world="2">Grace</button><button data-world="3">Emmy</button><button data-world="4">Hedy</button></div><label for="world">World</label><select id="world"><option value="0">Ada — Algorithm Lab</option><option value="1">Katherine — Space Mission</option><option value="2">Grace — Debugging Dungeon</option><option value="3">Emmy — Symmetry Garden</option><option value="4">Hedy — Signal Quest</option></select><button id="game-start">Enter world</button><button id="game-observe">Begin challenge</button><button id="game-hint">Ask a companion</button><button id="game-decide">Reflect and complete</button><p id="game-state" role="status"></p><p id="observe-guide"></p><label for="reflection">What did you learn? (private)</label><textarea id="reflection" maxlength="500"></textarea><p id="game-hint-text"></p><p id="game-progress" aria-live="polite"></p></section>
<section class="panel" aria-label="Women of Wisdom"><h2>Women of Wisdom · Applied mathematics</h2>
<label for="lesson">Choose an educator-inspired exercise</label><select id="lesson"><option value="0">Ada Lovelace — algorithm</option><option value="1">Katherine Johnson — verification</option><option value="2">Grace Hopper — debugging</option><option value="3">Emmy Noether — invariant</option><option value="4">Hedy Lamarr — communications</option></select>
<label for="lesson-seed">Seed</label><input id="lesson-seed" value="1" inputmode="numeric"><button id="lesson-new">New adaptive challenge</button><p id="lesson-question"></p><label for="counterexample">Your counterexample or challenge (private, not automatically judged)</label><textarea id="counterexample" maxlength="1000"></textarea><button id="challenge-save">Hold for local review</button><p id="challenge-status" role="status"></p><button id="answer-from-transcript">Use edited voice transcript as answer</button><label for="lesson-answer">Your numeric answer</label><input id="lesson-answer" inputmode="numeric"><button id="lesson-check">Check reasoning</button><button id="lesson-speak">Read exercise aloud</button><p id="lesson-feedback" role="status"></p><p id="lesson-score" aria-live="polite"></p><p id="lesson-source"></p><small>Original educational exercises inspired by these women, not their quotations. Scores are local practice results, not validated learning gains.</small></section>
<section class="panel" aria-label="Seven Gray Babies"><h2>Jason's Seven Gray Babies · review corridor</h2><p>Recovered role labels; original executable custody unresolved. Local observations only, never authorization.</p><div id="companions" class="controls" aria-label="Choose companion"><button data-gray="0">ZERO</button><button data-gray="1">ONE</button><button data-gray="2">TWO</button><button data-gray="3">THREE</button><button data-gray="4">FOUR</button><button data-gray="5">FIVE</button><button data-gray="6">SIX</button></div><p id="companion-help" role="status"></p><button id="gray-review">Review visible evidence</button><div id="gray-results" role="status"></div></section>
<section class="panel"><h2 id="evidence-label">Public evidence pointers</h2>
<label for="query">Search public evidence by name or source</label>
<input id="query" type="search" autocomplete="off"><p id="count" aria-live="polite"></p>
<main id="evidence"></main></section>
<section class="panel"><h2>HOLD · Human review</h2><p id="hold-count"></p><div id="holds"></div></section>
<p>Source bodies and identifying records are not embedded here. This is a local demonstration, not a public publishing channel.</p>
<script type="application/json" id="initial">${safeJson}</script>
<script>
'use strict';
const payload=JSON.parse(document.querySelector('#initial').textContent);
const translations={
en:{steps:['OBSERVE','FOLD','CHALLENGE','CHOOSE','RADIATE'],details:['Inspect source pointers; hashes are not proof of truth.','Consider uncertainty, dignity and personal boundaries.','Compare differing evidence without equating different populations.','Choose whether to simulate a voluntary contribution.','Reflection complete. No information has been sent.'],consent:'Authorize this local rehearsal only',nothing:'Knowledge retained privately. No information transmitted.',selected:'Local rehearsal selected. External attestation and human review are still required. No information transmitted.',records:'Public evidence pointers',search:'Search public evidence by name or source',count:' visible public records',hold:'HOLD flags awaiting human review',prev:'Previous',next:'Next pass',restart:'Restart',language:'Language'},
es:{steps:['OBSERVAR','REFLEXIONAR','CUESTIONAR','ELEGIR','COMPARTIR (SIMULACIÓN)'],details:['Inspeccione las fuentes; los hashes no demuestran la verdad.','Considere la incertidumbre, la dignidad y la privacidad.','Compare pruebas sin equiparar distintas poblaciones.','Elija si desea simular una contribución voluntaria.','Reflexión terminada. No se envió información.'],consent:'Autorizar solo esta simulación local',nothing:'Conocimiento privado. No se transmitió información.',selected:'Simulación seleccionada. Falta verificación independiente y revisión humana. Nada transmitido.',records:'Fuentes públicas',search:'Buscar fuentes públicas',count:' registros públicos visibles',hold:'Alertas HOLD para revisión humana',prev:'Anterior',next:'Siguiente paso',restart:'Reiniciar',language:'Idioma'},
hi:{steps:['अवलोकन','चिंतन','परीक्षण','चयन','प्रसार (डेमो)'],details:['स्रोत देखें; हैश सत्य का प्रमाण नहीं है।','अनिश्चितता, गरिमा और निजता पर विचार करें।','अलग आबादी के प्रमाणों को एक जैसा न मानें।','केवल स्थानीय अभ्यास की अनुमति चुनें।','अभ्यास पूरा। कोई जानकारी भेजी नहीं गई।'],consent:'केवल स्थानीय अभ्यास की अनुमति',nothing:'ज्ञान निजी रहा। कुछ भेजा नहीं गया।',selected:'स्थानीय अभ्यास चुना गया। स्वतंत्र पुष्टि और मानवीय समीक्षा आवश्यक है। कुछ नहीं भेजा गया।',records:'सार्वजनिक स्रोत',search:'सार्वजनिक स्रोत खोजें',count:' दृश्य सार्वजनिक रिकॉर्ड',hold:'मानवीय समीक्षा हेतु HOLD संकेत',prev:'पिछला',next:'अगला चरण',restart:'फिर शुरू',language:'भाषा'},
ar:{steps:['ملاحظة','تأمل','اختبار','اختيار','مشاركة افتراضية'],details:['افحص المصادر؛ البصمات الرقمية لا تثبت الحقيقة.','راع عدم اليقين والكرامة والخصوصية.','لا تساو بين أدلة تخص فئات مختلفة.','اختر السماح بمحاكاة محلية فقط.','انتهى التأمل. لم تُرسل أي معلومات.'],consent:'أسمح بهذه المحاكاة المحلية فقط',nothing:'بقيت المعرفة خاصة. لم تُرسل معلومات.',selected:'اختيرت محاكاة محلية. يلزم تحقق مستقل ومراجعة بشرية. لم تُرسل معلومات.',records:'مصادر الأدلة العامة',search:'ابحث في المصادر العامة',count:' سجلات عامة مرئية',hold:'إشارات HOLD بانتظار مراجعة بشرية',prev:'السابق',next:'المرحلة التالية',restart:'إعادة البدء',language:'اللغة'}
};
const $=q=>document.querySelector(q);
let pass=0,permission=false;
function draw(){
 const locale=$('#language').value,t=translations[locale];
 document.documentElement.lang=locale;document.documentElement.dir=locale==='ar'?'rtl':'ltr';
 $('#counter').textContent=(pass+1)+' / 5';
 $('#stage').textContent=t.steps[pass];$('#explain').textContent=t.details[pass];
 $('#choice').hidden=pass!==3;
 $('#consent-label').textContent=t.consent;
 $('#consent').checked=permission;
 $('#previous').disabled=pass===0;$('#next').disabled=pass===4;
 $('#previous').textContent=t.prev;$('#next').textContent=t.next;$('#restart').textContent=t.restart;
 $('#evidence-label').textContent=t.records;$('label[for=query]').textContent=t.search;
 $('#hold-count').textContent=payload.holds.length+' '+t.hold;
 $('#outcome').textContent=pass===4?(permission?t.selected:t.nothing):'';
 renderResults();
}
function renderResults(){
 const locale=$('#language').value,q=$('#query').value.toLocaleLowerCase();
 const rows=payload.atoms.filter(a=>(a.id+' '+a.P.source+' '+a.U.status).toLocaleLowerCase().includes(q));
 const area=$('#evidence');area.replaceChildren();
 rows.forEach(a=>{
  const article=document.createElement('article');
  const title=document.createElement('h3');title.textContent=a.id;
  const link=document.createElement('a');const url=new URL(a.P.source,'https://invalid.example/');
  const trusted=url.protocol==='https:'&&url.hostname==='github.com'&&url.pathname.startsWith('/jsonwisdom/COMPUTERWISDOM/blob/');
  if(trusted)link.href=url.href;
  link.textContent=(trusted?'Pinned source · ':'Source pointer (not linked) · ')+a.P.revision;
  link.rel='noopener noreferrer';link.target='_blank';
  const status=document.createElement('p');status.textContent='Uncertainty: '+a.U.status+' · '+a.P.integrity;
  const hash=document.createElement('code');hash.textContent='SHA-256: '+a.K.sha256;
  article.append(title,link,status,hash);area.append(article);
 });
 $('#count').textContent=rows.length+translations[locale].count;
 const holds=$('#holds');holds.replaceChildren();
 payload.holds.forEach(f=>{const p=document.createElement('p');p.textContent=f.kind+' · HOLD · '+f.ids.join(', ');holds.append(p)});
}
$('#next').addEventListener('click',()=>{if(pass<4){pass++;draw()}});
$('#previous').addEventListener('click',()=>{if(pass>0){pass--;draw()}});
$('#restart').addEventListener('click',()=>{pass=0;permission=false;$('#query').value='';draw()});
$('#consent').addEventListener('change',e=>{permission=e.target.checked});
$('#language').addEventListener('change',draw);
$('#query').addEventListener('input',renderResults);
let recognition=null, generation=0;
const voiceStatus=m=>$('#voice-status').textContent=m;
function stopVoice(){generation++;if(recognition){try{recognition.abort()}catch{} recognition=null;}$('#mic-consent').checked=false;}
$('#mic-consent').addEventListener('change',()=>{if(!$('#mic-consent').checked)stopVoice()});
$('#stop-listen').addEventListener('click',stopVoice);
$('#restart').addEventListener('click',()=>{stopVoice();$('#transcript').value='';$('#voice-receipt').textContent='';});
window.addEventListener('pagehide',stopVoice);
document.addEventListener('visibilitychange',()=>{if(document.hidden)stopVoice()});
$('#listen').addEventListener('click',()=>{
 if(!$('#mic-consent').checked||recognition){voiceStatus('Explicit consent required; one session only.');return}
 const R=window.SpeechRecognition||window.webkitSpeechRecognition;
 if(!R){stopVoice();voiceStatus('Speech unavailable; type a command.');return}
 const token=++generation;
 try{
 const rec=new R();recognition=rec;rec.continuous=false;rec.interimResults=false;rec.lang=({en:'en-US',es:'es-ES',hi:'hi-IN',ar:'ar-SA'})[$('#language').value];
 rec.onresult=e=>{if(token===generation&&$('#mic-consent').checked)$('#transcript').value=e.results[0][0].transcript};
 rec.onend=()=>{if(token===generation)stopVoice()};
 rec.onerror=()=>{if(token===generation){stopVoice();voiceStatus('Speech failed; type instead.')}};
 rec.start();voiceStatus('Listening once. Stop at any time.');
 }catch{stopVoice();voiceStatus('Speech unavailable; type instead.')}
});
$('#speak').addEventListener('click',()=>{
 if(!window.speechSynthesis||!window.SpeechSynthesisUtterance){voiceStatus('Spoken guidance unavailable.');return}
 speechSynthesis.cancel();const u=new SpeechSynthesisUtterance($('#explain').textContent);u.lang=$('#language').value;speechSynthesis.speak(u);
});
$('#apply-command').addEventListener('click',async()=>{
 const raw=$('#transcript').value.trim();
 const aliases={next:'next',previous:'previous',restart:'restart',review:'gray-review',enter:'game-start',begin:'game-observe',fold:'fold-run',hint:'game-hint',complete:'game-decide','revisar':'gray-review','समीक्षा':'gray-review','مراجعة':'gray-review','siguiente':'next','anterior':'previous','reiniciar':'restart','अगला':'next','पिछला':'previous','التالي':'next','السابق':'previous'};
 const cmd=Object.hasOwn(aliases,raw.toLowerCase())?aliases[raw.toLowerCase()]:null;
 if(!cmd&&!/^search: .{1,200}$/i.test(raw)){voiceStatus('Unsupported command. No action taken.');return}
 if(!crypto.subtle){voiceStatus('Hashing unavailable. No command executed.');return}
 const receipt=JSON.stringify({version:'HEX64_LOCAL_COMMAND_005',command:raw,authority:false});
 const digest=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(receipt));
 if(cmd)$('#'+cmd).click();else{$('#query').value=raw.slice(8);renderResults()}
 $('#voice-receipt').textContent=Array.from(new Uint8Array(digest),b=>b.toString(16).padStart(2,'0')).join('');
 voiceStatus('Confirmed local command; SHA-256 receipt, no publication.');
});
const lessons=[
 ['Ada Lovelace','Start at 2. Repeat multiply by 2 then add 1, three times. What is the result?',23,'2 → 5 → 11 → 23. Order matters.','docs/PURPOSE.md'],
 ['Katherine Johnson','A vehicle travels 12 km each minute for 7 minutes. How many km?',84,'12 × 7 = 84. Check units before accepting the result.','docs/alms_fetch_spec_v1.md'],
 ['Grace Hopper','An array has 5 elements indexed from zero. What is the last valid index?',4,'Indices run from 0 through 4. Test the boundary.','alms/librarian/tests/librarian.test.mjs'],
 ['Emmy Noether','Transfer 3 units from a balance of 8 to a balance of 5. What is the combined balance afterward?',13,'5 + 8 = 13. The total is invariant under this transfer; this is a simple analogy, not Noether’s theorem.','alms/ALMS_REPLAY_MEMORY_9_ROUTE_V0_1.md'],
 ['Hedy Lamarr','A toy hopping schedule cycles through 4 distinct channels twice. How many channel visits?',8,'4 × 2 = 8. This counts visits, not security or radio performance.','docs/PURPOSE.md']
];
let attempts=0,correct=0;const first=new Set();let firstCorrect=0;
let variant=null,serial=0,level=1;
const words={
en:['Start at {a}. Repeat ×2 +1, {b} times. Result?','Travel {a} km/min for {b} min. Distance in km?','Array of {a} elements, zero indexed. Last index?','Transfer {b} units from {a} to {c}. Combined balance?','Cycle through {a} channels {b} times. Visits?','Correct. ','Try again. '],
es:['Empieza en {a}. Repite ×2 +1, {b} veces. ¿Resultado?','Viaja {a} km/min durante {b} min. ¿Distancia en km?','Arreglo de {a} elementos desde cero. ¿Último índice?','Transfiere {b} unidades de {a} a {c}. ¿Saldo total?','Recorre {a} canales {b} veces. ¿Visitas?','Correcto. ','Intenta otra vez. '],
hi:['{a} से शुरू करें। ×2 +1 को {b} बार दोहराएँ। परिणाम?','{a} किमी/मिनट से {b} मिनट चलें। दूरी किमी में?','शून्य से शुरू होने वाले {a} तत्वों का अंतिम सूचकांक?','{a} से {c} में {b} इकाइयाँ भेजें। कुल शेष?','{a} चैनलों के {b} चक्र। कुल यात्राएँ?','सही। ','फिर प्रयास करें। '],
ar:['ابدأ من {a}. كرر ×2 +1 عدد {b} مرات. الناتج؟','سر بسرعة {a} كم/دقيقة لمدة {b} دقائق. المسافة بالكيلومتر؟','مصفوفة من {a} عناصر تبدأ من الصفر. آخر فهرس؟','انقل {b} وحدات من {a} إلى {c}. الرصيد الكلي؟','مر عبر {a} قنوات {b} مرات. عدد الزيارات؟','صحيح. ','حاول مجدداً. ']
};
function makeVariant(i,seed,difficulty,n){
 let x=(seed^Math.imul(n+1,2654435761)^Math.imul(i+1,2246822519))>>>0;
 x=(Math.imul(x,1664525)+1013904223)>>>0;
 const a=2+x%(5*difficulty),b=2+(x>>>8)%Math.min(5,difficulty+2),c=3+(x>>>16)%10;
 const values=[(a+1)*2**b-1,a*b,a-1,a+c,a*b];
 const explanations=[(a+1)+' × 2^'+b+' − 1 = '+values[0],a+' × '+b+' = '+values[1],a+' − 1 = '+values[2],a+' + '+c+' = '+values[3],a+' × '+b+' = '+values[4]];
 return {i,a,b:i===3?Math.min(a,b):b,c,answer:values[i],explanation:explanations[i],key:[i,seed,difficulty,n].join(':')};
}
function question(v){return words[$('#language').value][v.i].replace(/\{([abc])\}/g,(_,k)=>v[k])}
$('#lesson-new').addEventListener('click',()=>{
 const raw=$('#lesson-seed').value.trim();if(!/^\d{1,10}$/.test(raw)||Number(raw)>4294967295){$('#lesson-feedback').textContent='Seed: 0–4294967295';return}
 variant=makeVariant(Number($('#lesson').value),Number(raw),level,serial++);showLesson();
});
$('#language').addEventListener('change',()=>{if(variant)$('#lesson-question').textContent=question(variant)});
$('#answer-from-transcript').addEventListener('click',()=>{$('#lesson-answer').value=$('#transcript').value});
$('#challenge-save').addEventListener('click',()=>{$('#challenge-status').textContent=$('#counterexample').value.trim()?'HOLD — local learner challenge; not adjudicated or shared.':'No challenge entered.'});

function showLesson(){
 const l=lessons[Number($('#lesson').value)];$('#lesson-question').textContent=variant?question(variant):l[1];$('#lesson-answer').value='';$('#lesson-feedback').textContent='';
 const a=payload.atoms.find(x=>x.id===l[4]);$('#lesson-source').replaceChildren();
 if(a){const link=document.createElement('a');link.href=a.P.source;link.textContent='Related ALMS verification practice (not historical source): '+a.id;$('#lesson-source').append(link);}
}
$('#lesson').addEventListener('change',()=>{variant=null;showLesson()});
$('#lesson-check').addEventListener('click',()=>{
 const i=Number($('#lesson').value),l=lessons[i],raw=$('#lesson-answer').value.trim();
 if(!/^[0-9]+$/.test(raw)){$('#lesson-feedback').textContent='Enter a whole number.';return}
 const ok=Number(raw)===(variant?variant.answer:l[2]);gameAnswer(ok);attempts++;correct+=Number(ok);
 const key=variant?variant.key:i;if(!first.has(key)){first.add(key);firstCorrect+=Number(ok);level=Math.max(1,Math.min(5,level+(ok?1:-1)))}
 $('#lesson-feedback').textContent=variant?words[$('#language').value][ok?5:6]+variant.explanation:(ok?'Correct. ':'Try again. ')+l[3];
 $('#lesson-score').textContent='Attempts: '+attempts+' · Correct: '+correct+' · First attempts correct: '+firstCorrect+'/'+first.size;
});
$('#lesson-speak').addEventListener('click',()=>{if(window.speechSynthesis&&window.SpeechSynthesisUtterance){speechSynthesis.cancel();const u=new SpeechSynthesisUtterance($('#lesson-question').textContent);u.lang=variant?$('#language').value:'en';speechSynthesis.speak(u)}});
$('#restart').addEventListener('click',()=>{attempts=correct=firstCorrect=0;first.clear();variant=null;serial=0;level=1;$('#counterexample').value='';$('#challenge-status').textContent='';$('#lesson-score').textContent='';showLesson();if(window.speechSynthesis)speechSynthesis.cancel()});
const grayLabels=['ZERO — TIME','ONE — INSTITUTIONAL IDENTITY','TWO — CONTRACT IDENTITY','THREE — EVIDENCE','FOUR — REPLAY PROTECTION','FIVE — AUTHORIZATION','SIX — PROVENANCE'];
function grayReview(){
 const rows=payload.atoms;
 const observations=[
 ['HOLD',0,'No independently verified observation clock'],
 ['HOLD',0,'Institutional identity not independently authenticated'],
 ['HOLD',0,'Contract identity not established by document pointers'],
 ['OBSERVED',rows.filter(a=>/^[a-f0-9]{64}$/.test(a.K.sha256)).length,'SHA-256 pointers present; not proof of truth'],
 ['HOLD',0,'No original replay instrument or independent anchor'],
 ['HOLD',0,'No execution authority; local consent is not authorization'],
 ['OBSERVED',rows.filter(a=>a.P.source&&a.P.revision).length,'Source and revision pointers present; custody not authenticated']
 ];
 const area=$('#gray-results');area.replaceChildren();
 observations.forEach((o,i)=>{const p=document.createElement('p');p.textContent=grayLabels[i]+' · '+o[0]+' · '+o[1]+' · '+o[2];area.append(p)});
}
$('#gray-review').addEventListener('click',grayReview);
$('#restart').addEventListener('click',()=>$('#gray-results').replaceChildren());
// LeeLoo PR791 pinned source: challengeKey and sticky assistance semantics.
function challengeKey(mi,pi){return mi+"-"+pi;}
const assistanceHistory=new Set();
const completedWorlds=new Map();
let game=null;
function gameDraw(){
 $('#game-state').textContent=game?['OBSERVE','CHALLENGE','DECIDE'][game.pass]+' · '+(game.assisted?'Assisted':'Independent'):'Choose a world';
 $('#game-progress').textContent='Worlds completed: '+completedWorlds.size+'/5 · Independent: '+[...completedWorlds.values()].filter(v=>!v).length;
}
$('#game-start').addEventListener('click',()=>{
 const world=Number($('#world').value);$('#lesson').value=String(world);$('#lesson').dispatchEvent(new Event('change'));
 $('#lesson-new').click();if(!variant)return;
 game={world,pass:0,key:challengeKey(world,variant.key),variantKey:variant.key,assisted:false,correct:false};
 $('#game-hint-text').textContent='';$('#reflection').value='';$('#observe-guide').textContent=['Identify the starting value and repeated operation.','Identify the rate and time units.','Inspect the array length and indexing rule.','Identify what changes and what stays constant.','Identify channels and cycles.'][world];gameDraw();
});
$('#game-observe').addEventListener('click',()=>{if(game&&game.pass===0){game.pass=1;gameDraw()}});
$('#map-worlds').addEventListener('click',e=>{if(e.target.dataset.world!==undefined){$('#world').value=e.target.dataset.world;$('#game-start').click()}});
$('#companions').addEventListener('click',e=>{if(e.target.dataset.gray===undefined)return;const i=Number(e.target.dataset.gray);$('#companion-help').textContent=['ZERO: What time or sequence does the claim depend on?','ONE: Who issued the source?','TWO: What exact rule or contract applies?','THREE: What evidence supports the answer?','FOUR: Can you reproduce the result?','FIVE: Who has permission to act?','SIX: Where did the evidence originate?'][i];if(game&&game.pass<2){assistanceHistory.add(game.key);game.assisted=true;gameDraw()}});
function gameAnswer(ok){
 if(!game||game.pass!==1||!variant||variant.key!==game.variantKey)return;
 if(ok){game.correct=true;game.pass=2;gameDraw()}
}
$('#game-hint').addEventListener('click',()=>{
 if(!game||game.pass!==1)return;
 assistanceHistory.add(game.key);game.assisted=true;grayReview();
 $('#game-hint-text').textContent=['Ada: repeat the operation in order.','Katherine: multiply rate by time.','Grace: subtract one from length.','Emmy: add the original balances.','Hedy: multiply channels by cycles.'][game.world];gameDraw();
});
$('#game-decide').addEventListener('click',()=>{
 if(!game||game.pass!==2||!game.correct||!variant||variant.key!==game.variantKey)return;
 if(!$('#reflection').value.trim()){$('#game-state').textContent='DECIDE · Add your reflection first.';return}
 if(!completedWorlds.has(game.world))completedWorlds.set(game.world,assistanceHistory.has(game.key));
 game=null;$('#reflection').value='';gameDraw();$('#game-state').textContent='Reflection recorded locally. Choose another world.';
});
$('#restart').addEventListener('click',()=>{game=null;$('#reflection').value='';$('#companion-help').textContent='';$('#observe-guide').textContent='';completedWorlds.clear();assistanceHistory.clear();$('#game-hint-text').textContent='';gameDraw()});
// Bounded educational model. Reuse classroom seed and existing local command path.
let fold=null;
function entropy(p){return p===0||p===1?0:-p*Math.log2(p)-(1-p)*Math.log2(1-p)}
function timeline(seed,verify){
 let x=seed>>>0,uncertainty=50,service=100,erased=0;const rows=[];
 for(let t=0;t<=8;t++){
 if(t){x=(Math.imul(x,1664525)+1013904223)>>>0;const disturbance=x%7;service=Math.max(0,Math.min(100,service-disturbance+(verify?3:1)));uncertainty=Math.max(0,uncertainty-(verify?5:2));erased+=verify?1:0}
 rows.push({t,service,uncertaintyBits:entropy(uncertainty/100),erasedBits:erased,idealJoules:erased*1.380649e-23*300*Math.LN2});
 }return rows;
}
function foldDraw(){if(!fold)return;const t=Number($('#fold-time').value);$('#fold-result').textContent=JSON.stringify({epoch:'1985 fictional',authority:false,selected:fold.selected[t],counterfactual:fold.other[t]},null,2)}
$('#fold-run').addEventListener('click',()=>{const raw=$('#lesson-seed').value.trim();if(!/^\d{1,10}$/.test(raw)||Number(raw)>4294967295)return;const v=$('#fold-policy').value==='verify';fold={selected:timeline(Number(raw),v),other:timeline(Number(raw),!v)};foldDraw()});
$('#fold-time').addEventListener('input',foldDraw);
$('#restart').addEventListener('click',()=>{fold=null;$('#fold-time').value='0';$('#fold-result').textContent=''});
const informationExperiment=${informationExperiment.toString()};
$('#info-run').addEventListener('click',()=>{try{const raw=$('#info-accuracy').value;if(!raw.trim())throw Error('Enter accuracy');const options={common:Number($('#info-common').value)/100};const rel=$('#info-reliability').value.trim(),cost=$('#info-cost').value.trim();if(rel)options.reliability=rel.split(',').map(v=>v.trim()?Number(v)/100:NaN);if(cost)options.costs=cost.split(',').map(v=>v.trim()?Number(v):NaN);const result=informationExperiment(Number(raw)/100,$('#info-mode').value==='shared',$('#info-order').value==='reverse'?[6,5,4,3,2,1,0]:[0,1,2,3,4,5,6],options);delete result.joint;delete result.posterior;$('#info-result').textContent=JSON.stringify(result,null,2)}catch(e){$('#info-result').textContent='Invalid experiment'}});$('#restart').addEventListener('click',()=>{$('#info-result').textContent=''});
gameDraw();showLesson();draw();
</script></body></html>`;
}
export function pulse(root,out,manifest){
 const rows=ingest(root,manifest),report=analyze(rows);
 fs.mkdirSync(out,{recursive:true});
 const cp=checkpoint(out,report);
 const t=performance.now();for(let i=0;i<1000;i++)view(report,'repository-document');
 const ms=performance.now()-t;
 const projection=globalPulse(report);
 fs.writeFileSync(path.join(out,'joyspace.html'),dashboard(report));
 fs.writeFileSync(path.join(out,'golden-fleece.json'),JSON.stringify({parent,checkpoint:cp.hash,report:report.report_sha256,documents:rows.length,query_iterations:1000,query_total_ms:ms,wiki_atoms:projection.held.length,global_transmitted:projection.transmitted,global_published:projection.published,authority:false,benefit:'not measured'},null,2));
 return cp;
}
if(process.argv[2]==='--pulse'){
 const [root,out,manifest]=process.argv.slice(3);
 console.log(pulse(root,out,JSON.parse(fs.readFileSync(manifest,'utf8'))));
}
