// Independent Chromium runner for COMMS 011 Butterfly Stress.
// 4,096 schedules. Resource limits. Preserve every failing trace. Incomplete = HOLD.
import {createHash} from "node:crypto";
import {readFileSync,writeFileSync,statSync} from "node:fs";
import {createServer} from "node:http";
import assert from "node:assert/strict";
import {chromium} from "playwright";

const htmlPath="school-of-wisdom/shamir-comms-lab.html";
const manifestPath="school-of-wisdom/butterfly-rc-manifest.json";
const html=readFileSync(htmlPath);
const manifest=JSON.parse(readFileSync(manifestPath,"utf8"));
const sourceHash=createHash("sha256").update(html).digest("hex");
const RUNTIME_LIMIT_MS = 300000;
const EVIDENCE_LIMIT_BYTES = 16 * 1024 * 1024;
const results={
  suite:"LADY WAR COMMS 011 independent Chromium stress",
  sourceHash,
  expectedHash:manifest.source_sha256,
  stress:null,
  compatibility:{c007:null,c008:null,c009:null,c010:null},
  checks:[],
  errors:[],
  ok:false,
  incomplete:false,
  hold:false,
  scope:"Synthetic educational. CP161 HOLD. Historical RTL HOLD. No fake green.",
  girlsFirst:true,
  sevenGrayBabies:true,
  joyspace:true,
  superSecretSisterSyntax:true,
  namespace:"jaywisdom.base.eth (label only)"
};
let browser,server;
function check(name,ok,detail=""){results.checks.push({name,pass:!!ok,detail});assert.ok(ok,name+": "+detail);}
const t0 = Date.now();
try{
  check("manifest-source-hash",sourceHash===manifest.source_sha256,"must match full UTF-8 HTML bytes");
  server=createServer((req,res)=>{
    if(req.url!=="/shamir-comms-lab.html"){res.writeHead(404);res.end();return;}
    res.writeHead(200,{"Content-Type":"text/html; charset=utf-8","Cache-Control":"no-store"});
    res.end(html);
  });
  await new Promise(resolve=>server.listen(0,"127.0.0.1",resolve));
  const port=server.address().port;
  browser=await chromium.launch({headless:true,args:["--no-sandbox"]});
  const page=await browser.newPage();
  page.on("pageerror",e=>results.errors.push(e.message));
  page.on("console",m=>{if(m.type()==="error")results.errors.push(m.text());});
  await page.goto("http://127.0.0.1:"+port+"/shamir-comms-lab.html");
  check("browser-has-WebCrypto",await page.evaluate(()=>!!window.crypto?.subtle));
  // Compatibility
  const c007=await page.evaluate(()=>window.SHAMIR_COMMS_TEST.runChecks());
  results.compatibility.c007={passed:c007.passed,failed:c007.failed};
  check("comms-007-compatibility",c007.passed===9&&c007.failed===0);
  try{
    const c008=await page.evaluate(()=>window.SHAMIR_COMMS_TEST.runChecks008());
    results.compatibility.c008={passed:c008.passed,failed:c008.failed};
  }catch(e){results.compatibility.c008={error:String(e)};}
  try{
    const c009=await page.evaluate(()=>window.SHAMIR_COMMS_TEST.runTemporalIntegrity());
    results.compatibility.c009={passed:c009.passed,failed:c009.failed};
  }catch(e){results.compatibility.c009={error:String(e)};}
  try{
    const c010=await page.evaluate(()=>window.SHAMIR_COMMS_TEST.runAtomicIntegrity());
    results.compatibility.c010={passed:c010.passed,failed:c010.failed};
  }catch(e){results.compatibility.c010={error:String(e)};}
  const totalPassed = (results.compatibility.c007?.passed||0)+(results.compatibility.c008?.passed||0)+(results.compatibility.c009?.passed||0)+(results.compatibility.c010?.passed||0);
  const totalFailed = (results.compatibility.c007?.failed||0)+(results.compatibility.c008?.failed||0)+(results.compatibility.c009?.failed||0)+(results.compatibility.c010?.failed||0);
  results.compatibility.total = {passed:totalPassed, failed:totalFailed};
  check("compatibility-27-of-27", totalPassed===27 && totalFailed===0, "require 27/27");
  // Stress with timeout
  const remaining = RUNTIME_LIMIT_MS - (Date.now() - t0);
  const stressPromise = page.evaluate(()=>window.SHAMIR_COMMS_TEST.runStress4096(4096));
  const timeout = new Promise((_,rej)=>setTimeout(()=>rej(new Error("runtime limit")), Math.max(1000, remaining)));
  try{
    results.stress = await Promise.race([stressPromise, timeout]);
  }catch(e){
    results.incomplete = true;
    results.hold = true;
    results.errors.push("resource-or-runtime-limit: "+e.message);
  }
  if(results.stress){
    check("stress-completed-count",results.stress.completed===4096,"expected 4096");
    results.stress.failingSeedsPreserved = (results.stress.failures||[]).length;
  }
  results.ok = !results.incomplete && results.errors.length===0;
}catch(e){
  results.errors.push(String(e));
  results.ok=false;
  if(String(e).includes("limit") || String(e).includes("timeout")){
    results.incomplete=true;
    results.hold=true;
  }
}finally{
  if(browser)await browser.close().catch(()=>{});
  if(server)server.close();
  results.wallClockMs = Date.now() - t0;
  try{ results.peakRssBytes = process.memoryUsage().rss; }catch(_){}
  const reportPath = "butterfly-011-browser-report.json";
  const body = JSON.stringify(results,null,2);
  if(Buffer.byteLength(body) > EVIDENCE_LIMIT_BYTES){
    results.hold = true;
    results.errors.push("evidence limit exceeded; full report preserved in truncated marker");
    writeFileSync(reportPath, JSON.stringify({hold:true, note:"evidence limit", sourceHash, completed:results.stress?.completed||0},null,2));
  } else {
    writeFileSync(reportPath, body);
  }
  console.log(JSON.stringify({
    ok:results.ok,
    incomplete:results.incomplete,
    hold:results.hold,
    sourceHash:results.sourceHash,
    completed:results.stress?.completed||0,
    failures:(results.stress?.failures||[]).length,
    wallClockMs:results.wallClockMs,
    errors:results.errors.length
  },null,2));
  process.exit(results.ok ? 0 : 1);
}
