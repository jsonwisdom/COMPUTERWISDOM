import {informationExperiment} from './information.mjs';
import {integrateVerlet} from './recovered-integrators.mjs';
import {sha256,canonical} from './librarian.mjs';
export function maxwellExperiment(seed=42,accuracy=.8){
 if(!Number.isInteger(seed)||seed<0||seed>4294967295||!Number.isFinite(accuracy)||accuracy<.5||accuracy>1)throw Error('Invalid experiment');
 let state=seed>>>0;const random=()=>{state=(Math.imul(state,1664525)+1013904223)>>>0;return state/4294967296};
 const particles=[];let before=0,after=0,maxDrift=0,correct=0;
 for(let i=0;i<128;i++){const x=random()<.5?0:1,v=x?2:1,y=random()<accuracy?x:1-x;const p=integrateVerlet(0,v,1,0,.01,100);const e0=v*v/2,e1=(p.x*p.x+p.v*p.v)/2;before+=e0;after+=e1;maxDrift=Math.max(maxDrift,Math.abs(e1-e0));correct+=Number(x===y);particles.push({x,y,initialEnergy:e0,finalEnergy:e1})}
 const info=informationExperiment(accuracy,true);
 const payload={authority:false,synthetic:true,seed,accuracy,particles,correct,energyBefore:before,energyAfter:after,numericalResidual:after-before,maxDrift,informationBits:128*info.mutualInformation,residualBits:128*info.conditionalEntropy,measurementDissipationAssumed:0,erasedUnbiasedMemoryBits:128,idealResetJoules:128*1.380649e-23*300*Math.LN2,temperatureK:300,physicalUnits:'oscillator energy in dimensionless units; not comparable to reset joules',sortingWork:null,netWork:null,thermodynamicClosure:false};
 return {...payload,receipt:sha256(canonical(payload))};
}
