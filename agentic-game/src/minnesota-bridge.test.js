import {test,expect} from '@jest/globals';
import {webcrypto} from 'node:crypto';
import {forms,createBridge,replayBridge,exportCandidate,BRIDGE} from './minnesota-bridge.js';
import {lessonIds,lesson,gradeLesson} from './minnesota-curriculum.js';
import {makeReceipt} from './minnesota-coop.js';
const id='27145/Civics/2',subtle=webcrypto.subtle;
const answer=(i,v)=>String(gradeLesson(i,'0',v).answer);
function trial(s,i,pre=true,post=true){const v=forms(i);s.start(i);s.submit(i,pre?answer(i,v[0]):'99999');s.submit(i,answer(i,v[1]));s.submit(i,post?answer(i,v[2]):'99999');}
test('all 2088 lessons have three distinct reproducible forms and answers',()=>{for(const i of lessonIds()){const v=forms(i);expect(v).toEqual(forms(i));expect(new Set(v.map(x=>lesson(i,x).prompt)).size).toBe(3);expect(new Set(v.map(x=>answer(i,x))).size).toBe(3);}});
test('005 default variant remains unchanged',()=>{expect(lesson(id)).toEqual(lesson(id,0));expect(gradeLesson(id,'42')).toEqual(gradeLesson(id,'42',0));expect(()=>lesson(id,-1)).toThrow();});
test('baseline and post hide correctness; practice provides feedback',()=>{const s=createBridge(),v=forms(id);s.start(id);expect(s.question(id)).toMatchObject({phase:'baseline'});expect(s.question(id).answer).toBeUndefined();expect(s.submit(id,answer(id,v[0])).correct).toBeUndefined();expect(s.submit(id,answer(id,v[1])).explanation).toBeTruthy();expect(s.submit(id,answer(id,v[2]))).toEqual({phase:'post',complete:true});});
test('no incomplete pairs in measurement and empty delta null',()=>{const s=createBridge();s.start(id);s.submit(id,'0');expect(s.metrics()).toMatchObject({pairs:0,deltaPercentagePoints:null});});
test('paired gain and regression calculated from completed trials only',()=>{const s=createBridge();trial(s,id,false,true);trial(s,'27145/Energy/2',true,false);expect(s.metrics()).toEqual({pairs:2,preCorrect:1,postCorrect:1,deltaPercentagePoints:0,improved:1,regressed:1,authority:false});});
test('invalid input and repeated start rejected',()=>{const s=createBridge();s.start(id);expect(()=>s.submit(id,'')).toThrow();expect(s.question(id).phase).toBe('baseline');expect(()=>s.start(id)).toThrow();});
test('completed trial cannot be repeated or altered via snapshot',()=>{const s=createBridge();trial(s,id);expect(()=>s.start(id)).toThrow();expect(()=>s.submit(id,'1')).toThrow();s.payload().trials[0].turns[0].correct=false;expect(s.metrics().preCorrect).toBe(1);});
test('full cumulative trial replay and tamper rejection',async()=>{const s=createBridge();trial(s,id,false,true);const r=await makeReceipt(s,subtle);expect(await replayBridge(r,subtle)).toBe(true);r.payload.metrics.postCorrect=0;expect(await replayBridge(r,subtle)).toBe(false);});
test('candidate hash has AL URI shape but no promotion or actor claims',async()=>{const s=createBridge();trial(s,id);const r=await exportCandidate(s,subtle);expect(r.receipt_hash).toMatch(/^sha256:[0-9a-f]{64}$/);expect(r.promotion).toBe('BLOCKED');expect(r.authority).toBe(false);expect(r.missing).toContain('actor_hash');expect(BRIDGE.JMATH).toBe('UNRESOLVED');});
test('duplicate or incomplete imported trials fail closed',()=>{const s=createBridge();trial(s,id);const p=s.payload();p.trials.push(p.trials[0]);expect(()=>createBridge(p)).toThrow();p.trials.pop();p.trials[0].turns.pop();expect(()=>createBridge(p)).toThrow();});
