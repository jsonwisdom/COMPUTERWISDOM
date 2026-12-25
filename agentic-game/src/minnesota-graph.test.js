import {describe,test,expect} from '@jest/globals';
import {COUNTIES,createGraph,practiceGraph,importCensus,graphQuestion,gradeGraph} from './minnesota-graph.js';
const header='County Name|County GEOID|Neighbor Name|Neighbor GEOID|Length';
const row=(a,b,l=0)=>[a.name+' County, MN',a.id,b.name+' County, MN',b.id,l].join('|');
const fixture=()=>[header,...COUNTIES.flatMap((a,i)=>{const b=COUNTIES[(i+1)%87];return [row(a,b),row(b,a)];})].join('\n');
describe('Gopher 003 graph',()=>{
 test('87 unique GEOIDs and names',()=>{expect(COUNTIES).toHaveLength(87);expect(new Set(COUNTIES.map(x=>x.id)).size).toBe(87);expect(new Set(COUNTIES.map(x=>x.name)).size).toBe(87);expect(COUNTIES.find(x=>x.name==='Stearns').id).toBe('27145');});
 test('synthetic ring handshake',()=>expect(practiceGraph().stats()).toMatchObject({nodes:87,edges:87,degreeSum:174,meanDegree:2,connected:true,authority:false}));
 test('shortest path wraps and self path',()=>{const g=practiceGraph();expect(g.shortestPath('27001','27173')).toEqual(['27001','27173']);expect(g.shortestPath('27001','27001')).toEqual(['27001']);});
 test('disconnected path is null',()=>expect(createGraph([]).shortestPath('27001','27003')).toBeNull());
 test('invalid endpoints and self loops rejected',()=>{expect(()=>createGraph([['27001','99999']])).toThrow();expect(()=>createGraph([['27001','27001']])).toThrow();});
 test('Census-format import remains unauthenticated',()=>expect(importCensus(fixture()).mode).toBe('USER_IMPORTED_CENSUS_FORMAT_UNAUTHENTICATED'));
 test('reject incomplete, asymmetric and malformed data',()=>{const rows=fixture().split('\n');expect(()=>importCensus(rows.slice(0,3).join('\n'))).toThrow();expect(()=>importCensus(rows.slice(0,-1).join('\n'))).toThrow();expect(()=>importCensus(fixture().replace('Aitkin County','Fake County'))).toThrow();});
 test('four learning levels and blank gate',()=>{const g=practiceGraph();const q=[1,2,3,4].map(l=>graphQuestion(g,'27001','27173',l));expect(q.map(x=>x.answer)).toEqual([2,1,174,0]);expect(gradeGraph(q[3],' ').status).toBe('INVALID_ANSWER');expect(gradeGraph(q[3],'0').status).toBe('PRACTICE_CORRECT');expect(gradeGraph(q[0],'3').status).toBe('PRACTICE_INCORRECT');});
});

test('national isolated county rows do not reject Minnesota graph',()=>{expect(importCensus(fixture()+'\nIsland County, XX|99999|||').stats().edges).toBe(87);expect(()=>importCensus(fixture()+'\nAitkin County, MN|27001|||')).toThrow();});
test('header spacing and safe integer length validation',()=>{expect(importCensus(fixture().replace(header,' County Name | County GEOID | Neighbor Name | Neighbor GEOID | Length ')).stats().edges).toBe(87);expect(()=>importCensus(fixture().replace('|0\n','|999999999999999999999\n'))).toThrow();});
