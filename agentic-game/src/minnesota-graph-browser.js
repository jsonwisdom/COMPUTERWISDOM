import {COUNTIES,practiceGraph,importCensus,graphQuestion,gradeGraph} from './minnesota-graph.js';
const $=id=>document.getElementById(id),names=new Map(COUNTIES.map(c=>[c.id,c.name]));
let graph=practiceGraph(),question,epoch=0;
const vocab={Civics:'Jurisdiction: an area or scope of legal authority.',Education:'School district: a local education jurisdiction, not necessarily a county.',Energy:'Grid: connected equipment for delivering electricity.',Healthcare:'Service area: where a provider serves people, not necessarily a county.',Banking:'Service network: connected branches or institutions; adjacency is not ownership.',Transportation:'Lane-mile: one mile of one traffic lane; county adjacency is not a road route.'};
for(const id of ['from','to'])for(const c of COUNTIES){const o=document.createElement('option');o.value=c.id;o.textContent=c.name+' · '+c.id;$(id).append(o);}
$('from').value='27145';$('to').value='27009';
function draw(a,neighbors){const svg=$('network');svg.replaceChildren();const ns='http://www.w3.org/2000/svg';function node(tag,attrs,content){const n=document.createElementNS(ns,tag);for(const [k,v] of Object.entries(attrs))n.setAttribute(k,v);if(content)n.textContent=content;svg.append(n);}
 const cx=320,cy=180;neighbors.forEach((id,i)=>{const t=2*Math.PI*i/neighbors.length-Math.PI/2,x=cx+215*Math.cos(t),y=cy+125*Math.sin(t);node('line',{x1:cx,y1:cy,x2:x,y2:y});node('circle',{cx:x,cy:y,r:9});node('text',{x,y:y+23,'text-anchor':'middle'},names.get(id));});node('circle',{cx,cy,r:15,class:'center'});node('text',{x:cx,y:cy+33,'text-anchor':'middle'},names.get(a));}
function render(){const a=$('from').value,b=$('to').value,s=graph.stats(),n=graph.neighbors(a),p=graph.shortestPath(a,b);
 $('mode').textContent=graph.mode==='SYNTHETIC_PRACTICE_ONLY'?'SYNTHETIC PRACTICE — invented links':'USER-IMPORTED CENSUS FORMAT — source not authenticated';
 $('stats').textContent=s.nodes+' nodes · '+s.edges+' edges · mean degree '+s.meanDegree.toFixed(3);
 $('vocab').textContent=vocab[$('domain').value];$('neighbors').textContent='Linked nodes: '+(n.map(id=>names.get(id)).join(', ')||'none');
 $('route').textContent='Shortest graph path: '+(p?p.map(id=>names.get(id)).join(' → ')+' ('+(p.length-1)+' edges)':'unreachable');draw(a,n);
 question=graphQuestion(graph,a,b,Number($('level').value));$('question').textContent=question.prompt;$('answer').value='';$('feedback').textContent='';
}
for(const id of ['from','to','level','domain'])$(id).addEventListener('change',render);
$('quiz').addEventListener('submit',e=>{e.preventDefault();const r=gradeGraph(question,$('answer').value);$('feedback').textContent=r.status==='INVALID_ANSWER'?'Enter a nonnegative whole number.':(r.status==='PRACTICE_CORRECT'?'Correct! ':'Not yet. Answer: '+r.answer+'. ')+r.explanation;});
$('file').addEventListener('change',async()=>{const ticket=++epoch,f=$('file').files[0];if(!f)return;try{if(f.size>5000000)throw Error('File exceeds 5 MB');const imported=importCensus(await f.text());if(ticket!==epoch)return;graph=imported;$('import-status').textContent='Format and graph checks passed. Origin and completeness of edges are not authenticated.';render();}catch(e){if(ticket!==epoch)return;graph=practiceGraph();$('import-status').textContent='Import rejected: '+e.message+'; reverted to practice network.';render();}});
$('practice').addEventListener('click',()=>{epoch++;graph=practiceGraph();$('file').value='';$('import-status').textContent='Practice network restored.';render();});render();
