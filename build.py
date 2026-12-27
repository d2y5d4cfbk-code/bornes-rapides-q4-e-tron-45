"""Construit les données : seules les bornes CCS >= 40 kW, publiques, qui se sont signalées « en service » depuis 7 jours au plus."""
import csv,json,re,glob,shutil,math,os,statistics as st,collections as C,datetime as D
B=os.path.dirname(os.path.abspath(__file__));R=B+'/raw/'
now=D.datetime.fromtimestamp(os.path.getmtime(R+'dyn.csv'),D.timezone.utc)
nid=lambda s:re.sub(r'[^A-Z0-9]','',s.upper())
dyn={}
for r in csv.DictReader(open(R+'dyn.csv')):
    try:t=D.datetime.fromisoformat(r['horodatage'].replace('Z','+00:00'))
    except ValueError:continue
    if not t.tzinfo:t=t.replace(tzinfo=D.timezone.utc)
    k=nid(r['id_pdc_itinerance'])
    if k not in dyn or t>dyn[k][0]:dyn[k]=(t,r['etat_pdc'],r['etat_prise_type_combo_ccs'])
ocm=C.defaultdict(list)   # contributions directes (fournisseur 1), en service, DC >= 40 kW
for f in glob.glob(R+'ocm-export/data/FR/*.json'):
    o=json.load(open(f))
    if o.get('DataProviderID')!=1 or o.get('StatusTypeID') not in(50,None) or not any((c.get('PowerKW')or 0)>=40 for c in o.get('Connections')or[]):continue
    a=o['AddressInfo'];ocm[round(a['Latitude'],2),round(a['Longitude'],2)].append((a['Latitude'],a['Longitude']))
def near(la,lo):
    for i in(-1,0,1):
        for j in(-1,0,1):
            for a,b in ocm.get((round(round(la,2)+i/100,2),round(round(lo,2)+j/100,2)),()):
                if math.hypot((a-la)*111200,(b-lo)*111200*math.cos(math.radians(la)))<200:return 1
    return 0
rej=C.Counter();S={};pts=C.defaultdict(list);seen=set()
com={c['code']:c for c in json.load(open(R+'communes-insee.json')) if c['type'] in('commune-actuelle','arrondissement-municipal')}
for r in csv.DictReader(open(R+'stat.csv')):
    try:la=float(r['consolidated_latitude']);lo=float(r['consolidated_longitude'])
    except ValueError:continue
    ok=r['consolidated_is_lon_lat_correct'].lower()=='true';ins=r['code_insee_commune']
    if ok:pts[ins].append((la,lo))
    try:kw=float(r['puissance_nominale'])
    except ValueError:continue
    if kw>1000:kw/=1000
    if r['prise_type_combo_ccs'].lower()!='true' or kw<40:continue
    rej['declares']+=1;k=nid(r['id_pdc_itinerance'])
    if k in seen:rej['doublon']+=1;continue
    seen.add(k);d=dyn.get(k)
    if not ok:rej['coordonnees douteuses']+=1;continue
    if r['condition_acces']!='Accès libre' or r['station_deux_roues'].lower()=='true':rej['acces reserve']+=1;continue
    if not d:rej['aucun etat transmis']+=1;continue
    if d[1]!='en_service' or d[2]=='hors_service':rej['hors service ou inconnu']+=1;continue
    if (now-d[0]).total_seconds()>7*86400:rej['signal de plus de 7 jours']+=1;continue
    rej['VERIFIES']+=1
    op=(r['nom_enseigne'] or r['nom_operateur']).split('|')[0].strip()
    s=S.setdefault((op.lower(),round(la,3),round(lo,3)),dict(la=la,lo=lo,op=op,nm=r['nom_station'].strip(),ad=r['adresse_station'].strip(),ins=ins,h=r['horaires'].strip(),p=C.defaultdict(list),t=d[0]))
    s['p'][round(kw)].append(k);s['t']=max(s['t'],d[0])
