'use strict';
const assert=require('node:assert/strict');
const test=require('node:test');
const fs=require('node:fs');
const os=require('node:os');
const path=require('node:path');
const {TARGETS,HOSTS,canonicalUrl,checkPdfEnvelope,acquire}=require('./p2_retrieve');
test('exactly three allowlisted official NARA targets',()=>{
 assert.deepEqual(Object.keys(TARGETS).sort(),['463144','463147','463148']);
 for(const id of Object.keys(TARGETS)){const u=new URL(canonicalUrl(id));assert.equal(u.hostname,'obamalibrary.archives.gov');assert.ok(u.pathname.endsWith('.pdf'));}
 assert.deepEqual(HOSTS,['obamalibrary.archives.gov','www.obamalibrary.gov']);
 for(const id of Object.keys(TARGETS))assert.equal(new URL(canonicalUrl(id,HOSTS[1])).hostname,HOSTS[1]);
 assert.throws(()=>canonicalUrl('463147','attacker.invalid'),/UNAPPROVED_HOST/);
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
function syntheticPdf(){
 const objects=[
  '<< /Type /Catalog /Pages 2 0 R >>',
  '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
  '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << >> /Contents 4 0 R >>',
  '<< /Length 0 >>\nstream\n\nendstream'
 ];
 let text='%PDF-1.4\n';const offsets=[];
 for(let i=0;i<objects.length;i++){offsets.push(Buffer.byteLength(text));text+=(i+1)+' 0 obj\n'+objects[i]+'\nendobj\n';}
 const xref=Buffer.byteLength(text);
 text+='xref\n0 '+(objects.length+1)+'\n0000000000 65535 f \n';
 for(const offset of offsets)text+=String(offset).padStart(10,'0')+' 00000 n \n';
 text+='trailer\n<< /Size '+(objects.length+1)+' /Root 1 0 R >>\nstartxref\n'+xref+'\n%%EOF\n';
 return Buffer.from(text);
}
test('synthetic complete PDF is saved, parsed and fingerprinted, without historical promotion',async()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'p2-test-'));
 try{
  const pdf=syntheticPdf();
  const request=async()=>new Response(pdf,{status:200,headers:{'content-type':'application/pdf','content-length':String(pdf.length)}});
  const receipt=await acquire('463148',dir,request);
  assert.equal(receipt.p2,'PASS',JSON.stringify(receipt));
  assert.equal(receipt.p3,'PASS');assert.equal(receipt.p4,'NOT_EVALUATED');
  assert.equal(receipt.pdf_pages,1);assert.match(receipt.sha256,/^[a-f0-9]{64}$/);
  assert.deepEqual(fs.readFileSync(path.join(dir,'463148.pdf')),pdf);
 }finally{fs.rmSync(dir,{recursive:true,force:true});}
});
test('transport error preserves null HTTP status',async()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'p2-test-'));
 try{
  const r=await acquire('463144',dir,async()=>{throw Error('SYNTHETIC_DNS_FAILURE')});
  assert.equal(r.http_status,null);assert.match(r.error,/SYNTHETIC_DNS_FAILURE/);assert.equal(r.p2,'HOLD');
 } finally {fs.rmSync(dir,{recursive:true,force:true});}
});
