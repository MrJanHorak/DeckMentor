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
page=page.replace('@review@',(root/'web/review.js').read_text(encoding='utf8'))
page=page.replace('@timing@',(root/'web/timing.js').read_text(encoding='utf8'))
page=page.replace('@script@',(root/'web/studio.js').read_text(encoding='utf8'))
(dist/'DeckMentor.html').write_text(page,encoding='utf8')
with zipfile.ZipFile(dist/'DeckMentor-source.zip','w',zipfile.ZIP_DEFLATED) as z:
    for folder in ['docs','web','content','src','tests','tools']:
        for p in (root/folder).glob('*'):
            if p.is_file(): z.write(p,'DeckMentor/'+str(p.relative_to(root)))
    for n in ['README.md','LICENSE','LICENSE-Mixxx','.gitignore','CMakeLists.txt']:
        if (root/n).exists(): z.write(root/n,'DeckMentor/'+n)
