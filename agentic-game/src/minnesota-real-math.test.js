import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';

const bytes=readFileSync(new URL(
 '../data/minnesota/gopher-curriculum-v1.json',
 import.meta.url));
const lessons=JSON.parse(bytes);

test('Minnesota curriculum HEX64',()=>{
 expect(createHash('sha256').update(bytes).digest('hex'))
 .toBe('f2d42c9a417a7ec4671166aba629104227113e9fea314e2c32af81500098ced6');
});

test('6033 unique lessons',()=>{
 expect(lessons.length).toBe(6033);
 expect(new Set(lessons.map(r=>r.id)).size).toBe(6033);
});

test('87 counties represented',()=>{
 expect(new Set(lessons.map(r=>r.county)).size).toBe(87);
});

test('Authority remains false',()=>{
 expect(lessons.every(r=>r.authority===false)).toBe(true);
});

test('Every lesson retains source provenance',()=>{
 for(const r of lessons){
  const sources=Array.isArray(r.source)?r.source:[r.source];
  expect(sources.length).toBeGreaterThan(0);
  for(const s of sources){
   expect(s.sha256).toMatch(/^[a-f0-9]{64}$/);
   expect(s.row).toBeGreaterThan(1);
   expect(typeof s.sheet).toBe('string');
  }
 }
});

test('Every answer is numerically replayable',()=>{
 for(const r of lessons){
  const x=r.inputs;
  const v=r.unit==='percent'
   ? (Number(x.current)-Number(x.previous))/Number(x.previous)*100
   : Number(x.property_tax??x.debt??x.salary)/x.population;
  expect(Number.isFinite(v)).toBe(true);
  expect(Math.abs(v-Number(r.answer))).toBeLessThanOrEqual(0.005000001);
 }
});
