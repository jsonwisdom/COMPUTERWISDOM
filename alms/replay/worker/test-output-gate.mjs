import {test} from 'node:test';
import assert from 'node:assert/strict';
import {verifyOutput} from './output-gate.mjs';
import {createCycleReplay} from './ooda.mjs';
const pinned={status:'PASS_RECEIPT_REPLAY_ONLY',index_status:'NOT_INDEXED_IN_MASTER_TABLE',receipt_sha256:'5373fd2f6dac7bdc67cbd3e72478b6388bf86dee5f32db4c34ffebb38649f150',result_sha256:'0f8b2f52bc591f29b8b442ab04ea3e0d1808eb2a198ec8375af8cc6fce971b98',document_records:7,linked_findings:7,independent_factual_validation:'UNKNOWN',original_pdf_revalidation:'NOT_EXECUTED',authority:false,production:'HOLD',wall_ms:1};
test('terminal output matches independently pinned contract and is immutable',()=>{const r=verifyOutput(pinned);assert.deepEqual(r,pinned);assert(Object.isFrozen(r));});
test('reject altered digest, inflated claims, authority and malformed telemetry',()=>{for(const patch of [{result_sha256:'0'.repeat(64)},{receipt_sha256:'0'.repeat(64)},{linked_findings:8},{independent_factual_validation:'PASS'},{production:'PASS'},{authority:true},{wall_ms:NaN},{wall_ms:-1},{extra:'unexpected'},{index_status:'HOLD_INDEX_CONFLICT'}])assert.equal(verifyOutput({...pinned,...patch}).stage,'OUTPUT_GATE');});
test('terminal HOLD does not retry even for sequential consumers',async()=>{let reads=0;const env={CW_RECEIPTS:{async get(){reads++;return null}},MASTER_DB:{}};const run=createCycleReplay(env);const a=await run();for(let i=0;i<20;i++)assert.equal(await run(),a);assert.equal(a.status,'HOLD');assert.equal(reads,1);await createCycleReplay(env)();assert.equal(reads,2);});
