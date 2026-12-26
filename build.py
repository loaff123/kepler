from pathlib import Path as P
import json,re,zipfile
from analyze import collect,load
data,_,rows,status=collect()
cfg=load(P('deps/seeds.json'))
report=load(P('experiments/report.json'))
cases={}
for tag,seed in report['examples'].items():
    i=next(i for i,s in enumerate(rows) if s['seed']==seed)
    cases[tag]=dict(cfg=cfg[i],runs={p:data[p][i] for p in ['coverage','grid']})
    for run in cases[tag]['runs'].values():run.pop('cpuUs')
payload=dict(cases=cases,summary={k:v['nrmse'][-1] for k,v in report['summary'].items()},default=cfg[3])
def js(name):
    return re.sub('^import .*?;','',P(name).read_text(),flags=re.M).replace('export ','')
engine='\n'.join(js(p) for p in ('src/math.mjs','src/plant.mjs','src/infer.mjs','web/worker.js'))
ui=js('src/math.mjs')+'\n'+js('web/ui.js')
html=P('web/index.html').read_text().replace('/*DATA*/',json.dumps(payload,separators=(',',':'))).replace('/*ENGINE*/',engine).replace('/*UI*/',ui)
out=P('dist/kepler');out.mkdir(exist_ok=True,parents=True)
(out/'index.html').write_text(html)
(out/'.nojekyll').write_text('')
(out/'NOTICE.txt').write_text(P('NOTICE.txt').read_text())
with zipfile.ZipFile('dist/Kepler-Preview.zip','w') as z:
    for f in sorted(out.iterdir()):
        assert f.name in ['index.html','NOTICE.txt','.nojekyll']
        z.writestr(zipfile.ZipInfo(f.name,(2026,12,27,0,0,0)),f.read_bytes(),compress_type=zipfile.ZIP_DEFLATED)
