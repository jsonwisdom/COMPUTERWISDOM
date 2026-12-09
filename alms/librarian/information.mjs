// Exact finite binary joint distribution; shared observation or conditionally independent errors.
export function informationExperiment(accuracy,shared=false,order=[0,1,2,3,4,5,6],options={}){
 if(!Number.isFinite(accuracy)||accuracy<0.5||accuracy>1||typeof shared!=='boolean'||order.length!==7||new Set(order).size!==7||order.some(i=>!Number.isInteger(i)||i<0||i>6))throw Error('Invalid experiment');
 const reliability=options.reliability??Array(7).fill(accuracy),common=options.common??0,costs=options.costs??Array(7).fill(1);
 if(reliability.length!==7||reliability.some(v=>!Number.isFinite(v)||v<0||v>1)||!Number.isFinite(common)||common<0||common>0.5||costs.length!==7||costs.some(v=>!Number.isFinite(v)||v<0)||shared&&(common!==0||options.reliability!==undefined))throw Error('Invalid observer options');
 const rows=[];
 for(let x=0;x<2;x++)for(let y=0;y<128;y++){
 let p=.5;
 if(shared){p*=y===0||y===127?((y===127?1:0)===x?accuracy:1-accuracy):0}
 else {let a=1-common,b=common;for(let i=0;i<7;i++){const match=((y>>i)&1)===x;a*=match?reliability[i]:1-reliability[i];b*=match?1-reliability[i]:reliability[i]}p*=a+b}
 if(p)rows.push({x,y,p});
 }
 const entropy=p=>p===0||p===1?0:-p*Math.log2(p)-(1-p)*Math.log2(1-p);
 const values=Array.from({length:128},(_,mask)=>{
 const bins=new Map();
 for(const r of rows){const k=r.y&mask,b=bins.get(k)||[0,0];b[r.x]+=r.p;bins.set(k,b)}
 let h=0;for(const [a,b] of bins.values())h+=(a+b)*entropy(a/(a+b));return 1-h;
 });
 let mask=0;const marginal=order.map(i=>{const before=values[mask];mask|=1<<i;return {i,bits:values[mask]-before}});
 const factorial=n=>{let v=1;for(let i=2;i<=n;i++)v*=i;return v};
 const fair=Array.from({length:7},(_,i)=>{let bits=0;for(let m=0;m<128;m++)if(!(m&(1<<i))){const k=m.toString(2).replace(/0/g,'').length;bits+=factorial(k)*factorial(6-k)/factorial(7)*(values[m|(1<<i)]-values[m])}return {i,bits}});
 const bins=new Map();for(const r of rows){const b=bins.get(r.y)||[0,0];b[r.x]+=r.p;bins.set(r.y,b)}
 let brier=0,logLoss=0;const posterior=[];for(const [y,[a,b]] of bins){const mass=a+b,q=b/mass;brier+=a*q*q+b*(1-q)**2;if(a)logLoss-=a*Math.log2(1-q);if(b)logLoss-=b*Math.log2(q);posterior.push({y,mass,q})}
 return {authority:false,accuracy,shared,order,reliability,common,costs,brier,logLoss,posterior,acquisitionCost:costs.reduce((a,b)=>a+b,0),marginalCostEfficiency:marginal.map(v=>({i:v.i,bitsPerCost:costs[v.i]>0?v.bits/costs[v.i]:null})),mass:rows.reduce((s,r)=>s+r.p,0),joint:rows,mutualInformation:values[127],conditionalEntropy:1-values[127],marginal,fair};
}
