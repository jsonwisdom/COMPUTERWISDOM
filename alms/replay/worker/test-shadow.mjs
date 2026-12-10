import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {shadowReplay,sha,TRUSTED_SHA,OBJECT_KEY} from './shadow.mjs';
const raw=readFileSync(process.env.ALMS_RECEIPT || new URL('../ALMS049-authentic-receipt.json',import.meta.url));
assert.equal(await sha(raw),TRUSTED_SHA);
const reference=readFileSync(new URL('./reference-result.sha256',import.meta.url),'utf8').trim();
function fixture({bytes=raw,size=bytes.length,missing=false,rows=[],dbError=false,querySuccess=true,r2Error=false}={}){
  const calls=[];
  const env={CW_RECEIPTS:{async get(key){calls.push('get');assert.equal(key,OBJECT_KEY);if(r2Error)throw Error('transport');return missing?null:{size,async arrayBuffer(){return bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength)}}}},MASTER_DB:{prepare(sql){calls.push('select');assert.match(sql,/^SELECT /);return {bind(...p){assert.deepEqual(p,[TRUSTED_SHA,OBJECT_KEY]);return {async all(){if(dbError)throw Error('D1');return {success:querySuccess,results:rows}}}}}}}};
  return {env,calls};
}
test('authentic receipt, Python parity, absent master row',async()=>{const {env,calls}=fixture();const r=await shadowReplay(env);assert.equal(r.status,'PASS_RECEIPT_REPLAY_ONLY');assert.equal(r.result_sha256,reference);assert.equal(r.index_status,'NOT_INDEXED_IN_MASTER_TABLE');assert.equal(r.independent_factual_validation,'UNKNOWN');assert.equal(r.authority,false);assert.deepEqual(calls,['get','select']);});
test('same-length tampering rejected before D1',async()=>{const b=Buffer.from(raw);b[12]^=1;const {env,calls}=fixture({bytes:b});assert.equal((await shadowReplay(env)).stage,'R2_HASH');assert.deepEqual(calls,['get']);});
test('missing R2',async()=>assert.equal((await shadowReplay(fixture({missing:true}).env)).stage,'R2_GET'));
test('oversize rejected',async()=>assert.equal((await shadowReplay(fixture({size:70000}).env)).stage,'R2_GET'));
test('transport error holds',async()=>assert.equal((await shadowReplay(fixture({r2Error:true}).env)).status,'HOLD'));
test('D1 exception holds',async()=>assert.equal((await shadowReplay(fixture({dbError:true}).env)).stage,'D1_DIAGNOSTIC'));
test('D1 unsuccessful result holds',async()=>assert.equal((await shadowReplay(fixture({querySuccess:false}).env)).status,'HOLD'));
test('D1 conflicting locator holds',async()=>assert.equal((await shadowReplay(fixture({rows:[{sha256:TRUSTED_SHA,object_key:'wrong'}]}).env)).index_status,'HOLD_INDEX_CONFLICT'));
test('matching index remains subject to namespace review',async()=>assert.equal((await shadowReplay(fixture({rows:[{sha256:TRUSTED_SHA,object_key:OBJECT_KEY}]}).env)).index_status,'MATCH_REQUIRES_NAMESPACE_REVIEW'));
test('binding absence holds',async()=>assert.equal((await shadowReplay({})).stage,'BINDINGS'));
test('8 concurrent read-only calls preserve parity',async()=>{const {env,calls}=fixture();const rs=await Promise.all(Array.from({length:8},()=>shadowReplay(env)));assert(rs.every(r=>r.result_sha256===reference&&r.status==='PASS_RECEIPT_REPLAY_ONLY'));assert.equal(calls.length,16);});
