import {describe,expect,test} from '@jest/globals';
import {createMinnesotaSession,DOMAINS} from './minnesota-session.js';
describe('Gopher Math 002 browser session',()=>{
  test('six domains and seven questions',()=>{const s=createMinnesotaSession();expect(DOMAINS).toHaveLength(6);expect(s.questions()).toHaveLength(7);expect(s.questions('Civics')).toHaveLength(2);});
  test('blank and invalid never consume an attempt',()=>{const s=createMinnesotaSession();for(const v of ['','  ','nope'])expect(s.submit('MN-001',v).status).toBe('INVALID_ANSWER');expect(s.progress().attempted).toBe(0);expect(s.submit('MN-001','75').correct).toBe(true);});
  test('repeat submission cannot farm points',()=>{const s=createMinnesotaSession();s.submit('MN-001',75);expect(s.submit('MN-001',75).status).toBe('ALREADY_ANSWERED');expect(s.progress().points).toBe(5);});
  test('wrong answers teach and retain authority boundary',()=>{const s=createMinnesotaSession();const r=s.submit('MN-002',60);expect(r.explanation).toContain('18 / 24');expect(r.authority).toBe(false);expect(s.progress().points).toBe(2);});
  test('all seven correct, no qualifications',()=>{const s=createMinnesotaSession();[75,75,30,4.6,20,2,444/87].forEach((a,i)=>s.submit('MN-00'+(i+1),a));expect(s.progress()).toMatchObject({attempted:7,correct:7,points:35,capacity:2088,qualifiedCartridges:0,authority:false});});
  test('new session resets progress',()=>{const s=createMinnesotaSession();s.submit('MN-001',75);expect(createMinnesotaSession().progress()).toMatchObject({attempted:0,points:0});});
  test('result mutation cannot change scoring',()=>{const s=createMinnesotaSession();const r=s.submit('MN-001',75);r.wisdomPoints=999;expect(s.progress().points).toBe(5);});
});
