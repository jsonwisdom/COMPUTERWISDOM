// Independent Chromium browser runner. Never rely on the lab's PASS strings alone.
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
const results={suite:"LADY WAR COMMS 007 independent Chromium",sourceHash,expectedHash:manifest.source_sha256,
  nineCaseResults:[],checks:[],errors:[],ok:false,scope:"Synthetic educational. CP161 HOLD."};
let browser,server;
function check(name,ok,detail=""){results.checks.push({name,pass:!!ok,detail});assert.ok(ok,name+": "+detail);}
try{
  check("manifest-source-hash",sourceHash===manifest.source_sha256,"must match full UTF-8 HTML bytes");
  check("expected-test-count",manifest.test_cases===9);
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
  const cases=await page.evaluate(()=>window.SHAMIR_COMMS_TEST.runChecks());
  results.nineCaseResults=cases.results;
  check("exact-nine-results",cases.results.length===9);
  for(const c of cases.results)check("adversarial:"+c.name,c.pass,c.note);
  check("count-reconciliation",cases.passed===9&&cases.failed===0);
  await page.locator("#split").click();
  await page.locator("#custody").click();
  check("authenticates-all-shares",(await page.locator("#custodyPanel").innerText()).includes("5/5 shares"));
  await page.locator("#runKAT").click();
  check("exact-aes-gcm-known-answer",(await page.locator("#katPanel").innerText()).includes("PASS exact AES-256-GCM"));
  await page.locator("#aeEncrypt").click();
  await page.locator("#aeDecrypt").click();
  check("first-message-delivered",(await page.locator("#aePanel").innerText()).includes("Authenticated first delivery"));
  await page.locator("#aeReplay").click();
  check("duplicate-rejected",(await page.locator("#aePanel").innerText()).includes("PASS: receiver rejected replay"));
  await page.locator("#aeRevoke").click();
  check("consent-revoked",(await page.locator("#aePanel").innerText()).includes("previously viewed plaintext cannot be erased"));
  await page.locator("#runVerification").click();
  const recorded=await page.evaluate(()=>window.BUTTERFLY_LAST_REPORT);
  check("UI-regression-report-count",recorded.results.length===9&&recorded.failed===0);
  check("no-browser-errors",results.errors.length===0,JSON.stringify(results.errors));
  results.ok=true;
}catch(e){results.errors.push(e.stack||String(e));process.exitCode=1;}
finally{
  if(browser)await browser.close();
  if(server)await new Promise(resolve=>server.close(resolve));
  writeFileSync("butterfly-007-browser-report.json",JSON.stringify(results,null,2)+"\n");
  console.log(JSON.stringify({ok:results.ok,sourceHash:results.sourceHash,
    passed:results.checks.filter(x=>x.pass).length,failed:results.checks.filter(x=>!x.pass).length,
    errorCount:results.errors.length},null,2));
  if(!results.ok)for(const e of results.errors)console.error(e);
}
