import {createMinnesotaSession,DOMAINS} from './minnesota-session.js';
const $=id=>document.getElementById(id);
const icons=['🏛️','🎓','⚡','🏥','🏦','🚗'];
let session=createMinnesotaSession(), domain='All';
const nav=$('domains'),select=$('challenge'),answer=$('answer'),feedback=$('feedback');
function stats(){
  const p=session.progress();
  $('points').textContent=p.points;$('correct').textContent=p.correct;
  $('capacity').textContent=p.capacity.toLocaleString('en-US');
  $('progress').max=p.practiceChallenges;$('progress').value=p.attempted;
  $('progress-text').textContent=p.attempted+' / '+p.practiceChallenges+' practice challenges attempted · '+p.qualifiedCartridges+' qualified by this game · design capacity is not inventory';
}
function showResult(r){
  feedback.textContent=(r.correct?'✓ Correct!':'Not yet — keep learning.')+' (+'+r.wisdomPoints+' practice points) '+r.explanation+' Watch for: '+r.trap;
}
function renderQuestion(){
  const c=session.questions(domain).find(c=>c.id===select.value);
  if(!c)return;
  $('lesson-heading').textContent=c.domain+' · Level '+c.level+' · '+c.county;
  $('prompt').textContent=c.prompt;$('unit').textContent='('+c.unit+')';
  answer.value='';feedback.textContent='';
  const r=session.result(c.id);answer.disabled=!!r;$('submit').disabled=!!r;
  if(r)showResult(r);
}
function renderList(){
  nav.replaceChildren();
  ['All',...DOMAINS].forEach((d,i)=>{
    const b=document.createElement('button');b.type='button';b.textContent=(i?icons[i-1]+' ':'🐿️ ')+d;
    b.setAttribute('aria-pressed',String(d===domain));
    b.addEventListener('click',()=>{domain=d;renderList();nav.children[i]?.focus();});
    nav.append(b);
  });
  select.replaceChildren();
  session.questions(domain).forEach(c=>{const o=document.createElement('option');o.value=c.id;o.textContent=c.id+' · '+c.domain+' · L'+c.level+(session.result(c.id)?' · done':'');select.append(o);});
  renderQuestion();stats();
}
select.addEventListener('change',renderQuestion);
$('answer-form').addEventListener('submit',e=>{
  e.preventDefault();const r=session.submit(select.value,answer.value);
  if(r.status==='INVALID_ANSWER'){feedback.textContent='Enter a valid number to continue.';answer.focus();return;}
  if(r.status==='ALREADY_ANSWERED')return;
  showResult(r);answer.disabled=true;$('submit').disabled=true;
  const o=select.selectedOptions[0];if(o)o.textContent+=' · done';stats();$('next').focus();
});
$('next').addEventListener('click',()=>{
  const all=session.questions(domain),current=all.findIndex(c=>c.id===select.value);
  const pending=[...all.slice(current+1),...all.slice(0,current+1)].find(c=>!session.result(c.id));
  if(pending){select.value=pending.id;renderQuestion();answer.focus();return;}
  const global=session.questions().find(c=>!session.result(c.id));
  if(global){domain='All';renderList();select.value=global.id;renderQuestion();answer.focus();}
  else feedback.textContent+=' All seven practice challenges attempted. Replay to start again.';
});
$('reset').addEventListener('click',()=>{session=createMinnesotaSession();domain='All';renderList();answer.focus();});
renderList();
