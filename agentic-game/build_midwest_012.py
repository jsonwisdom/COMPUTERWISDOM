# Run in the COMPUTERWISDOM repository with both source commits available.
# python agentic-game/build_midwest_012.py NEW_OUTPUT_DIRECTORY
from pathlib import Path as P
import hashlib,subprocess,sys
d=P(sys.argv[1])
d.mkdir(parents=True,exist_ok=False)
(d/'src').mkdir()
def read(path,ref='d41ca2219e347fc141dae60c65e8f0e5589f9399'):
    return subprocess.check_output(['git','show',ref+':agentic-game/'+path])
expected={'index.html': 'bf3af6c94a75e197868e6631e68e20fdfca6ef25a4eee5011c2142b7aefd69d1', 'minnesota-arcade.html': 'fd715fd3e1d14f0b06769491bfe147dbaf9c6f72a682cb1f46d22fa1fdc79730', 'minnesota-bridge.html': '0fcc5df56d230c666c912cc83e2378b1995aad5c49ed909150d263423183d380', 'minnesota-coop.html': 'dc7bdca0d7306c1b86e35d0307574112faf05205603b3a545c16f835808df830', 'minnesota-curriculum.html': '3c84dcebf5573958b458aba3a75024e10e7c08b1f1f84ff0a461609f7d3b76f9', 'minnesota-forest.html': 'bf3af6c94a75e197868e6631e68e20fdfca6ef25a4eee5011c2142b7aefd69d1', 'minnesota-graph.html': '765eb404599f2c4d1f97a053cfc4c431a5cdcb1042422dfcec87d982751b4107', 'minnesota-learning.html': '5f2fb4798b4a92b28072e7faeeb4952367ad09ae2c55128aba98ac7c1d3b188f', 'minnesota-observatory.html': 'c152249f4eb4634fa83e3d64d433273e2397b450c6113de26407d877fe0647c1', 'minnesota-town.html': '56aa6742d7ace4bc76f15264cd8806703c1757d425e6b9c45a5b0eb94ecd15d7', 'minnesota.html': '850cc77c27c3cc7500b587b15498b1700777abd6fcca9a3dec29358b1c78e4f0', 'src/engine.js': '5d3f16fb94ab1615d8465773af7529f44dc6471ac3e6fc72fa4c9a10964e66fe', 'src/gambit-nav.js': '385674fe56cf656a59bac4b7ab200a599bafc66e367ca6d7620c216ba765e1bf', 'src/gambit.js': '129e37bb9fd31ff8dafc473e2493167cad91fa442f318da1607ccbcedd14e5e6', 'src/gopher-lessons.js': '7ef8b3df9dd65b4f7234b8e3491493f34489d6882b65449225d4f31c07defca3', 'src/minnesota-arcade-browser.js': '5a5d1055f9d492f2a25019afea50dd913a2638fe08abaaf25b8e27fccfe5b423', 'src/minnesota-arcade.js': 'bea2e05713fb183d9ab4806d89a7a07425dc88737bf8106f73d74b2a9a9c002e', 'src/minnesota-bridge-browser.js': '6105efba746c17b3f9be89685561ce8cf9251a27b7741f20774506f87d51dcb0', 'src/minnesota-bridge.js': '9ab4d1f67b8ed57350e19f3461bff96166fa9d66dc45549378b52f496df36ca9', 'src/minnesota-browser.js': '6259ba35b82a3e57b63eeac54c6efa575bde9fe004c780509daef5239a7035d3', 'src/minnesota-coop-browser.js': '7d392eb4e4a6586ccdfa80b639925500b6da150c90d7ede064de3589fb50b528', 'src/minnesota-coop.js': '81ca2eff43db8f7357ac634a6d10340c8b81d4b649e38294f57070ab22fc89a8', 'src/minnesota-curriculum-browser.js': '1230562bdeb5ed92da781338ec49aecf6a24bb1035e78f7a52a85b2116f70391', 'src/minnesota-curriculum.js': '05c29a82e57ccbc0df245dd90633b9b1e8e01e2dacfedd04505f2311bb38c014', 'src/minnesota-forest-browser.js': '25eda3a6bf7464c4ecceb4f7102fed533ae58f263fc682427c55afb98c7ac339', 'src/minnesota-forest-research.js': '700acfa65420f885387605ad5a3c15efef87b4329fc99a8d15781643c92c105e', 'src/minnesota-forest.js': '6a3837a61cc5669f54db8f9424efd597d45c3685937b7913afbed5c91b546fee', 'src/minnesota-graph-browser.js': 'bd3b69fc0e6e358ef0f8cce496ce1485961af11bec810e8a0dc88d160011577d', 'src/minnesota-graph.js': 'd9cf4232da9d255d2c0491422cdfa8fd5a3d21ccb9e8803aa8e0a69f061ff20f', 'src/minnesota-learning-browser.js': 'a9b4090dd71c7b979de171ffee15b063f6d7ca5716c55a2230eb60d0a90d8e9b', 'src/minnesota-learning.js': 'a19c34c4f26308c825d10d5bd4f6ce5e896ff5acc3df1cb0b76296311f32c850', 'src/minnesota-observatory-browser.js': 'f7662b411497d89e82e708155ff624356725d164cfd011bb7b73bfcb51f51f0f', 'src/minnesota-observatory.js': '918ca61abf4f103cc4df0d05e0be401ca4ccae8b0dad3bf7ec7ff2f0704afe98', 'src/minnesota-real-math.js': '4287da6b7a7055fd40a67f3d78e97edfbaf699b1311df7f5e51bb2b04661b734', 'src/minnesota-session.js': '5cae21632b4adc7dd8de18a331d326f183aca874dd1d5e91efbc6a9b9eaf0b0c', 'src/minnesota.js': 'e663868aac3f5beab0d8be6c169f5d9c9f533a2c8acc0f2df23ddd9e0041cad3'}
for name in expected:
    if name in ['minnesota-town.html','src/gambit-nav.js','src/gambit.js','src/gopher-lessons.js','src/minnesota-real-math.js','minnesota-arcade.html']: continue
    (d/name).write_bytes(read('minnesota-forest.html' if name=='index.html' else name,'2647f6c964c29a937519bcf8dcb7ab7269816119'))
