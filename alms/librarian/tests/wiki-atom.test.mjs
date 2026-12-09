import test from 'node:test';
import assert from 'node:assert/strict';
import {analyze} from '../librarian.mjs';
import {wikiAtoms,globalPulse} from '../wiki-atom.mjs';
import {dashboard} from '../sophia.mjs';
const sha='a'.repeat(64);
function record(id,scope='public',population='girls',consent='not_applicable'){
 return {id,source:'https://github.com/jsonwisdom/COMPUTERWISDOM/blob/abc/'+id,
 revision:'abc',content:'source-'+id,claim_id:'c',scope:'research',
 disposition:id==='a'?'PASS':'HOLD',
 sophia:{access_scope:scope,consent_status:consent,jurisdiction:'US',population_scope:population}};
}
test('fold WIKI ATOM without body, identity profile or invented authority',()=>{
 const report=analyze([record('a')]),atoms=wikiAtoms(report);
 assert.equal(atoms.length,1);
 assert.deepEqual(Object.keys(atoms[0]).slice(0,5),['id','K','P','U','C']);
 assert.equal(JSON.stringify(atoms).includes('source-a'),false);
 assert.equal(atoms[0].C.release_authorized,false);
 assert.equal(report.authority,false);
});
test('private, restricted and consent-required atoms never enter public projection',()=>{
 const input=[record('a'),record('secret','restricted'),record('consent','public','girls','granted')];
 const report=analyze(input);
 assert.deepEqual(wikiAtoms(report).map(a=>a.id),['a']);
 assert.equal(JSON.stringify(globalPulse(report)),JSON.stringify(globalPulse(report,{})));
 assert(!JSON.stringify(globalPulse(report)).includes('secret'));
});
test('only comparable population gets HOLD and cannot self-resolve',()=>{
 const report=analyze([record('a'),record('b'),record('c','public','boys')]);
 const a=wikiAtoms(report).find(x=>x.id==='a');
 assert.equal(a.U.status,'HOLD');
 assert(a.U.hold_kinds.includes('DISPOSITION_CONFLICT'));
 assert(report.flags.every(f=>f.disposition==='HOLD'));
});
test('explicit matching local authorization cannot become global publication',()=>{
 const report=analyze([record('a')]);const atom=wikiAtoms(report)[0];
 assert.equal(globalPulse(report).local_candidates.length,0);
 const stale={a:{release_authorized:true,revision:'wrong',sha256:atom.K.sha256}};
 assert.equal(globalPulse(report,stale).local_candidates.length,0);
 const matching={a:{release_authorized:true,revision:atom.P.revision,sha256:atom.K.sha256}};
 assert.equal(globalPulse(report,matching).local_candidates.length,0); // source has no independent reference
 const self=analyze([{...record('a'),claimed_sha256:atom.K.sha256}]);
 const local=globalPulse(self,matching);
 assert.equal(local.local_candidates.length,1);
 assert.equal(local.transmitted,false);
 assert.equal(local.published,false);
 assert.equal(local.independently_verified,false);
 assert.equal(local.authority,false);
});
test('dashboard local guided review uses existing LeeLoo source and accessible controls',()=>{
 const report=analyze([record('<script>')]);
 const html=dashboard(report);
 for(const s of ['LeeLoo MULTI-PASS','df984f842d7b0e2c82b9c53a7bead39edbe8b9a6',
   'type="checkbox"','aria-live="polite"','value="es"','value="hi"','value="ar"',
   'No information has been sent','replaceChildren()']) assert(html.includes(s),s);
 assert(!html.includes('source-&lt;script&gt;'));
 assert(html.includes('\\u003cscript'));
 assert(!html.includes('fetch('));
 assert(!html.includes('localStorage'));
});
test('a forged authority-bearing report fails closed',()=>{
 const report=analyze([record('a')]);
 assert.throws(()=>wikiAtoms({...report,authority:true}),/non-authoritative/);
});
