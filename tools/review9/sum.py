import json,sys,collections,statistics as st
rows=[]
for f in sys.argv[1:]:
    for l in open(f):
        try: rows.append(json.loads(l))
        except: pass
g=collections.OrderedDict()
seen_=set()
for r in rows:
    k=(r['file'],r['who'],r['seed'])
    if k in seen_: continue
    seen_.add(k); g.setdefault((r['file'],r['who']),[]).append(r)
def rg(x): 
    x=[y for y in x if y is not None]
    return f"{min(x)}..{max(x)} med {st.median(x)}" if x else '-'
for k,v in g.items():
    e=[r for r in v if 'error' in r]
    v=[r for r in v if 'error' not in r]
    win=[r for r in v if r['outcome']=='complete' and r['done']]
    print('==',k,'n',len(v),'err',len(e),'won',len(win),'t',rg([r['t'] for r in win]),'peak',collections.Counter(r['peak'] for r in v),'spotted',rg([r['spotted'] for r in v]),'tumbles',rg([r['tumbles'] for r in v]))
    print('   grades',dict(collections.Counter((r.get('grade'),r.get('approach')) for r in v)))
    for r in v:
        if r not in win: print('   LOST',r['seed'],r['outcome'],r['done'],r['t'],str(r.get('log') or r.get('lastPrompts'))[:700])
    if k[1]!='pilot' and v:
        for key in ('bare','wait','same','block'):
            m=max(v,key=lambda r:r[key][0]); print('   ',key,rg([r[key][0] for r in v]),'e.g.',m[key],m['seed'])
        print('    bareBefore',rg([r['bareBefore'] for r in v]),'worstWait',rg([r['worstWait'] for r in v]),'emptied',rg([r['emptied'] for r in v]),'answers',rg([len(r['answers']) for r in v]))
        objs=collections.OrderedDict()
        for r in v:
            for o,(s,t) in r['obj'].items(): objs.setdefault(o+':'+s,[]).append(t)
        print('    obj',{o:(len(t),rg(t)) for o,t in objs.items()})
        hz=collections.OrderedDict()
        for r in v:
            seen=set()
            for t,n,c,p in r['haz']:
                hz.setdefault(n,[0,0]); hz[n][1]+=1
                if n not in seen: hz[n][0]+=1; seen.add(n)
        print('    haz (starts,total)',{n:tuple(c) for n,c in hz.items()})
        print('    plates',{p:(len([1 for r in v if p in r['plates']]),rg([round(r['plates'][p],1) for r in v if p in r['plates']])) for p in ('jets','helis','sam','tank')})
        print('    batt',[r['batt'] for r in v] if k[0]=='free' else '', 'letter',collections.Counter(bool(r.get('asked')) for r in v) if k[0]=='m4' else '')
        if k[0]=='m7': print('   chase',[(r.get('chase'),r.get('seenOff'),r['tally'].get('cuffed'),r['tally'].get('chalked')) for r in v])
