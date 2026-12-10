
const $=id=>document.getElementById(id);
let lesson;
async function init(){
 const response=await fetch('./data/minnesota/gopher-curriculum-v1.json');
 if(!response.ok)throw Error('Curriculum unavailable');
 const bytes=await response.arrayBuffer();
 const digest=Array.from(new Uint8Array(
 await crypto.subtle.digest('SHA-256',bytes)),
 b=>b.toString(16).padStart(2,'0')).join('');
 if(digest!=='f2d42c9a417a7ec4671166aba629104227113e9fea314e2c32af81500098ced6')
 throw Error('Curriculum integrity mismatch');
 const data=JSON.parse(new TextDecoder().decode(bytes));
 if(data.length!==6033)throw Error('Invalid curriculum size');
 for(const [id,key] of [['real-county','county'],['real-topic','topic']]){
 for(const v of [...new Set(data.map(r=>r[key]))].sort())
 $(id).add(new Option(v,v));
 }
 function next(){
 const pool=data.filter(r=>r.county===$('real-county').value &&
 r.topic===$('real-topic').value);
 lesson=pool[Math.floor(Math.random()*pool.length)];
 $('real-question').textContent=lesson?.question??'No source data';
 $('real-answer').value='';
 $('real-feedback').textContent='';
 $('real-source').textContent=lesson?
 JSON.stringify(lesson.source):'';
 }
 $('real-next').onclick=next;
 $('real-county').onchange=next;
 $('real-topic').onchange=next;
 $('real-check').onclick=()=>{
 const v=$('real-answer').value.trim();
 if(!lesson||! /^-?\d+(\.\d{1,2})?$/.test(v))return;
 $('real-feedback').textContent=Number(v)===Number(lesson.answer)?
 'Correct!':'Review: '+lesson.answer+' '+lesson.unit;
 };
 next();
}
init().catch(e=>$('real-question').textContent=e.message);
