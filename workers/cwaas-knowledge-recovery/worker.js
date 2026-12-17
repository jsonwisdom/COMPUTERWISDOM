/* CWaaS Knowledge Recovery — public sources only; no payments, wallet access, or secrets. */
const arcs = [
 {id:"human-root",label:"Human-first context",repo:"Welcome-to-JSONWISDOM",branch:"jsonwisdom",path:"README.md"},
 {id:"citizen-root",label:"Citizen Root continuity",repo:"CITIZEN_ROOT",branch:"main",path:"README.md"},
 {id:"computer-wisdom",label:"Computer Wisdom operating root",repo:"COMPUTERWISDOM",branch:"master",path:"README.md"},
 {id:"al-history",label:"AL historical continuity",repo:"AL",branch:"master",path:"CONTINUITY_INDEX.json"},
 {id:"classes",label:"Classes With Glasses",repo:"COMPUTERWISDOM",branch:"master",path:"docs/classes-with-glasses/index.html"},
 {id:"flywheel-status",label:"Flywheel payment evidence status",repo:"flywheel-of-wisdom",branch:"main",path:"STATUS.json"},
 {id:"flywheel-server",label:"Flywheel payment source",repo:"flywheel-of-wisdom",branch:"main",path:"server.ts"}
];
function respond(body,status=200,type="application/json; charset=utf-8"){
 return new Response(body,{status,headers:{"Content-Type":type,"Cache-Control":"no-store","X-Content-Type-Options":"nosniff","Access-Control-Allow-Origin":"*","Content-Security-Policy":"default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'; frame-ancestors 'none'"}});
}
function json(x,s=200){return respond(JSON.stringify(x),s)}
function sourceURL(a){return "https://raw.githubusercontent.com/jsonwisdom/"+encodeURIComponent(a.repo)+"/"+encodeURIComponent(a.branch)+"/"+a.path.split("/").map(encodeURIComponent).join("/")}
function browserURL(a){return "https://github.com/jsonwisdom/"+a.repo+"/blob/"+a.branch+"/"+a.path}
async function handle(request){
 const u=new URL(request.url);
 if(request.method!=="GET"&&request.method!=="HEAD")return json({error:"read_only"},405);
 if(u.pathname==="/health")return json({ok:true,service:"cwaas-knowledge-recovery",mode:"PUBLIC_READ_ONLY",commerce:false,arc_count:arcs.length,vercel_dependency:false});
 if(u.pathname==="/arcs")return json({schema:"cwaas-knowledge-recovery/1",human_root:"Jason Wisdom",principle:"recover-verify-continue",arcs:arcs.map(a=>({id:a.id,label:a.label,repository:a.repo,path:a.path,source:browserURL(a)}))});
 if(u.pathname==="/source"){
   const a=arcs.find(x=>x.id===u.searchParams.get("id"));if(!a)return json({error:"unknown_source"},404);
   try{
     const r=await fetch(sourceURL(a),{headers:{"Accept":"text/plain","User-Agent":"CWaaS-Public-Knowledge-Recovery/1"},redirect:"follow",signal:AbortSignal.timeout(8000)});
     if(!r.ok)return json({error:"source_unavailable",id:a.id,http_status:r.status,source:browserURL(a)},502);
     const body=await r.text();
     if(body.length>200000)return json({error:"source_too_large",id:a.id,source:browserURL(a)},413);
     return json({id:a.id,label:a.label,source:browserURL(a),bytes:new TextEncoder().encode(body).length,content:body,provenance:"LIVE_PUBLIC_GITHUB_UNVERIFIED_BYTES"});
   }catch{return json({error:"source_fetch_failed",id:a.id,source:browserURL(a)},502)}
 }
 if(u.pathname!=="/")return json({error:"not_found"},404);
 const links=arcs.map(a=>'<li><a href="/source?id='+encodeURIComponent(a.id)+'">'+a.label+'</a> — <a href="'+browserURL(a)+'">GitHub original</a></li>').join("");
 const html='<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Computer Wisdom — Knowledge Recovery</title><style>body{background:#101b29;color:#e7f1ff;font:16px/1.5 system-ui;max-width:760px;margin:5vh auto;padding:20px}a{color:#80f4d9}li{margin:14px 0}.sub{color:#a7bed4}</style><h1>👓 Classes With Glasses — Knowledge Recovery</h1><p>Jason Wisdom · Recover → Verify → Continue</p><p class="sub">Public research access. No checkout, wallet authentication, or Vercel dependency. The links below reference surviving GitHub evidence; they are not proof of payment.</p><ul>'+links+'</ul><p><a href="/arcs">Machine-readable source index</a> · <a href="/health">Service health</a></p></html>';
 return respond(html,200,"text/html; charset=utf-8");
}
addEventListener("fetch",e=>e.respondWith(handle(e.request)));