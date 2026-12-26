"""Read-only paired analysis of all complete, frozen test shards."""
from pathlib import Path as P
import hashlib,json,random,math,csv,statistics as stat
from collections import defaultdict
D=P('experiments')
def load(p):return json.loads(p.read_text())
def output(p,o):p.write_text(json.dumps(o,indent=2,allow_nan=False)+'\n')
def digest(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def collect():
    for line in P('deps/freeze.sha256').read_text().splitlines():
        h,p=line.split('  ');assert digest(P(p))==h
    fp=digest(P('deps/freeze.sha256'))
    status=load(D/'status.json')
    assert status['fingerprint']==fp and not status['errors'] and not status['timeouts']
    assert sorted(status['completed']+status['resumed'])==list(range(20))
    cfg=load(P('deps/seeds.json'))
    policies=['grid','random','repeat','disagreement','coverage','ablation']
    data={p:[] for p in policies};groups=defaultdict(list);rows=[]
    for i in range(20):
        shard=load(D/'independent'/f'{i}.json')
        assert shard['fingerprint']==fp and len(shard['rows'])==15
        for obj in shard['rows']:
            j=len(rows);s=obj['system'];k=cfg[j]
            assert (s['seed'],s['family'],s['sigma'])==(k['seed'],k['family'],k['noise'])
            groups[(s['family'],s['sigma'])].append(j)
            assert sorted(policies)==sorted(r['policy'] for r in obj['runs'])
            assert len({r['records'][0]['error'] for r in obj['runs']})==1
            for r in obj['runs']:
                assert len(r['steps'])==5 and [x['b'] for x in r['records']]==list(range(6))
                assert all(math.isfinite(x['error']) for x in r['records'])
                data[r['policy']].append(r)
            rows.append(s)
    assert len(groups)==15 and all(len(g)==20 for g in groups.values())
    assert len(set(tuple(s['c']) for s in rows))==300
    return data,groups,rows,status
def mean(x):
    a=list(x);return stat.fmean(a) if a else None
def analyze():
    data,groups,rows,status=collect()
    z={'systems':len(rows),'runs':sum(map(len,data.values())),'timeouts':status['timeouts'],'errors':status['errors'],'summary':{},'coverage_minus':{},'strata':{},'examples':{}}
    with (D/'decisions.csv').open('w') as fp:
        wr=csv.writer(fp);wr.writerow(['seed','family','noise','policy','budget','support_coefficients','action','distance','locked_rmse','holdout_nrmse','linear_nrmse','decline','recovered','eligible_at_5'])
        for p,runs in data.items():
            gain=[[],[]];repeat=[]
            for s,r in zip(rows,runs):
                for i,x in enumerate(r['records']):
                    st=r['steps'][i-1] if i else {}
                    wr.writerow([s['seed'],s['family'],s['sigma'],p,i,x['c'],st.get('id'),st.get('gap'),st.get('preRMSE'),x['error'],x['linearError'],x['abstain'],x['recovered'],r['identifiable']])
                    if i>=2:
                        gain[int(st['gap']<.30)].append(r['records'][i-1]['error']-x['error'])
                        repeat.append(st['gap']==0)
            last=[r['records'][-1] for r in runs]
            elig=[x for x,r in zip(last,runs) if r['identifiable']]
            z['summary'][p]=dict(nrmse=[mean(r['records'][b]['error'] for r in runs) for b in (0,1,3,5)],
             linear=mean(x['linearError'] for x in last),decline=mean(bool(x['abstain']) for x in last),
             falseConfidence=mean(not x['abstain'] and (x['error']>.15 or s['family']=='outside') for x,s in zip(last,rows)),
             eligible=len(elig),supportRate=mean(x['recovered'] for x in elig),coefficientError=mean(x['coefficientError'] for x in elig),
             repeat=mean(repeat),near=len(gain[1])/len(repeat),nearGain=mean(gain[1]),farGain=mean(gain[0]),cpuSeconds=sum(r['cpuUs'] for r in runs)/1e6)
    err=lambda p,i:data[p][i]['records'][5]['error']
    for g,indices in groups.items():
        z['strata'][str(g)]={p:mean(err(p,i) for i in indices) for p in data}
    for p in data:
        if p=='coverage':continue
        d=[err('coverage',i)-err(p,i) for i in range(300)]
        rng=random.Random(82014)
        samples=sorted(mean(d[i] for g in groups.values() for i in rng.choices(g,k=20)) for _ in range(2000))
        z['coverage_minus'][p]=[mean(d),samples[49],samples[1949]]
    for i,s in enumerate(rows):
        c=data['coverage'][i]['records'][-1]
        if c['abstain']:label='decline'
        elif c['error']<err('grid',i):label='coverage'
        elif c['error']>err('grid',i):label='grid'
        else:continue
        z['examples'].setdefault(label,s['seed'])
    output(D/'report.json',z)
    for p,r in z['summary'].items():print(p,round(r['nrmse'][-1],6),r['decline'],r['repeat'])
    print(z['coverage_minus'],z['examples'])
if __name__=='__main__':
    if not __debug__:raise RuntimeError('assertions required')
    analyze()
