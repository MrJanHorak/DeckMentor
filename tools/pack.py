"""Build a self-contained offline practice edition and a source distribution."""
from pathlib import Path
import zipfile, base64, json
root=Path(__file__).resolve().parents[1]
dist=root/'dist'
dist.mkdir(exist_ok=True)
page=(root/'web/index.html').read_text(encoding='utf8')
for name in ['lessons','tracks']:
    page=page.replace('@'+name+'@',(root/f'content/{name}.json').read_text(encoding='utf8'))
page=page.replace('@audio@',json.dumps([base64.b64encode(p.read_bytes()).decode() for p in sorted((root/'content').glob('*.wav'))]))
page=page.replace('@explorer@',(root/'web/explorer.js').read_text(encoding='utf8'))
page=page.replace('@listen@',(root/'web/listen.js').read_text(encoding='utf8'))
page=page.replace('@transitions@',(root/'web/transitions.js').read_text(encoding='utf8'))
page=page.replace('@planner@',(root/'web/planner.js').read_text(encoding='utf8'))
page=page.replace('@timeline@',(root/'web/timeline.js').read_text(encoding='utf8'))
page=page.replace('@review@',(root/'web/review.js').read_text(encoding='utf8'))
page=page.replace('@tempo@',(root/'web/tempo.js').read_text(encoding='utf8'))
page=page.replace('@harmony@',(root/'web/harmony.js').read_text(encoding='utf8'))
page=page.replace('@pads@',(root/'web/pads.js').read_text(encoding='utf8'))
page=page.replace('@openformat@',(root/'web/openformat.js').read_text(encoding='utf8'))
page=page.replace('@progress@',(root/'web/progress.js').read_text(encoding='utf8'))
page=page.replace('@preflight@',(root/'web/preflight.js').read_text(encoding='utf8'))
page=page.replace('@party@',(root/'web/party.js').read_text(encoding='utf8'))
page=page.replace('@midi@',(root/'web/midi.js').read_text(encoding='utf8'))
page=page.replace('@phrases@',(root/'web/phrases.js').read_text(encoding='utf8'))
page=page.replace('@challenge@',(root/'web/challenge.js').read_text(encoding='utf8'))
page=page.replace('@effects@',(root/'web/effects.js').read_text(encoding='utf8'))
page=page.replace('@downbeat@',(root/'web/downbeat.js').read_text(encoding='utf8'))
page=page.replace('@grid@',(root/'web/grid.js').read_text(encoding='utf8'))
page=page.replace('@timing@',(root/'web/timing.js').read_text(encoding='utf8'))
page=page.replace('@script@',(root/'web/studio.js').read_text(encoding='utf8'))
(dist/'DeckMentor.html').write_text(page,encoding='utf8')
with zipfile.ZipFile(dist/'DeckMentor-source.zip','w',zipfile.ZIP_DEFLATED) as z:
    for folder in ['docs','web','content','src','tests','tools']:
        for p in (root/folder).glob('*'):
            if p.is_file(): z.write(p,'DeckMentor/'+str(p.relative_to(root)))
    for n in ['README.md','LICENSE','LICENSE-Mixxx','.gitignore','CMakeLists.txt']:
        if (root/n).exists(): z.write(root/n,'DeckMentor/'+n)

# Include corresponding sources so the portable studio can be shared offline.
(dist/'Quick-start.txt').write_bytes((root/'docs/Quick-start.txt').read_bytes())
with zipfile.ZipFile(dist/'DeckMentor-offline.zip','w') as bundle:
    bundle.write(dist/'DeckMentor.html','DeckMentor.html',zipfile.ZIP_DEFLATED)
    bundle.write(dist/'Quick-start.txt','Quick-start.txt',zipfile.ZIP_DEFLATED)
    bundle.write(dist/'DeckMentor-source.zip','DeckMentor-source.zip')
