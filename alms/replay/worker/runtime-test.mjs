import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {Miniflare} from 'miniflare';
import {OBJECT_KEY,TRUSTED_SHA,sha} from './shadow.mjs';
const here=f=>fileURLToPath(new URL(f,import.meta.url));
const modules=Object.fromEntries(['runtime-entry.mjs','ooda.mjs','shadow.mjs','output-gate.mjs'].map(name=>[name,{type:'esm',contents:readFileSync(here(name),'utf8')}]));
const mf=new Miniflare({workers:[{config:{name:'',compatibilityDate:'2026-11-23',manifest:{mainModule:'runtime-entry.mjs',modules},env:{CW_RECEIPTS:{type:'r2',name:'alms-test-receipts'},MASTER_EVIDENCE:{type:'r2',name:'alms-test-master'},MASTER_DB:{type:'d1',id:'alms-test-db'}}}}]});
try {
  const db=await mf.getD1Database('MASTER_DB');
  await db.prepare('CREATE TABLE cw_master_receipts (receipt_id TEXT PRIMARY KEY NOT NULL, sha256 TEXT UNIQUE NOT NULL, parent_sha256 TEXT, object_key TEXT NOT NULL)').run();
  const bucket=await mf.getR2Bucket('CW_RECEIPTS');
  const call=async()=>{const res=await mf.dispatchFetch('http://localhost/');assert.equal(res.status,200);return res.json();};
  const missing=await call();assert.equal(missing.length,8);assert(missing.every(r=>r.status==='HOLD'&&r.stage==='R2_GET'));
  console.log('WORKERD_MISSING_EVIDENCE: PASS');
  if(process.env.ALMS_RECEIPT){
    const raw=readFileSync(process.env.ALMS_RECEIPT);assert.equal(await sha(raw),TRUSTED_SHA);
    await bucket.put(OBJECT_KEY,raw);
    const good=await call();assert(good.every(r=>r.status==='PASS_RECEIPT_REPLAY_ONLY'&&r.independent_factual_validation==='UNKNOWN'&&r.index_status==='NOT_INDEXED_IN_MASTER_TABLE'));
    const corrupt=Buffer.from(raw);corrupt[12]^=1;await bucket.put(OBJECT_KEY,corrupt);
    assert((await call()).every(r=>r.status==='HOLD'&&r.stage==='R2_HASH'));
    assert.equal((await db.prepare('SELECT COUNT(*) AS n FROM cw_master_receipts').first()).n,0);
    console.log('WORKERD_AUTHENTIC_REPLAY_AND_TAMPER: PASS');
  }else console.log('WORKERD_AUTHENTIC_REPLAY: HOLD (private receipt not supplied)');
} finally {await mf.dispose();}
