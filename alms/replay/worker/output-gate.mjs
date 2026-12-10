// Independent terminal contract: no producer import, I/O, scheduling or retry.
const PIN='5373fd2f6dac7bdc67cbd3e72478b6388bf86dee5f32db4c34ffebb38649f150';
const RESULT='0f8b2f52bc591f29b8b442ab04ea3e0d1808eb2a198ec8375af8cc6fce971b98';
const indexes=['NOT_INDEXED_IN_MASTER_TABLE','MATCH_REQUIRES_NAMESPACE_REVIEW'];
const stages=['BINDINGS','R2_GET','R2_HASH','REPLAY','D1_DIAGNOSTIC'];
const keys=(x,k)=>Object.keys(x).sort().join('|')===k.split(' ').sort().join('|');
export function verifyOutput(x){
  const rejected=()=>Object.freeze({status:'HOLD',stage:'OUTPUT_GATE',authority:false,production:'HOLD'});
  if(!x||typeof x!=='object'||x.authority!==false||x.production!=='HOLD')return rejected();
  if(x.status==='PASS_RECEIPT_REPLAY_ONLY'&&keys(x,'status index_status receipt_sha256 result_sha256 document_records linked_findings independent_factual_validation original_pdf_revalidation authority production wall_ms')&&x.receipt_sha256===PIN&&x.result_sha256===RESULT&&x.document_records===7&&x.linked_findings===7&&x.independent_factual_validation==='UNKNOWN'&&x.original_pdf_revalidation==='NOT_EXECUTED'&&indexes.includes(x.index_status)&&Number.isFinite(x.wall_ms)&&x.wall_ms>=0)return Object.freeze({...x});
  if(x.status==='HOLD'&&keys(x,'status stage index_status authority production')&&stages.includes(x.stage)&&['NOT_CHECKED','HOLD_INDEX_CONFLICT',...indexes].includes(x.index_status))return Object.freeze({...x});
  return rejected();
}
