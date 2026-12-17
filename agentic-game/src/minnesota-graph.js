// County labels: Census TIGERweb ACS26. Edges are either synthetic or user-imported.
export const SOURCE='https://www2.census.gov/geo/docs/reference/county_adjacency/county_adjacency2026.txt';
export const COUNTIES=Object.freeze('Aitkin|Anoka|Becker|Beltrami|Benton|Big Stone|Blue Earth|Brown|Carlton|Carver|Cass|Chippewa|Chisago|Clay|Clearwater|Cook|Cottonwood|Crow Wing|Dakota|Dodge|Douglas|Faribault|Fillmore|Freeborn|Goodhue|Grant|Hennepin|Houston|Hubbard|Isanti|Itasca|Jackson|Kanabec|Kandiyohi|Kittson|Koochiching|Lac qui Parle|Lake|Lake of the Woods|Le Sueur|Lincoln|Lyon|McLeod|Mahnomen|Marshall|Martin|Meeker|Mille Lacs|Morrison|Mower|Murray|Nicollet|Nobles|Norman|Olmsted|Otter Tail|Pennington|Pine|Pipestone|Polk|Pope|Ramsey|Red Lake|Redwood|Renville|Rice|Rock|Roseau|St. Louis|Scott|Sherburne|Sibley|Stearns|Steele|Stevens|Swift|Todd|Traverse|Wabasha|Wadena|Waseca|Washington|Watonwan|Wilkin|Winona|Wright|Yellow Medicine'.split('|').map((name,i)=>Object.freeze({name,id:String(27001+i*2)})));
const ids=COUNTIES.map(c=>c.id), names=new Map(COUNTIES.map(c=>[c.id,c.name]));
export function createGraph(edges,mode='SYNTHETIC_PRACTICE_ONLY'){
 const adj=new Map(ids.map(id=>[id,new Set()]));
 for(const [a,b] of edges){if(!adj.has(a)||!adj.has(b)||a===b)throw Error('Invalid edge');adj.get(a).add(b);adj.get(b).add(a);}
 const neighbors=id=>{if(!adj.has(id))throw Error('Unknown county');return [...adj.get(id)].sort();};
 function shortestPath(a,b){
  neighbors(a);neighbors(b);const queue=[a],prev=new Map([[a,null]]);
  for(let i=0;i<queue.length;i++){const u=queue[i];if(u===b){const path=[];for(let v=b;v!==null;v=prev.get(v))path.unshift(v);return path;}for(const v of neighbors(u))if(!prev.has(v)){prev.set(v,u);queue.push(v);}}
  return null;
 }
 const degreeSum=ids.reduce((s,id)=>s+neighbors(id).length,0);
 return Object.freeze({mode,neighbors,shortestPath,stats:()=>({nodes:ids.length,edges:degreeSum/2,degreeSum,meanDegree:degreeSum/ids.length,connected:ids.every(id=>shortestPath(ids[0],id)!==null),authority:false,qualified:false})});
}
export function practiceGraph(){return createGraph(ids.map((id,i)=>[id,ids[(i+1)%ids.length]]));}
export function importCensus(text){
 const lines=text.replace(/^\uFEFF/,'').trim().split(/\r?\n/);
 if(lines.shift().split('|').map(s=>s.trim().toLowerCase()).join('|')!=='county name|county geoid|neighbor name|neighbor geoid|length')throw Error('Unexpected Census header');
 const seen=new Map(),covered=new Set();
 for(const line of lines){
  const p=line.split('|').map(s=>s.trim());if(p.length!==5||!/^\d{5}$/.test(p[1]))throw Error('Malformed row');
  // National files can contain isolated counties with blank neighbor fields.
  if(!p[2]&&!p[3]&&!p[4]&&!p[1].startsWith('27'))continue;
  if(!p[2]||!/^\d{5}$/.test(p[3])||!/^\d+$/.test(p[4])||!Number.isSafeInteger(Number(p[4])))throw Error('Malformed row');
  const [an,a,bn,b,len]=p;
  for(const [id,label] of [[a,an],[b,bn]])if(id.startsWith('27')&&(!names.has(id)||label!==names.get(id)+' County, MN'))throw Error('County ID/name mismatch: '+id);
  if(!a.startsWith('27')||!b.startsWith('27'))continue;
  if(a===b)throw Error('Self edge');const key=a+':'+b;if(seen.has(key))throw Error('Duplicate direction');seen.set(key,Number(len));covered.add(a);covered.add(b);
 }
 if(covered.size!==87)throw Error('Incomplete Minnesota node coverage');
 const edges=[];for(const [key,len] of seen){const [a,b]=key.split(':');if(seen.get(b+':'+a)!==len)throw Error('Missing or mismatched reverse edge');if(a<b)edges.push([a,b]);}
 const g=createGraph(edges,'USER_IMPORTED_CENSUS_FORMAT_UNAUTHENTICATED');
 if(!g.stats().connected)throw Error('Disconnected county graph');return g;
}
export function graphQuestion(graph,a,b,level){
 const path=graph.shortestPath(a,b),s=graph.stats();
 if(level===1)return {prompt:'How many neighbors does the starting node have?',answer:graph.neighbors(a).length,explanation:'Degree counts incident edges, not people.'};
 if(level===2)return {prompt:'How many edges are in a shortest path between your selected nodes?',answer:path?path.length-1:null,explanation:'Count edges, not nodes. A graph path is not a driving route.'};
 if(level===3)return {prompt:'Given '+s.edges+' undirected edges, what is the sum of all node degrees?',answer:s.degreeSum,explanation:'Each edge contributes two endpoints: 2 × E.'};
 if(level===4)return {prompt:'How many independent sources does this graph alone authenticate?',answer:0,explanation:'A graph calculation is not source authentication.'};
 throw Error('Unknown level');
}
export function gradeGraph(q,value){if(q.answer===null||typeof value!=='string'||value.trim()===''||!/^\d+$/.test(value.trim()))return {status:'INVALID_ANSWER',authority:false,qualified:false};return {status:Number(value)===q.answer?'PRACTICE_CORRECT':'PRACTICE_INCORRECT',answer:q.answer,explanation:q.explanation,authority:false,qualified:false};}
