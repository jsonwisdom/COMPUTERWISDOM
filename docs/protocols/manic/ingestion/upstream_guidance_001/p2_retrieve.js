'use strict';
// Manual, fail-closed P2/P3 NARA acquisition. No background job; never run from CI.
const fs=require('node:fs');
const path=require('node:path');
const crypto=require('node:crypto');
const {Readable,Transform}=require('node:stream');
const {pipeline}=require('node:stream/promises');
const {spawnSync}=require('node:child_process');
const TARGETS=Object.freeze({
  '463147':'Notes on Intel Product Provided in December 2016 (t148424790-463147-70724-2226840F).pdf',
  '463148':'FBI Product for PC Meeting (t148424790-463148-70724-2226840F).pdf',
  '463144':'NSC Staff Internal Update (t148424790-463144-70724-2226840F).pdf'
});
const HOSTS=Object.freeze(['obamalibrary.archives.gov','www.obamalibrary.gov']);
const BASE_PATH='/sites/default/files/2023-11/';
const MAX_BYTES=60*1024*1024;
function canonicalUrl(id,hostname=HOSTS[0]){
  if(!Object.hasOwn(TARGETS,id))throw Error('UNAPPROVED_TARGET');
  if(!HOSTS.includes(hostname))throw Error('UNAPPROVED_HOST');
  return 'https://'+hostname+BASE_PATH+encodeURIComponent(TARGETS[id]);
}
function checkPdfEnvelope(bytes,claimedLength,contentType){
  if(!Buffer.isBuffer(bytes)||bytes.length<20)throw Error('EMPTY_OR_TOO_SHORT');
  if(!bytes.subarray(0,8).toString('latin1').startsWith('%PDF-'))throw Error('NOT_PDF_HEADER');
  const tail=bytes.subarray(Math.max(0,bytes.length-4096)).toString('latin1');
  if(!/startxref\s+\d+\s+%%EOF\s*$/.test(tail))throw Error('MISSING_PDF_TRAILER');
  if(claimedLength!==null&&bytes.length!==claimedLength)throw Error('CONTENT_LENGTH_MISMATCH');
  if(contentType&&!/^(application\/pdf|application\/octet-stream)(;|$)/i.test(contentType))throw Error('NON_PDF_CONTENT_TYPE');
  return true;
}
async function acquire(id,outDir,request=fetch,hostname=HOSTS[0]){
  const url=canonicalUrl(id,hostname), stamp=new Date().toISOString(), record={id,url,observed_at_utc:stamp,http_status:null,content_type:null,content_length:null,bytes_received:0,p2:'HOLD',p3:'HOLD',p4:'NOT_EVALUATED',p5:'NOT_EVALUATED',authority_created:false,production:'HOLD'};
  fs.mkdirSync(outDir,{recursive:true});
  const receiptPath=path.join(outDir,id+'.receipt.json');
  const tmp=path.join(outDir,id+'.partial');
  try {
    const response=await request(url,{redirect:'manual',signal:AbortSignal.timeout(30000),headers:{'User-Agent':'CI-FIRST-P2-readonly/1.0','Accept':'application/pdf'}});
    record.http_status=response.status;
    record.content_type=response.headers.get('content-type');
    const rawLength=response.headers.get('content-length');
    if(rawLength!==null&&!/^\d+$/.test(rawLength))throw Error('BAD_CONTENT_LENGTH');
    record.content_length=rawLength===null?null:Number(rawLength);
    if(!response.ok||response.status!==200)throw Error('HTTP_NOT_200');
    if(record.content_length!==null&&(!Number.isSafeInteger(record.content_length)||record.content_length>MAX_BYTES))throw Error('INVALID_LENGTH');
    if(!response.body)throw Error('EMPTY_RESPONSE_BODY');
    let count=0;
    const limit=new Transform({transform(chunk,enc,cb){count+=chunk.length;if(count>MAX_BYTES)cb(Error('LIMIT_EXCEEDED'));else cb(null,chunk);}});
    try{await pipeline(Readable.fromWeb(response.body),limit,fs.createWriteStream(tmp,{flags:'wx'}));}finally{record.bytes_received=count;}
    const bytes=fs.readFileSync(tmp);
    checkPdfEnvelope(bytes,record.content_length,record.content_type);
    const inspect=spawnSync('pdfinfo',[tmp],{encoding:'utf8',timeout:15000});
    if(inspect.error||inspect.status!==0||!/^Pages:\s+[1-9]\d*/m.test(inspect.stdout||''))throw Error('PDF_PARSER_DID_NOT_PASS');
    record.pdf_pages=Number(inspect.stdout.match(/^Pages:\s+(\d+)/m)[1]);
    const finalPath=path.join(outDir,id+'.pdf');
    if(fs.existsSync(finalPath))throw Error('DESTINATION_ALREADY_EXISTS');
    fs.renameSync(tmp,finalPath);
    record.saved_file=path.basename(finalPath);
    record.p2='PASS';
    record.sha256=crypto.createHash('sha256').update(bytes).digest('hex');
    record.p3='PASS';
    return record;
  }catch(err){record.error=String(err?.message||err);return record;}
  finally{if(fs.existsSync(tmp))fs.rmSync(tmp);fs.writeFileSync(receiptPath,JSON.stringify(record,null,2)+'\n',{flag:'w'});}
}
if(require.main===module){
  const [id,dir,flag,host=HOSTS[0]]=process.argv.slice(2);
  if(!Object.hasOwn(TARGETS,id)||!dir||flag!=='--allow-network'||!HOSTS.includes(host)){
    console.error('Usage: node p2_retrieve.js 463147|463148|463144 OUTPUT_DIR --allow-network [obamalibrary.archives.gov|www.obamalibrary.gov]');process.exitCode=2;
  }
  else acquire(id,dir,fetch,host).then(r=>{console.log(JSON.stringify(r));if(r.p2!=='PASS')process.exitCode=1;}).catch(e=>{console.error(e);process.exitCode=1;});
}
module.exports={TARGETS,HOSTS,canonicalUrl,checkPdfEnvelope,acquire};
