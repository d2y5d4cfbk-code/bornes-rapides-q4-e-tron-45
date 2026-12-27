"""Compare deux relevés (raw/dyn.csv puis raw/dyn2.csv) : une station libre l'est-elle encore plus tard ? À lancer depuis la racine."""
import csv,json,re,os,datetime as D,collections as C
h=open('autonome/index.html').read();i=h.index('self.DATA=')+10;d=json.JSONDecoder().raw_decode(h[i:])[0]['d']['s']
ids={k for s in d for p in s[4] for k in p[2]}
def load(f):
    m={}
    for r in csv.DictReader(open(f)):
        k=re.sub(r'[^A-Z0-9]','',r['id_pdc_itinerance'].upper())
        if k not in ids:continue
        try:t=D.datetime.fromisoformat(r['horodatage'].replace('Z','+00:00'))
        except ValueError:continue
        t=t if t.tzinfo else t.replace(tzinfo=D.timezone.utc)
        if k not in m or t>m[k][0]:m[k]=(t,r['etat_pdc'],r['occupation_pdc'])
    return m
a,b=load('raw/dyn.csv'),load('raw/dyn2.csv');now=D.datetime.now(D.timezone.utc)
print(now,'fichier1',D.datetime.fromtimestamp(os.path.getmtime('raw/dyn.csv'),D.timezone.utc),len(ids),len(b))
print('occupation',C.Counter(v[2] for v in b.values()))
mx=lambda m:sorted(v[0] for v in m.values() if v[0]<=now)[-1]
print('plus recent horodatage',mx(a),mx(b),'futurs',sum(v[0]>now for v in b.values()))
for o in('libre','occupe'):
    g=[(now-v[0]).total_seconds()/60 for v in b.values() if v[2]==o];g.sort()
    print(o,len(g),{x:round(100*sum(y<=x for y in g)/len(g)) for x in(5,15,30,60,180,1440)},'mediane min',round(g[len(g)//2]))
print('changement d occupation',sum(a[k][2]!=b[k][2] for k in b if k in a),'horodatage change',sum(a[k][0]!=b[k][0] for k in b if k in a))
S=C.Counter()
for s in d:
    k=[x for p in s[4] for x in p[2]];n=sum(a[x][2]=='libre' for x in k if x in a);m=sum(b[x][2]=='libre' for x in k if x in b)
    if n:g='1' if n==1 else '2-3' if n<4 else '4+';S[g,'n']+=1;S[g,'encore libre']+=m>0
for g in('1','2-3','4+'):print('stations avec',g,'libres au premier relevé:',S[g,'n'],'-> encore au moins une libre',round(100*S[g,'encore libre']/S[g,'n'],1),'%')
