// Reuses the PR #791 independent Chromium pattern. Runs on the generated local Sophia HTML.
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';
import {chromium} from 'playwright';
const input=process.argv[2]||'/tmp/sophia-evidence/sophia/joyspace.html';
const result={suite:'Sophia Global Pulse 003 LeeLoo MULTI-PASS independent browser',
  source:input,checks:[],errors:[],externalRequests:[],passed:false,authority:false};
const check=(name,ok)=>{result.checks.push({name,pass:!!ok});assert.ok(ok,name)};
let browser;
try{
  check('artifact-exists',fs.existsSync(input));
  const html=fs.readFileSync(input,'utf8');
  check('no-inline-source-body',!html.includes('This is ALMS source body secret')); // sentinel is not an input
  browser=await chromium.launch({headless:true,args:['--no-sandbox']});
  const page=await browser.newPage();
  page.on('pageerror',e=>result.errors.push(e.message));
  page.on('console',m=>{if(m.type()==='error')result.errors.push(m.text())});
  page.on('request',r=>{if(!r.url().startsWith('file:'))result.externalRequests.push(r.url())});
  await page.goto(pathToFileURL(path.resolve(input)).href);
  check('five-public-corpus-pointers',await page.locator('#evidence article').count()===5);
  check('authority-explicit-false',(await page.locator('header').innerText()).includes('AUTHORITY=false'));
  check('starts-observe',(await page.locator('#stage').innerText())==='OBSERVE');
  check('five-stage-progress',(await page.locator('#counter').innerText())==='1 / 5');
  check('five-public-pointers-with-provenance',(await page.locator('#evidence a').count())===5);
  await page.locator('#query').fill('docs/PURPOSE.md');
  check('search-exact-pointer',await page.locator('#evidence article').count()===1);
  await page.locator('#query').fill('');
  await page.locator('#language').selectOption('es');
  check('spanish-global-view',(await page.locator('#stage').innerText())==='OBSERVAR');
  await page.locator('#language').selectOption('hi');
  check('hindi-global-view',(await page.locator('#stage').innerText())==='अवलोकन');
  await page.locator('#language').selectOption('ar');
  check('arabic-rtl',await page.locator('html').getAttribute('dir')==='rtl');
  await page.locator('#language').selectOption('en');
  await page.locator('#next').focus();
  await page.keyboard.press('Enter');
  check('keyboard-navigation-reaches-fold',(await page.locator('#stage').innerText())==='FOLD');
  await page.locator('#next').click();
  check('challenge-pass',(await page.locator('#stage').innerText())==='CHALLENGE');
  await page.locator('#next').click();
  check('choose-pass',(await page.locator('#stage').innerText())==='CHOOSE');
  check('consent-opt-in-not-prechecked',!(await page.locator('#consent').isChecked()));
  await page.locator('#next').click();
  check('no-consent-no-transmission',(await page.locator('#outcome').innerText()).includes('Knowledge retained privately'));
  await page.locator('#previous').click();
  await page.locator('#consent').check();
  await page.locator('#next').click();
  check('consent-remains-local',(await page.locator('#outcome').innerText()).includes('No information transmitted'));
  await page.locator('#restart').click();
  check('restart-revokes-local-selection',!(await page.locator('#consent').isChecked()));
  check('no-browser-errors',result.errors.length===0);
  check('no-external-requests',result.externalRequests.length===0);
  await page.locator('#listen').click();
  check('mic-consent-required',(await page.locator('#voice-status').innerText()).includes('Explicit consent'));
  await page.locator('#transcript').fill('next');
  await page.locator('#apply-command').click();
  await page.waitForFunction(()=>document.querySelector('#voice-receipt').textContent.length===64);
  check('typed-confirmed-command',(await page.locator('#stage').innerText())==='FOLD');
  check('hex64-command-receipt',/^[a-f0-9]{64}$/.test(await page.locator('#voice-receipt').innerText()));
  await page.locator('#transcript').fill('deploy');
  await page.locator('#apply-command').click();
  check('privileged-command-rejected',(await page.locator('#voice-status').innerText()).includes('Unsupported'));
  check('no-external-requests-after-commands',result.externalRequests.length===0);
  for(const [i,answer] of [23,84,4,13,8].entries()){
    await page.locator('#lesson').selectOption(String(i));
    await page.locator('#lesson-answer').fill(String(answer));
    await page.locator('#lesson-check').click();
    check('lesson-'+i,(await page.locator('#lesson-feedback').innerText()).startsWith('Correct.'));
    check('lesson-source-'+i,await page.locator('#lesson-source a').count()===1);
  }
  check('first-attempt-metric',(await page.locator('#lesson-score').innerText()).includes('5/5'));
  await page.evaluate(()=>{window.SpeechRecognition=class{constructor(){window.mockRec=this}start(){}abort(){this.aborted=true}}});
  await page.locator('#mic-consent').check();
  await page.locator('#listen').click();
  await page.locator('#stop-listen').click();
  await page.evaluate(()=>window.mockRec.onresult({results:[[{transcript:'STALE'}]]}));
  check('revoked-stale-callback-ignored',await page.locator('#transcript').inputValue()!=='STALE');
  check('mock-aborted',await page.evaluate(()=>window.mockRec.aborted===true));
  check('mic-revoked',!(await page.locator('#mic-consent').isChecked()));
  check('no-new-browser-errors',result.errors.length===0);
  await page.locator('#restart').click();
  await page.locator('#lesson').selectOption('0');
  await page.locator('#lesson-seed').fill('42');
  await page.locator('#lesson-new').click();
  const original=await page.locator('#lesson-question').innerText();
  for(const locale of ['es','hi','ar']){
    await page.locator('#language').selectOption(locale);
    check('localized-'+locale,(await page.locator('#lesson-question').innerText())!==original);
    check('language-'+locale,await page.locator('html').getAttribute('lang')===locale);
  }
  await page.locator('#language').selectOption('en');
  await page.locator('#restart').click();
  await page.locator('#lesson-new').click();
  check('seeded-replay',await page.locator('#lesson-question').innerText()===original);
  await page.locator('#lesson-answer').fill('0');
  await page.locator('#lesson-check').click();
  await page.locator('#lesson-check').click();
  check('first-attempt-not-inflated',(await page.locator('#lesson-score').innerText()).includes('0/1'));
  await page.locator('#counterexample').fill('Private challenge');
  await page.locator('#challenge-save').click();
  check('private-challenge-hold',(await page.locator('#challenge-status').innerText()).includes('HOLD'));
  await page.locator('#restart').click();
  check('private-challenge-cleared',await page.locator('#counterexample').inputValue()==='');
  check('no-new-errors-007',result.errors.length===0);
  result.passed=true;
}catch(e){result.errors.push(e.stack||String(e));process.exitCode=1}
finally{
 if(browser)await browser.close();
 fs.writeFileSync('sophia-browser-report.json',JSON.stringify(result,null,2)+'\n');
 console.log(JSON.stringify({passed:result.passed,checks:result.checks.length,errors:result.errors,externalRequests:result.externalRequests},null,2));
}
