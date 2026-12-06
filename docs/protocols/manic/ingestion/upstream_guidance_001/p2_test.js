'use strict';
const assert=require('node:assert/strict');
const test=require('node:test');
const fs=require('node:fs');
const os=require('node:os');
const path=require('node:path');
const {TARGETS,canonicalUrl,checkPdfEnvelope,acquire}=require('./p2_retrieve');
test('exactly three allowlisted official NARA targets',()=>{
 assert.deepEqual(Object.keys(TARGETS).sort(),['463144','463147','463148']);
 for(const id of Object.keys(TARGETS)){const u=new URL(canonicalUrl(id));assert.equal(u.hostname,'obamalibrary.archives.gov');assert.ok(u.pathname.endsWith('.pdf'));}
 assert.throws(()=>canonicalUrl('000000'),/UNAPPROVED_TARGET/);
});
test('PDF envelope rejects HTML, partial transfer, bad trailer and MIME',()=>{
 const valid=Buffer.from('%PDF-1.5\n1 0 obj\n<</Type/Catalog>>\nendobj\nstartxref\n20\n%%EOF\n');
 assert.equal(checkPdfEnvelope(valid,valid.length,'application/pdf'),true);
 assert.throws(()=>checkPdfEnvelope(Buffer.from('<html>access denied</html>'),null,'text/html'),/NOT_PDF_HEADER/);
 assert.throws(()=>checkPdfEnvelope(valid,valid.length+1,'application/pdf'),/CONTENT_LENGTH_MISMATCH/);
 assert.throws(()=>checkPdfEnvelope(valid.subarray(0,25),null,'application/pdf'),/MISSING_PDF_TRAILER/);
 assert.throws(()=>checkPdfEnvelope(valid,null,'text/html'),/NON_PDF_CONTENT_TYPE/);
});
test('HTTP 403 never writes PDF or promotes state',async()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'p2-test-'));
 try{
  const request=async()=>new Response('<html>deny</html>',{status:403,headers:{'content-type':'text/html'}});
  const r=await acquire('463147',dir,request);
  assert.equal(r.http_status,403);assert.equal(r.p2,'HOLD');assert.equal(r.p3,'HOLD');
  assert.equal(fs.existsSync(path.join(dir,'463147.pdf')),false);
  assert.equal(fs.existsSync(path.join(dir,'463147.receipt.json')),true);
 } finally {fs.rmSync(dir,{recursive:true,force:true});}
});
test('transport error preserves null HTTP status',async()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'p2-test-'));
 try{
  const r=await acquire('463144',dir,async()=>{throw Error('SYNTHETIC_DNS_FAILURE')});
  assert.equal(r.http_status,null);assert.match(r.error,/SYNTHETIC_DNS_FAILURE/);assert.equal(r.p2,'HOLD');
 } finally {fs.rmSync(dir,{recursive:true,force:true});}
});
