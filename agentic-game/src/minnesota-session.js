import {listMinnesotaChallenges,gradeMinnesotaAnswer,minnesotaDesignProgress} from './minnesota.js';
export const DOMAINS=Object.freeze(['Civics','Education','Energy','Healthcare','Banking','Transportation']);
export function createMinnesotaSession(){
  const challenges=listMinnesotaChallenges();
  const results=new Map();
  return Object.freeze({
    questions(domain='All'){return challenges.filter(c=>domain==='All'||c.domain===domain).map(c=>({...c}));},
    submit(id,candidate){
      if(results.has(id)) return {status:'ALREADY_ANSWERED',...{wisdomPoints:0}};
      const r=gradeMinnesotaAnswer(id,candidate);
      if(r.status==='INVALID_ANSWER') return {...r,authority:false,qualified:false,provenance:'SYNTHETIC_PRACTICE_ONLY'};
      results.set(id,Object.freeze({...r}));
      return {...r};
    },
    result(id){const r=results.get(id);return r?{...r}:null;},
    progress(){const records=[...results.values()];return {...minnesotaDesignProgress(),attempted:records.length,correct:records.filter(r=>r.correct).length,points:records.reduce((s,r)=>s+r.wisdomPoints,0),authority:false};}
  });
}