from pathlib import Path as P
import re,json

s=read('minnesota-town.html').decode()
s=s.replace('School of Wisdom — Minnesota Edition | Jason Wisdom','Jay’s Minnesota Gambit | Minnesota Democracy on Trial').replace('⚖ GOBLIN TOWN HALL','🧀 WISCONSIN → MINNESOTA').replace('<section id="town">','''<section id="town"><div style="text-align:center"><h2>Jay’s Minnesota Gambit</h2><strong style="color:#ffcf74">From Cheese Curd to Audit Turd</strong><br><small>Minnesota Democracy on Trial · Jason Wisdom</small></div>''')
s=s.replace('<div id="evidence">','''<p id="joke" style="color:#ffdc85"></p><div id="evidence">''')
s=s.replace('<button id="sayTown">','''<details id="lanes"><summary>Three ways to check this case</summary>
<strong>🧀 Jason’s Gopher Math</strong><p id="mathTip"></p>
<strong>⚖ Minnesota Goblin Law</strong><p id="lawTip"></p>
<strong>🏛 Public Civic Infrastructure</strong><p id="civicTip"></p>
<a target="_blank" rel="noopener" href="https://www.osa.state.mn.us/reports-data-analysis/local-government/counties/">County finance reports ↗</a>
<a target="_blank" rel="noopener" href="https://mncourts.gov/access-case-records">Court records ↗</a>
<a target="_blank" rel="noopener" href="https://www.revisor.mn.gov/statutes/cite/3.972">Legislative auditor statute ↗</a>
<p>Research links only. Goblin Law is fictional. These sources do not establish what happened in a game.</p></details><button id="sayTown">''')
s=s.replace("$('townTitle').textContent=x.title","""$('townTitle').textContent=x.title
 $('joke').textContent=['Jay brought 60 curds. SHAMIR brought 70. The clerk billed for 140. Who ordered ten imaginary curds?','The clerk says the missing folder went to Wisconsin for the weekend. Got a forwarding address?','The Goblin counted everybody at the fair to figure out who ate the cheese samples.','The clerk ordered two audits. I ordered two baskets of curds. I’m still waiting for basket number two.'][caseIndex]
 $('mathTip').textContent=x.question
 $('lawTip').textContent='Fictional rule • '+benches[caseIndex]
 $('civicTip').textContent=['Ask for the original ledger and the matching reporting period. Compare both line items.','Check the portal’s coverage. Ask the records office how to access the missing item.','Find the eligibility definition and the attendance register for the same period.','Look for the issued reports and their dates alongside the requirement.'][caseIndex]""")
