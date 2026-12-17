import {test,expect} from '@jest/globals';
import {webcrypto} from 'node:crypto';
import {createLearning,loadLearning,saveLearning,replayLearning,HISTORY_KEY} from './minnesota-learning.js';
import {lesson,gradeLesson} from './minnesota-curriculum.js';
import {makeReceipt} from './minnesota-coop.js';
const c='27145',d='Civics',id=l=>c+'/'+d+'/'+l,subtle=webcrypto.subtle;
function correct(l){const q=lesson(id(l)),f=q.facts;return String(l===1?f.total-f.part:l===2?100*f.part/f.total:l===3?Math.round(10000*(f.part+f.part2)/(f.total+f.other))/100:f.reported-100*f.part/f.total);}
function storage(){const m=new Map();return {getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v),removeItem:k=>m.delete(k)};}
test('empty history and all 87 county capacities',()=>{const s=createLearning();expect(s.progress()).toEqual({covered:0,correct:0,capacity:2088,attempts:0,authority:false});expect(s.counties()).toHaveLength(87);expect(s.counties().every(c=>c.capacity===24)).toBe(true);});
test('correct answers progress from level 1 through level 4',()=>{const s=createLearning();for(let l=1;l<=4;l++){expect(s.recommend(c,d).id).toBe(id(l));expect(s.submit(id(l),correct(l)).correct).toBe(true);}expect(s.recommend(c,d).reason).toContain('All four');});
test('wrong answer triggers review and correction unlocks next level',()=>{const s=createLearning();s.submit(id(1),'0');expect(s.recommend(c,d).reason).toContain('Review');s.submit(id(1),correct(1));expect(s.recommend(c,d).id).toBe(id(2));expect(s.mistakes(c,d)[0]).toMatchObject({attempts:2,errors:1,needsReview:false});});
test('latest incorrect answer reduces current demonstrated coverage',()=>{const s=createLearning();s.submit(id(1),correct(1));s.submit(id(1),'0');expect(s.progress()).toMatchObject({attempts:2,covered:1,correct:0});expect(s.mistakes(c,d)[0].needsReview).toBe(true);});
test('invalid input does not enter history',()=>{const s=createLearning();expect(()=>s.submit(id(1),'')).toThrow();expect(()=>s.submit('bad','1')).toThrow();expect(s.progress().attempts).toBe(0);});
test('repeated correct answers cannot inflate unique coverage',()=>{const s=createLearning();for(let i=0;i<3;i++)s.submit(id(1),correct(1));expect(s.progress()).toMatchObject({attempts:3,covered:1,correct:1});expect(s.counties().find(x=>x.id===c).correct).toBe(1);});
test('persistent storage round trip and deletion',()=>{const st=storage(),s=createLearning();s.submit(id(1),correct(1));saveLearning(st,s);expect(loadLearning(st).payload()).toEqual(s.payload());st.removeItem(HISTORY_KEY);expect(loadLearning(st).progress().attempts).toBe(0);});
test('corrupted or forged history rejected',()=>{const st=storage(),s=createLearning();s.submit(id(1),'0');const p=s.payload();p.attempts[0].correct=true;st.setItem(HISTORY_KEY,JSON.stringify(p));expect(()=>loadLearning(st)).toThrow();st.setItem(HISTORY_KEY,'{');expect(()=>loadLearning(st)).toThrow();});
test('cumulative receipt replay and authority tamper rejection',async()=>{const s=createLearning();s.submit(id(1),'0');s.submit(id(1),correct(1));const r=await makeReceipt(s,subtle);expect(await replayLearning(r,subtle)).toBe(true);expect(await makeReceipt(s,subtle)).toEqual(r);r.payload.authority=true;expect(await replayLearning(r,subtle)).toBe(false);});
test('receipt altered input or hash rejected',async()=>{const s=createLearning();s.submit(id(1),'0');const r=await makeReceipt(s,subtle);r.payload.attempts[0].input='1';expect(await replayLearning(r,subtle)).toBe(false);});
test('invalid county/domain scope rejected',()=>{const s=createLearning();expect(()=>s.recommend('00000',d)).toThrow();expect(()=>s.mistakes(c,'bad')).toThrow();});
test('history snapshots do not mutate model',()=>{const s=createLearning();s.submit(id(1),'0');s.payload().attempts[0].correct=true;expect(s.progress().correct).toBe(0);});