def hrs(h):
    if h in('24/7','Mo-Su 00:00-23:57','Mo-Su 00:00-00:00','Mo-Su 00:00-23:59'):return '24'
    if len(h)>=45:return 'horaires limités'
    if sum(d in h for d in('Mo','Tu','We','Th','Fr','Sa','Su'))==7:h='tous les jours '+re.sub(r'^[A-Za-z, -]+','',h)
    for x,y in zip(('Mo','Tu','We','Th','Fr','Sa','Su'),('lu','ma','me','je','ve','sa','di')):h=re.sub(r'\b'+x+r'\b',y,h)
    return h
geo=json.load(open(R+'com.geojson'));G=C.defaultdict(list)   # commune déduite des coordonnées : le code INSEE déclaré est parfois faux
for f in geo['features']:
    g=f['geometry']
    if not g:continue
    for P in([g['coordinates']] if g['type']=='Polygon' else g['coordinates']):
        r=P[0];x=[p[0] for p in r];y=[p[1] for p in r];b=(min(x),max(x),min(y),max(y))
        for i in range(int(b[0]*10//1),int(b[1]*10//1)+1):
            for j in range(int(b[2]*10//1),int(b[3]*10//1)+1):G[i,j].append((b,r,f['properties']['nom']))
def commune(la,lo):
    for b,r,n in G[int(lo*10//1),int(la*10//1)]:
        if b[0]<=lo<=b[1] and b[2]<=la<=b[3]:
            c=False
            for p,q in zip(r,r[1:]):
                if(p[1]>la)!=(q[1]>la) and lo<(q[0]-p[0])*(la-p[1])/(q[1]-p[1])+p[0]:c=not c
            if c:return n
    return ''
out=[]
for s in S.values():
    cn=commune(s['la'],s['lo']) or com.get(s['ins'],{}).get('nom','')
    nm=s['nm'] if s['op'].lower() in s['nm'].lower() else (s['op']+' '+s['nm']).strip()
    if re.search(r'/[A-Za-z0-9]{5,}$|[0-9a-f]{12,}|[¬©√]',nm):nm=(re.sub(r'\s*(/|\|).*','',s['op'])+' '+cn).strip()
    out.append([round(s['la'],5),round(s['lo'],5),nm[:80],s['ad'][:90],[[k,len(i),i] for k,i in sorted(s['p'].items(),reverse=True)],cn,hrs(s['h']),int(s['t'].timestamp()),near(s['la'],s['lo'])])
def centre(r):
    A=x=y=0
    for p,q in zip(r,r[1:]):
        a,b,c,d=*p[:2],*q[:2];k=a*d-c*b;A+=k;x+=(a+c)*k;y+=(b+d)*k
    return (abs(A),x/(3*A),y/(3*A)) if A else (0,*r[0][:2])
centres={}   # centre de chaque commune
for f in geo['features']:
    g=f['geometry']
    if g:
        _,x,y=max(centre(p[0]) for p in ([g['coordinates']] if g['type']=='Polygon' else g['coordinates']));centres[f['properties']['code']]=(y,x)
big={'75056':'751','69123':'6938','13055':'132'};pos={}
for i in com:
    p=pts.get(i) or [x for k,v in pts.items() if i in big and k.startswith(big[i]) for x in v]
    if i in centres and i not in big:pos[i]=centres[i]
    elif p:pos[i]=(st.median(a for a,_ in p),st.median(b for _,b in p))
cp=C.defaultdict(list)
for i,p in pos.items():
    for z in com[i].get('codesPostaux',[]):cp[z].append(p)
V=[]
for i,c in com.items():
    z=c.get('codesPostaux',[]);p=pos.get(i);ap=0
    if not p:
        q=[x for y in z for x in cp.get(y,[])]
        if not q:continue
        p=(st.mean(a for a,_ in q),st.mean(b for _,b in q));ap=1
    V.append([c['nom'],' '.join(z),round(p[0],4),round(p[1],4),c.get('population',0),ap])
n=rej['VERIFIES']
if n<15000:raise SystemExit(f'Seulement {n} bornes vérifiées : données officielles incomplètes, rien n\'est produit.')
meta=dict(t=int(now.timestamp()),decl=rej['declares'],ok=n,src='Bornes : Base nationale des IRVE (transport.data.gouv.fr), données statiques et dynamiques. Recoupement : Open Charge Map, contributeurs CC BY 4.0. Communes : IGN et INSEE, via france-geojson.')
def w(p,x):open(p,'w').write(x)
def rows(a):return '[\n'+',\n'.join(json.dumps(x,ensure_ascii=False,separators=(',',':')) for x in a)+'\n]'
pub=[[*s[:4],[p[:2] for p in s[4]],*s[5:]] for s in out]
w(B+'/site/stations.json',rows(pub));w(B+'/site/communes.json',rows(V));w(B+'/site/meta.json',json.dumps(meta,ensure_ascii=False))
h=open(B+'/site/index.html').read();data='<script>self.DATA='+json.dumps(dict(d=dict(s=out,**meta),v=V),ensure_ascii=False,separators=(',',':')).replace('<','\\u003c')+'</script>'
assert '<!--DATA-->' in h
os.makedirs(B+'/autonome',exist_ok=True);
# Icône et installation sur l'écran d'accueil : version hébergée seulement.
tete='<link rel="manifest" href="manifest.webmanifest"><link rel="apple-touch-icon" href="icone-180.png"><link rel="icon" href="icone-192.png"><meta name="theme-color" content="#0046ad"><meta name="apple-mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-title" content="Bornes Q4"></head>'
assert h.count('</head>')==1
P=open(B+'/site/parcours.html').read();J=open(B+'/site/parcours.js').read()+open(B+'/site/photo.js').read()
for m,x in(('<!--ONGLETS-->','<div class="tabs"><button type="button" id="m1" aria-pressed="true">Autour de moi</button><button type="button" id="m2" aria-pressed="false">Parcours</button></div>'),
 ('<!--PARCOURS-->',P),('<!--PHOTO-->',open(B+'/site/photo.html').read()),('/*PARCOURS*/',J),
 ('<div class="hero" id="hero">','<div id="pres1" class="tr"></div><div class="hero" id="hero">'),
 ('<!--ARRETS-->','<section class="tr"><div id="pres" hidden><h2>Votre feuille de route</h2><div id="plist"></div></div><div id="zone" hidden><h2 id="zt"></h2><p class="note" id="zn" role="status"></p><div id="zl"></div></div><details><summary>Régler sur la consommation réelle de ma voiture</summary><p class="note">Après un trajet, reportez ce que l\'Audi affichait.</p><div class="mes"><div><label for="c1">Batterie au départ (%)</label><input type="text" inputmode="numeric" id="c1"></div><div><label for="c2">Batterie à l\'arrivée (%)</label><input type="text" inputmode="numeric" id="c2"></div><div><label for="c3">Distance (km)</label><input type="text" inputmode="decimal" id="c3"></div><button type="button" id="cok">Enregistrer</button></div><p id="cmsg" role="status"></p></details><p class="note">Les arrêts sont des stations vérifiées, ouvertes 24 h/24 et, si possible, avec au moins 4 bornes. Comptés : 5 min par arrêt pour se brancher. Non comptés : trafic, attente et relief. L\'occupation affichée est celle de maintenant, pas celle de votre arrivée. Pour calculer la route, votre départ et votre arrivée sont envoyés au service public de l\'IGN.</p></section>')):
    assert h.count(m)==1,m
    h=h.replace(m,x)
h=h.replace('<div id="pres1" class="tr"></div>','<div class="tr" id="pw"><div class="hero" id="phero"></div></div>')
w(B+'/autonome/index.html',h.replace('</head>',tete).replace('<!--DATA-->',data))
shutil.copytree(R+'ocr',B+'/autonome/ocr',dirs_exist_ok=True)
for f in glob.glob(B+'/icones/*'):shutil.copy(f,B+'/autonome')
print(rej,len(out),'stations',len(V),'communes',sum(v[5] for v in V),'approx; OCM',sum(s[8] for s in out),'; n par ocm src',sum(map(len,ocm.values())))
