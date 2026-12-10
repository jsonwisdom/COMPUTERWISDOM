import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
const raw=readFileSync(new URL('./watchdog-original.mjs',import.meta.url));
const digest=createHash('sha256').update(raw).digest('hex');
if(digest!=='d46889c4692067e51abb306dc137a11ad938573e73b17df0cca34455a59d8a7e')throw Error('DEPLOYED_SOURCE_DRIFT');
const base=await import('./watchdog-original.mjs');
const candidate=await import('./worker.mjs');
if(candidate.default.fetch!==base.default.fetch||typeof candidate.default.scheduled!=='function'||candidate.verifyMaster!==base.verifyMaster||candidate.anchors!==base.anchors)throw Error('EXPORT_PARITY');
console.log('PINNED_ORIGINAL_EXPORT_PARITY: PASS');
