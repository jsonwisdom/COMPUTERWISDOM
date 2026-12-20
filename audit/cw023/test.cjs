const assert=require('node:assert/strict');const fs=require('node:fs');const vm=require('node:vm');
const script=fs.readFileSync(__dirname+'/worker.js','utf8');let fetchHandler;
vm.runInNewContext(script,{URL,Response,addEventListener:(name,fn)=>{assert.equal(name,'fetch');fetchHandler=fn;}},{timeout:1000});
async function request(path,method='GET'){let responsePromise;fetchHandler({request:new Request('https://test.invalid'+path,{method}),respondWith:p=>responsePromise=p});const response=await responsePromise;return {response,body:await response.json()};}
(async()=>{
const audit=await request('/audit');assert.equal(audit.response.status,200);assert.equal(audit.body.authority,false);
assert.equal(audit.body.names.length,3);assert.equal(audit.body.names[2].system,'Basenames/ENS');
assert(audit.body.names[2].dependencies.includes('Ethereum L1 ENS registry'));
assert(audit.body.names.every(n=>n.status==='HOLD'));assert(audit.body.skills.every(s=>s.deployed===false&&s.worker_executable===false));
const health=await request('/health');assert.equal(health.body.status,'HOLD');
assert.equal((await request('/audit','POST')).response.status,405);
assert.equal((await request('/missing')).response.status,404);
assert.equal((await request('/')).body.schema,'CW023_NAMING_DEPENDENCY_AUDIT_V1');
console.log('CW023 11 deterministic assertions PASS; cloud deployment and on-chain ownership remain HOLD');
})().catch(e=>{console.error(e);process.exitCode=1});
