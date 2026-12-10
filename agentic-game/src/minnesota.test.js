import {describe,expect,test} from '@jest/globals';
import {listMinnesotaChallenges, getMinnesotaChallenge, gradeMinnesotaAnswer, minnesotaDesignProgress} from './minnesota.js';

describe('Minnesota gamification — synthetic evidence boundary',()=>{
  test('design capacity is 87 × 6 × 4',()=>expect(minnesotaDesignProgress().capacity).toBe(2088));
  test('does not fabricate qualification',()=>expect(minnesotaDesignProgress().qualifiedCartridges).toBe(0));
  test('seven non-duplicated practice items',()=>{
    const ids=listMinnesotaChallenges().map(x=>x.id);
    expect(ids.length).toBe(7);
    expect(new Set(ids).size).toBe(ids.length);
  });
  test('answer hidden in question listings',()=>expect(listMinnesotaChallenges()[0].answer).toBeUndefined());
  test('correct arithmetic scores points only',()=>{
    const r=gradeMinnesotaAnswer('MN-001',75);
    expect(r.correct).toBe(true);
    expect(r.qualified).toBe(false);
    expect(r.authority).toBe(false);
    expect(r.provenance).toBe('SYNTHETIC_PRACTICE_ONLY');
  });
  test('blank input is never treated as zero',()=>expect(gradeMinnesotaAnswer('MN-001','').status).toBe('INVALID_ANSWER'));
  test('NaN is rejected',()=>expect(gradeMinnesotaAnswer('MN-001','not a number').status).toBe('INVALID_ANSWER'));
  test('wrong answer still teaches',()=>expect(gradeMinnesotaAnswer('MN-002',60).explanation).toContain('18 / 24'));
  test('mean graph degree',()=>expect(gradeMinnesotaAnswer('MN-007',444/87).correct).toBe(true));
  test('unknown challenges rejected',()=>expect(()=>gradeMinnesotaAnswer('MN-999',5)).toThrow());
  test('all answers are finite',()=>expect(listMinnesotaChallenges().every(c=>Number.isInteger(c.level))).toBe(true));
  test('challenge answer available internally',()=>expect(getMinnesotaChallenge('MN-004').answer).toBe(4.6));
});
