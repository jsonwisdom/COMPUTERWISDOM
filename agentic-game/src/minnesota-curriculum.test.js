import {test,expect} from '@jest/globals';
import {webcrypto} from 'node:crypto';
import {lessonIds,lesson,gradeLesson,curriculumAudit,createSession,replayCurriculum} from './minnesota-curriculum.js';
import {makeReceipt} from './minnesota-coop.js';
const ids=lessonIds(),id='27145/Civics/2',subtle=webcrypto.subtle;
function oracle(q){const f=q.facts; if(q.level===1)return f.total-f.part;if(q.level===2)return 100*f.part/f.total;if(q.level===3){const num=10000*(f.part+f.part2),den=f.total+f.other;return Math.floor((2*num+den)/(2*den))/100;}return f.reported-100*f.part/f.total;}
test('all 2088 slots, unique prompts and 24 templates',()=>expect(curriculumAudit()).toEqual({capacity:2088,generated:2088,uniqueIds:2088,uniquePrompts:2088,templates:24,valid:2088,qualifiedCartridges:0,authority:false}));
test('exhaustive independent arithmetic oracle and wrong answers',()=>{for(const i of ids){const q=lesson(i),a=oracle(q);expect(gradeLesson(i,String(a))).toMatchObject({correct:true,authority:false,qualified:false});expect(gradeLesson(i,String(a+1)).correct).toBe(false);}});
test('deterministic generation and hidden answers',()=>{for(const i of ids){expect(lesson(i)).toEqual(lesson(i));expect(lesson(i).answer).toBeUndefined();}});
test('county coverage',()=>{const counts=new Map();for(const i of ids){const c=i.split('/')[0];counts.set(c,(counts.get(c)||0)+1);}expect(counts.size).toBe(87);expect([...counts.values()].every(n=>n===24)).toBe(true);});
test('bad IDs and invalid answer inputs rejected',()=>{for(const i of ['00000/Civics/1','27145/Civics/01','27145/Bad/1','27145/Civics/5'])expect(()=>lesson(i)).toThrow();for(const v of ['',null,'0x20','Infinity','1e2'])expect(gradeLesson(id,v).status).toBe('INVALID_ANSWER');});
test('session score is not farmable',()=>{const s=createSession();s.submit(id,'');expect(s.progress().attempted).toBe(0);s.submit(id,String(oracle(lesson(id))));expect(s.submit(id,'0').status).toBe('ALREADY_ANSWERED');expect(s.progress()).toEqual({attempted:1,correct:1,capacity:2088,authority:false});});
test('shared hash engine replays deterministic receipt and rejects tampering',async()=>{const s=createSession();s.submit(id,'42');const r=await makeReceipt(s,subtle);expect(await replayCurriculum(r,subtle)).toBe(true);expect(await makeReceipt(s,subtle)).toEqual(r);r.payload.authority=true;expect(await replayCurriculum(r,subtle)).toBe(false);});
test('duplicate lesson in receipt is rejected',async()=>{const s=createSession();s.submit(id,'42');const r=await makeReceipt(s,subtle);r.payload.attempts.push(r.payload.attempts[0]);expect(await replayCurriculum(r,subtle)).toBe(false);});
