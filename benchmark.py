"""Small controlled stress test, not a population estimate."""
import json
from engine import BASE,inspect,select,draft
from make_demo import story

rows=inspect(BASE/'demo/relay.mp4',(BASE/'demo/relay.srt').read_text(encoding='utf8'),'TikTok')
targets={2,5,7}
results=[]
for scenario in ['original','flash','noisy_caption','missing_caption','static_reveal']:
    case=[dict(x) for x in rows]
    # Feature-level perturbations only. Labels fixed from the script.
    if scenario=='flash':case[1]['visual']=100
    if scenario=='noisy_caption':case[3]['text']=100
    if scenario=='missing_caption':case[7]['text']=0
    if scenario=='static_reveal':case[7]['visual']=0
    for x in case:x['blend']=round(.55*x['text']+.45*x['visual'])
    for strategy in ['text','visual','blend']:
        ids=[r['id'] for r in select(case,strategy,15)]
        results.append(dict(scenario=scenario,strategy=strategy,windows=ids,hits=len(targets.intersection(ids))))
print(results,flush=True)
path=BASE/'docs/experiment.json'
path.write_text(json.dumps(results,indent=2))
from writer import generate
from engine import render
import shutil
folder=BASE/'runs/bench'
folder.mkdir(exist_ok=True)
shutil.copyfile(BASE/'demo/relay.mp4',folder/'source.mp4')
scripts={}
for style in ['suspense','recap','fast']:
    script=draft(select(rows,'blend',15),'TikTok',style,True)
    scripts[style]=script
    print(style,[s['line'] for s in script],flush=True)
    if style=='suspense':
        render(folder,script,True)
        for name in ['clip.mp4','clip.srt','timeline.json']:
            shutil.copyfile(folder/name,BASE/'demo'/name)
(BASE/'docs/narration.json').write_text(json.dumps(scripts,ensure_ascii=False,indent=2),encoding='utf8')