s=s.replace("['townTitle','evidence','floor']","['townTitle','joke','evidence','floor']").replace('>Professor help','>Professor help')
s=s.replace("$('summon').click();$('setupCW').click()","$('summon').click()")
s=s.replace('🎙 Speak to Professor','Voice input off').replace('>Restart voice check','>Sound help').replace("ui('setupCW').onclick=first","ui('setupCW').onclick=()=>guide('sound')").replace("ui('listenCW').hidden=ui('readCW').hidden=false","ui('listenCW').hidden=true;ui('readCW').hidden=false")
s=s.replace('id="listenCW"', 'id="listenCW" hidden').replace('Speech recognition unavailable. Use','Speech recognition unavailable. Use')
s=s.replace('id="labToggle" onclick="document.getElementById(\'lab\').open=!document.getElementById(\'lab\').open"','id="labToggle"')
for fn in ['resetMission','downloadReceipt','copyReceiptHash']:
 s=s.replace('onclick="'+fn+'()"','data-action="'+fn+'"')
s=s.replace('onclick="selectAnswer(\'\u0024{ch.id}\', \u0024{idx})"','data-choice="${ch.id}" data-index="${idx}"')
s=s.replace("const response=await fetch('./data/minnesota/gopher-curriculum-v1.json');if(!response.ok)throw Error();const entries=await response.json();","const entries=window.gopherLessons;")
scripts=re.findall('<script>(.*?)</script>',s,re.S)
assert len(scripts)==3
s=re.sub('<script>.*?</script>','',s,flags=re.S)
assert ' onclick=' not in s
s=s.replace('</body>','<script src="./src/gopher-lessons.js"></script><script src="./src/gambit.js"></script></body>')
(d/'minnesota-town.html').write_text(s)
(d/'src/gambit.js').write_text('\n;\n'.join(scripts)+"""
document.addEventListener('click',e=>{
 const b=e.target.closest('button');if(!b)return;
 if(b.dataset.choice)selectAnswer(b.dataset.choice,Number(b.dataset.index));
 if(b.dataset.action)({resetMission,downloadReceipt,copyReceiptHash})[b.dataset.action]();
});
""")
(d/'src/gopher-lessons.js').write_bytes(b'window.gopherLessons='+read('data/minnesota/gopher-curriculum-v1.json')+b';')
for name in ['index.html','minnesota-forest.html']:
 p=d/name
 h=p.read_text()
 if 'Minnesota Gambit' not in h:h=h.replace('</h1>','</h1><p><a style="display:inline-block;background:#ffda85;color:#251241;padding:14px;border-radius:12px;font-size:20px" href="./minnesota-town.html">🧀 Jay’s Minnesota Gambit · Cast your vote →</a></p>',1)
 p.write_text(h)
