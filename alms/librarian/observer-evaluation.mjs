import {informationExperiment} from './information.mjs';
import {sha256,canonical} from './librarian.mjs';
import {integrateEulerCromer,integrateVerlet,integrateRK4} from './recovered-integrators.mjs';
export function evaluateObserver(drift=false){
 const truth={common:.15,reliability:[.8,.7,.9,.6,.8,.8,.2]};
 const order=[0,1,2,3,4,5,6],model=informationExperiment(.8,false,order,truth);
 function sample(seed,n){let state=seed>>>0;const random=()=>{state=(Math.imul(state,1664525)+1013904223)>>>0;return state/4294967296};return Array.from({length:n},()=>{const x=Number(random()<.5),flip=Number(random()<truth.common);let y=0;for(let i=0;i<7;i++)y|=(x^flip^Number(random()>=(drift&&seed===98765?1-truth.reliability[i]:truth.reliability[i])))<<i;return {x,y}})}
 const train=sample(12345,1024),holdout=sample(98765,1024);
 const reliability=order.map(i=>(1+train.filter(r=>((r.y>>i)&1)===r.x).length)/(train.length+2));
 const candidates=[{name:'independent',options:{reliability}},...Array.from({length:5},(_,i)=>{const common=(i+1)*.05;return {name:'shared-'+common,options:{common,reliability:reliability.map(p=>Math.max(.001,Math.min(.999,(p-common)/(1-2*common))))}}})];
 const fitted=candidates.map(c=>{const m=informationExperiment(.8,false,order,c.options),joint=new Map(m.joint.map(r=>[r.x*128+r.y,r.p]));return {...c,loss:train.reduce((s,r)=>s-Math.log2(Math.max(1e-15,joint.get(r.x*128+r.y)||0)),0)/train.length}}).sort((a,b)=>a.loss-b.loss);
 const learned=informationExperiment(.8,false,order,fitted[0].options);
 function score(predict){const predictions=holdout.map(({y})=>Math.max(1e-12,Math.min(1-1e-12,predict(y))));let brier=0,logLoss=0;const bins=Array.from({length:10},()=>({n:0,p:0,x:0}));predictions.forEach((p,i)=>{const x=holdout[i].x;brier+=(p-x)**2;logLoss-=x?Math.log2(p):Math.log2(1-p);const b=bins[Math.min(9,Math.floor(p*10))];b.n++;b.p+=p;b.x+=x});return {brier:brier/holdout.length,logLoss:logLoss/holdout.length,calibration:bins.map(b=>({n:b.n,p:b.n?b.p/b.n:null,observed:b.n?b.x/b.n:null}))}}
 const lookup=m=>{const map=new Map(m.posterior.map(r=>[r.y,r.q]));return y=>map.get(y)??.5};
 const physics=[integrateEulerCromer,integrateVerlet,integrateRK4].map(fn=>({name:fn.name,steps:[20,40,80].map(n=>{const r=fn(1,0,1,0,1/n,n);return {n,error:Math.hypot(r.x-Math.cos(1),r.v+Math.sin(1)),energyDrift:Math.max(...r.energies.map(e=>Math.abs(e-.5))),ops:r.ops}})}));
 const payload={authority:false,synthetic:true,drift,trainSeed:12345,holdoutSeed:98765,trainHash:sha256(canonical(train)),holdoutHash:sha256(canonical(holdout)),fitted,selected:fitted[0].name,scores:{oracle:score(lookup(drift?informationExperiment(.8,false,order,{...truth,reliability:truth.reliability.map(p=>1-p)}):model)),learned:score(lookup(learned)),consensus:score(y=>y.toString(2).replace(/0/g,'').length/7)},physics,limits:'Labels supplied by synthetic generator; finite grid, abrupt holdout reliability reversal when drift enabled; learned model stationary, no independent real-world validation or identifiability guarantee.'};
 return {...payload,receipt:sha256(canonical(payload))};
}
