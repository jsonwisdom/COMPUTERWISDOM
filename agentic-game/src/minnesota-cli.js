import readline from 'node:readline/promises';
import {stdin as input, stdout as output} from 'node:process';
import {listMinnesotaChallenges, gradeMinnesotaAnswer, minnesotaDesignProgress} from './minnesota.js';

const rl=readline.createInterface({input,output});
try {
  const p=minnesotaDesignProgress();
  console.log('\n🐿️ MINNESOTA GOPHER MATH — RePlay Wisdom Factory');
  console.log(`87 counties × 6 domains × 4 levels = ${p.capacity} potential slots.`);
  console.log('SYNTHETIC PRACTICE ONLY. Points are not proof, money, or tokens.');
  let points=0, solved=0;
  for (const c of listMinnesotaChallenges()) {
    console.log(`\n[${c.id}] ${c.domain} L${c.level} — ${c.county}\n${c.prompt}`);
    let r;
    while (true) {
      const a=await rl.question('Answer (number, or "skip"): ');
      if(a.trim().toLowerCase()==='skip') break;
      r=gradeMinnesotaAnswer(c.id,a);
      if(r.status!=='INVALID_ANSWER') break;
      console.log('Please enter a number or type skip.');
      r=undefined;
    }
    if(!r) continue;
    points+=r.wisdomPoints;
    if(r.correct) solved+=1;
    console.log(`${r.correct?'✓ CORRECT':'× NOT YET'} (+${r.wisdomPoints} practice points)`);
    console.log(r.explanation);
    console.log(`Watch for: ${r.trap}`);
  }
  console.log(`\nSession: ${solved} / ${p.practiceChallenges} correct. Practice points: ${points}.`);
  console.log('PASS is not VERIFIED. No real-world claim was authenticated.');
} finally {rl.close();}
