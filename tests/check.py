import json,hashlib,csv,math
from pathlib import Path as P
D=P('experiments')
read=lambda f:json.loads((D/f).read_text())
def digest():
    report=read('report.json')
    for v in report['summary'].values():v.pop('cpuSeconds')
    h=hashlib.sha256(json.dumps(report,sort_keys=True).encode())
    h.update((D/'decisions.csv').read_bytes())
    return h.hexdigest()
if not __debug__:raise RuntimeError('assertions required')
assert digest()==P('deps/outcome.sha256').read_text().strip()
rows=list(csv.DictReader((D/'decisions.csv').open()))
assert len(rows)==10800
for p in read('report.json')['summary']:
    v=[float(r['holdout_nrmse']) for r in rows if r['policy']==p and r['budget']=='5']
    assert len(v)==300 and math.isclose(sum(v)/300,read('report.json')['summary'][p]['nrmse'][3])
for i,counts in enumerate(read('random.json')):
    actual=[0]*14
    for r in rows:
        if r['policy']=='random' and int(r['budget'])==i+1:actual[int(r['action'])]+=1
    assert actual==counts
print('Matched frozen outcomes, 10800 decision rows, 5 random histograms')
