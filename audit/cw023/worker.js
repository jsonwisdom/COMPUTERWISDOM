/* CW023: read-only naming/NVIDIA capability register. No authority, keys, RPC, or signing. */
const record = Object.freeze({
schema:"CW023_NAMING_DEPENDENCY_AUDIT_V1",authority:false,signing:false,mode:"read-only",verified_ownership:false,
names:[
{name:"jsonwisdom.com",system:"DNS",status:"HOLD",dependencies:["domain registrar","authoritative DNS","Cloudflare zone","origin"],note:"Zone active at last readback; DNSSEC pending."},
{name:"jaywisdom.eth",system:"ENS",status:"HOLD",dependencies:["Ethereum L1","ENS registry","resolver","authorized wallet"]},
{name:"jaywisdom.base.eth",system:"Basenames/ENS",status:"HOLD",dependencies:["Ethereum L1 ENS registry","Base L2 registration","CCIP-Read gateway","authorized wallet"],note:"Not Stacks BNS (.btc) nor discontinued Base Name Service."}
],
skills:[
{name:"nemo-retriever",source:"NVIDIA/skills",runtime:"Python CLI or Retriever service",deployed:false,worker_executable:false},
{name:"rag-eval",source:"NVIDIA/skills",runtime:"Python/RAG service and evaluator",deployed:false,worker_executable:false},
{name:"skillevaluator",source:"NVIDIA/skills",runtime:"Python CLI; Docker/LLM for live evaluations",deployed:false,worker_executable:false}
],
controls:{wallet_calls:false,external_requests:false,independent_replay:"HOLD",onchain_checks:"HOLD"}});
function json(payload,status=200){return new Response(JSON.stringify(payload,null,2),{status,headers:{"content-type":"application/json; charset=utf-8","cache-control":"no-store","x-content-type-options":"nosniff"}})}
addEventListener("fetch",event=>event.respondWith((async()=>{const req=event.request,path=new URL(req.url).pathname;if(req.method!=="GET"&&req.method!=="HEAD")return json({error:"METHOD_NOT_ALLOWED",authority:false},405);if(path==="/health")return json({status:"HOLD",mode:"read-only",authority:false});if(path==="/"||path==="/audit")return json(record);return json({error:"NOT_FOUND",authority:false},404)})()));
