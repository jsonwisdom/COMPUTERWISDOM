import fs from 'node:fs';
import path from 'node:path';
import {performance} from 'node:perf_hooks';
import {analyze,checkpoint,sha256,searchReport,verifiedHistory} from './librarian.mjs';
export const parent='ebcea750514912c0858b1c2f49177ddf14f84b5c';
export const corpusPaths=['docs/PURPOSE.md','receipts/alms/ALMS_BASELINE_RECEIPT_V0_1.json','alms/ALMS_REPLAY_MEMORY_9_ROUTE_V0_1.md','docs/alms_fetch_spec_v1.md','alms/librarian/tests/librarian.test.mjs'];
export function ingest(root,manifest){
  if(!Array.isArray(manifest)||manifest.length>corpusPaths.length) throw Error('Invalid bounded manifest');
  const rows=[];
  for(const m of manifest){
    if(m.access_scope!=='public'||m.consent_status!=='not_applicable') continue;
    if(!corpusPaths.includes(m.path)||m.source_revision!==parent) throw Error('Outside pinned corpus');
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
  const data=view(report,'repository-document');
  return '<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Sophia Wisdom</title><style>body{font:18px system-ui;max-width:900px;margin:2rem auto;padding:1rem}input{font:inherit;width:95%}article{border-bottom:1px solid #aaa;padding:1rem 0}a{overflow-wrap:anywhere}</style><h1>JOYSPACE · Sophia Wisdom</h1><p>Evidence index · Authority=false · Human review required</p><label for="q">Search evidence</label><input id="q"><main>'+data.results.map(a=>'<article><h2>'+esc(a.id)+'</h2><a href="'+esc(a.source)+'">Pinned source</a><p>'+esc(a.disposition)+' · '+esc(a.integrity)+'</p><p>'+esc(a.sha256)+'</p></article>').join('')+'</main><h2>HOLD flags</h2><pre>'+esc(JSON.stringify(data.flags,null,2))+'</pre><script>document.querySelector("#q").addEventListener("input",e=>{for(const a of document.querySelectorAll("article"))a.hidden=!a.textContent.toLowerCase().includes(e.target.value.toLowerCase())})</script></html>';
}
export function pulse(root,out,manifest){
 const rows=ingest(root,manifest),report=analyze(rows);
 fs.mkdirSync(out,{recursive:true});
 const cp=checkpoint(out,report);
 const t=performance.now();for(let i=0;i<1000;i++)view(report,'repository-document');
 const ms=performance.now()-t;
 fs.writeFileSync(path.join(out,'joyspace.html'),dashboard(report));
 fs.writeFileSync(path.join(out,'golden-fleece.json'),JSON.stringify({parent,checkpoint:cp.hash,report:report.report_sha256,documents:rows.length,query_iterations:1000,query_total_ms:ms,authority:false,benefit:'not measured'},null,2));
 return cp;
}
if(process.argv[2]==='--pulse'){
 const [root,out,manifest]=process.argv.slice(3);
 console.log(pulse(root,out,JSON.parse(fs.readFileSync(manifest,'utf8'))));
}