a=read('minnesota-arcade.html').decode()+'\n'
nav=re.findall('<script>(.*?)</script>',a,re.S)[0]
(d/'src/gambit-nav.js').write_text(nav)
a=re.sub('<script>.*?</script>','<script src="./src/gambit-nav.js"></script>',a,flags=re.S).replace('Enter Goblin Town Hall','Jay’s Minnesota Gambit').replace('Pass the vote','Cast your vote')
a=a.replace('<script type="module" src="./src/minnesota-real-math.js"></script>','<script src="./src/gopher-lessons.js"></script><script type="module" src="./src/minnesota-real-math.js"></script>')
(d/'minnesota-arcade.html').write_text(a)
from pathlib import Path as P
import json,base64,hashlib,gzip

(d/'src/gopher-lessons.js').write_text('window.gopherRaw='+json.dumps(read('data/minnesota/gopher-curriculum-v1.json').decode())+';')
m=read('src/minnesota-real-math.js').decode()+'\n'
m=m[:m.index(' const response')]+' const bytes=new TextEncoder().encode(window.gopherRaw);\n'+m[m.index(' const digest'):]
m=m.replace(' for(const [id,key]'," for(const [id,key]").replace(' function next(){',""" function syncMath(){
 const n=$('county').selectedOptions[0]?.textContent.replaceAll('.','')
 if([...$('real-county').options].some(x=>x.value===n))$('real-county').value=n
 next()
 }
 $('county').addEventListener('change',syncMath)
 window.addEventListener('DOMContentLoaded',()=>setTimeout(syncMath,0))
 function next(){""")
(d/'src/minnesota-real-math.js').write_text(m)
for n in ['index.html','minnesota-forest.html','minnesota-arcade.html','minnesota-town.html']:
 p=d/n;s=p.read_text().replace('Jay’s Minnesota Gambit','Jay’s Midwest Math')
 if n=='minnesota-town.html':
  s=s.replace('WISCONSIN → MINNESOTA','GOPHER · BADGER · HAWKEYE').replace('Minnesota Democracy on Trial · Jason Wisdom','Minnesota Democracy on Trial · Jay’s Minnesota Gambit').replace('id="toMath">🕶 County math','id="toMath">🕶 Jason’s Gopher Math').replace('Three ways to check this case','Gopher • Badger • Hawkeye — pick your role').replace('<details id="lanes">','<div id="teams"><button id="gop">🐾 Gopher</button> <button id="bad">🦡 Badger</button> <button id="hawk">🪶 Hawkeye</button></div><p id="tip" role="status"></p><details id="lanes">')
 p.write_text(s)
p=d/'src/gambit.js'
s=p.read_text().replace('const entries=window.gopherLessons;',"""if(await sha256Hex(window.gopherRaw)!=='f2d42c9a417a7ec4671166aba629104227113e9fea314e2c32af81500098ced6')throw Error();const entries=JSON.parse(window.gopherRaw);""")
s=s.replace('function redraw(){',"""let team=0
function teamHelp(i){
 team=i
 const roles=['gop','bad','hawk']
 roles.forEach((id,j)=>{$(id).className=j===i?'light':'';$(id).setAttribute('aria-pressed',String(j===i))})
 $('tip').textContent=['Minnesota Gopher • Run the numbers. ','Wisconsin Badger • Challenge the rule. ','Iowa Hawkeye • Trace the source. '][i]+$(['mathTip','lawTip','civicTip'][i]).textContent
}
;['gop','bad','hawk'].forEach((id,i)=>$(id).onclick=()=>teamHelp(i))
function redraw(){""").replace("$('board').textContent=","teamHelp(team);$('board').textContent=")
p.write_text(s)

for path,digest in expected.items():
    if hashlib.sha256((d/path).read_bytes()).hexdigest()!=digest: raise ValueError(path)
print('Verified',len(expected),'release files')
