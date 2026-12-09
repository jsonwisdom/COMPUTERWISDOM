// Independent Chromium runner for COMMS 010 atomic integrity.
// Measures duplicate/unauthorized deliveries. Preserves COMMS 008 counterexamples.
import {createHash} from "node:crypto";
import {readFileSync,writeFileSync} from "node:fs";
import {createServer} from "node:http";
import assert from "node:assert/strict";
import {chromium} from "playwright";

const htmlPath="school-of-wisdom/shamir-comms-lab.html";
const manifestPath="school-of-wisdom/butterfly-rc-manifest.json";
const html=readFileSync(htmlPath);
const manifest=JSON.parse(readFileSync(manifestPath,"utf8"));
const sourceHash=createHash("sha256").update(html).digest("hex");
const results={
  suite:"LADY WAR COMMS 010 independent Chromium",
  sourceHash,
  expectedHash:manifest.source_sha256,
  atomicResults:[],
  measurements:{duplicates:null,unauthorized:null},
  counterexamples:[],
  checks:[],
  errors:[],
  ok:false,
  scope:"Synthetic educational. CP161 HOLD. Historical RTL HOLD. No fake green.",
  girlsFirst:true,
  sevenGrayBabies:true
};
let browser,server;
function check(name,ok,detail=""){results.checks.push({name,pass:!!ok,detail});assert.ok(ok,name+": "+detail);}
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
  const c007=await page.evaluate(()=>window.SHAMIR_COMMS_TEST.runChecks());
  check("comms-007-compatibility",c007.passed===9&&c007.failed===0);
  const atomic=await page.evaluate(()=>window.SHAMIR_COMMS_TEST.runAtomicIntegrity());
  results.atomicResults=atomic.results;
  results.counterexamples=atomic.counterexamples||[];
  const m=atomic.results.find(r=>r.name==="duplicate-unauthorized-measure");
  if(m){results.measurements.duplicates=m.duplicates;results.measurements.unauthorized=m.unauthorized;}
  check("atomic-suite-executed",Array.isArray(atomic.results)&&atomic.results.length>=4);
  results.ok=true;
}catch(e){
  results.errors.push(String(e));
  results.ok=false;
}finally{
  if(browser)await browser.close().catch(()=>{});
  if(server)server.close();
  writeFileSync("butterfly-010-browser-report.json",JSON.stringify(results,null,2));
  console.log(JSON.stringify({
    ok:results.ok,
    sourceHash:results.sourceHash,
    atomic:results.atomicResults.length,
    measurements:results.measurements,
    counterexamples:results.counterexamples,
    errors:results.errors.length
  },null,2));
  process.exit(results.ok?0:1);
}
