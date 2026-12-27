// Parcours : itinéraire IGN, puis choix des arrêts qui donnent le temps total le plus court.
const IGN='https://data.geopf.fr/',PK='borne-q4-parcours';let cour=null,dest=null,dh=[],pbusy=false;
const fixe=x=>x.toFixed(5);
const itin=async pts=>{const m=pts.slice(1,-1).map(p=>fixe(p[1])+','+fixe(p[0])).join('|'),a=pts[0],b=pts[pts.length-1];
 const r=await fetch(`${IGN}navigation/itineraire?resource=bdtopo-osrm&profile=car&optimization=fastest&geometryFormat=geojson&getSteps=false&getBbox=false&distanceUnit=kilometer&timeUnit=minute&start=${fixe(a[1])},${fixe(a[0])}&end=${fixe(b[1])},${fixe(b[0])}${m?'&intermediates='+m:''}`);
 if(!r.ok)throw Error('itineraire');const j=await r.json();return{km:j.distance,min:j.duration,g:j.geometry.coordinates,p:j.portions.map(x=>({km:x.distance,min:x.duration}))}};
// Durées de charge cumulées, par puissance de borne
const cum={},ct=(a,b,kw)=>{if(b<=a)return 0;const t=cum[kw]||(cum[kw]=(()=>{const o=[0];for(let s=0;s<100;s++)o.push(o[s]+NET*.6/(Math.min(kw,C[s])*.95));return o})());return t[b]-t[a]};
const ARRET=5; // minutes pour se garer, brancher, repartir
// Programmation dynamique. nd : départ, stations et passages dans l'ordre, arrivée. leg(i,j) : {km,min} ou null.
const optimise=(nd,leg,soc,res,cons,bas)=>{const L=nd.map(()=>new Map()),E=nd.length-1;L[0].set(soc,{t:0});
 for(let i=0;i<E;i++){let mt=Infinity;const st=nd[i].s;for(const a of[...L[i].keys()].sort((x,y)=>y-x)){const l=L[i].get(a);if(l.t>=mt)continue;mt=l.t;
  const deps=st?[]:[a];if(st&&a<90)for(let d=Math.min(90,Math.ceil((a+20)/5)*5);d<=90;d+=5)deps.push(d); // au moins 20 % par arrêt
  for(const d of deps){const c=st?ct(a,d,nd[i].kw)+ARRET:0;for(let j=i+1;j<=E;j++){const g=leg(i,j);if(!g)continue;const r=Math.floor(d-g.km*cons/NET);if(r<bas)  {if(g.km*cons/NET>95)break;continue}if(j===E&&r<res)continue;const t=l.t+c+g.min,o=L[j].get(r);if(!o||t<o.t)L[j].set(r,{t,i,a,d,c})}}}}
 let b=null,k=0;for(const[r,l]of L[E])if(!b||l.t<b.t){b=l;k=r}if(!b)return null;
 const o=[{n:E,arr:k}];let l=b;while(l.i!==undefined){o.unshift({n:l.i,arr:l.a,dep:l.d,c:l.c});l=L[l.i].get(l.a)}return{t:b.t,o,fin:k}};
const candidats=(R,ban,nmin,off)=>{const c=[];let k0=0,g0=0;const cu=[0];for(let i=1;i<R.g.length;i++)cu.push(cu[i-1]+hav(R.g[i-1][1],R.g[i-1][0],R.g[i][1],R.g[i][0]));const f=R.km/cu[cu.length-1];
 for(const p of R.p){const P=[];let last=-9;for(let i=g0;i<R.g.length;i++){const k=cu[i]*f;if(k>k0+p.km+.01){g0=i;break}if(k-last>.4){P.push([R.g[i][1],R.g[i][0],k]);last=k}}
  const cs=Math.cos(P[0][0]*Math.PI/180);let a=90,b=-90,x=180,y=-180;for(const q of P){a=Math.min(a,q[0]);b=Math.max(b,q[0]);x=Math.min(x,q[1]);y=Math.max(y,q[1])}
  for(const s0 of S){if(s0[0]<a-.05||s0[0]>b+.05||s0[1]<x-.07||s0[1]>y+.07||ban.has(s0)||s0[6]!=='24'||(+$('ver').value>1&&!s0[8]))continue;const s=now(s0);if(!s)continue;
   const kw=s[4][0][0],n=s[4].filter(z=>z[0]>=Math.min(150,kw)).reduce((q,z)=>q+z[1],0);if(kw<100||n<nmin)continue;
   let m=1e9,km=0;for(const q of P){const u=(q[0]-s0[0])*111.2,v=(q[1]-s0[1])*111.2*cs,d=u*u+v*v;if(d<m){m=d;km=q[2]}}m=Math.sqrt(m);if(m>off)continue;
   const tot=km*R.min/R.km;if(live&&!s.free&&s.occ&&tot<45)continue; // complète maintenant et bientôt atteinte
   c.push({s,s0,kw,n,km,off:m,det:m*2*1.3/45*60+1})}k0+=p.km}
 const B={};for(const x of c)(B[Math.floor(x.km/8)]??=[]).push(x);return Object.values(B).flatMap(b=>b.sort((x,y)=>x.det+ct(15,70,x.kw)-(y.det+ct(15,70,y.kw))).slice(0,4))};
const planifie=async(A,Z,ar,soc,res,cons,dit,vu)=>{const pts=ar?[A,Z,A]:[A,Z],R=await itin(pts);vu(R);const ban=new Set();let best=null;
 const via=ar?[{via:1,la:Z[0],lo:Z[1],km:R.p[0].km,off:0,det:0}]:[];
 for(let tour=0;tour<7;tour++){let p=null,nd,mini;
  for(const[n,o,bas]of[[4,4,12],[2,6,12],[1,8,6]]){mini=bas-2;nd=[{km:0,off:0,det:0},...[...candidats(R,ban,n,o),...via].sort((a,b)=>a.km-b.km),{km:R.km,off:0,det:0}];
   const leg=(i,j)=>{const a=nd[i],b=nd[j],k=b.km-a.km;return{km:k+(a.off+b.off)*1.3,min:k*R.min/R.km+(a.det+b.det)/2}};p=optimise(nd,leg,soc,res,cons,bas);if(p)break}
  if(!p)break;
  // Recalcul sur la vraie route : écarte par exemple une aire située du mauvais côté de l'autoroute.
  const ch=p.o.map(x=>nd[x.n]).filter((x,i,a)=>x.s);if(!ch.length&&!best)return{R,o:[],t:R.min,km:R.km,fin:p.fin,V:R};
  if(!ch.length)break;
  const ord=[...ch,...via].sort((a,b)=>a.km-b.km);dit(`Vérification de la route avec ${ch.length} arrêt${ch.length>1?'s':''}…`);
  const V=await itin([A,...ord.map(x=>x.via?[x.la,x.lo]:x.s),pts[pts.length-1]]);
  const n2=[{},...ord,{}],q=optimise(n2,(i,j)=>j===i+1?V.p[i]:null,soc,res,cons,mini);
  if(q){const c={R,V,t:q.t,km:V.km,fin:q.fin,o:q.o.slice(1,-1).map((x,i)=>({...x,x:n2[x.n],leg:V.p[i]})).concat({arr:q.fin,leg:V.p[V.p.length-1],end:1})};if(!best||c.t<best.t)best=c}
  // Détour réel de chaque arrêt, comparé à l'estimation
  let w=null,wx=q?8:-1e9;ord.forEach((x,i)=>{if(x.via)return;const a=ord[i-1]?.km??0,b=ord[i+1]?.km??R.km,e=V.p[i].min+V.p[i+1].min-(b-a)*R.min/R.km-x.det;if(e>wx){wx=e;w=x}});
  if(!w)break;ban.add(w.s0)}
 return best};
// Batterie après n minutes de charge
const apres10=(a,kw,n=10)=>{let s=Math.max(0,Math.floor(a));while(s<100&&ct(Math.max(0,Math.floor(a)),s+1,kw)<=n)s++;return s};
// Conseils : aller et aller-retour sans recharge, à la consommation choisie puis dans un cas défavorable (+20 %, au moins 28 kWh/100 km)
const conseils=(al,re,soc,cons,ar)=>{const froid=Math.max(28,cons*1.2),f=(k,c)=>Math.floor(soc-k*c/NET),v=x=>x<=0?'panne':x+' %',niv=k=>f(k,froid)>=10?2:f(k,cons)>=5&&f(k,froid)>0?1:0,A=niv(al),B=niv(al+re),arr=f(al,cons);
 const L=(n,k,z)=>`<tr><td><b>${n}</b><br>${nf(k)} km</td><td>${['Non','Juste','Oui'][z]}</td><td>${v(f(k,cons))}</td><td>${v(f(k,froid))}</td></tr>`;
 let h=`<b class="v">${['Non, il faut charger avant d\'arriver','Vous pouvez arriver sans charger, mais c\'est juste','Oui, vous pouvez arriver sans charger'][A]}</b><table><thead><tr><th>Avec ${soc} %</th><th>Sans charger ?</th><th>À la fin</th><th>Par grand froid</th></tr></thead><tbody>${L('Aller',al,A)}${L('Aller-retour',al+re,B)}</tbody></table><ul>`;
 if(audi&&audi.p===soc){const q=k=>v(Math.floor(soc-k*audi.p/audi.k));h+=`<li><b>Selon l'Audi</b> (${audi.k} km d'autonomie) : ${q(al)} à l'arrivée, ${q(al+re)} après l'aller-retour. Le tableau ci-dessus est plus prudent.</li>`}
 if(A)h+=`<li><b>Avant de partir :</b> l'Audi doit afficher au moins ${Math.ceil(al*1.5/5)*5} km d'autonomie. Sinon, chargez d'abord.</li>`;
 if(A===1)h+='<li><b>À l\'aller :</b> une courte charge vous évitera d\'arriver presque vide.</li>';
 if(A===0)h+='<li><b>À l\'aller :</b> suivez les arrêts de la feuille de route ci-dessous.</li>';
 if(B===2)h+='<li><b>Au retour :</b> pas besoin de charger non plus.</li>';
 else if(ar)h+='<li><b>Au retour :</b> il faudra charger, comme indiqué dans la feuille de route ci-dessous. Restez une dizaine de minutes si vous voulez plus de marge.</li>';
 else{const z=proches().slice(0,2),p=Math.max(5,A===0?+$('res').value:arr);h+=`<li><b>Au retour :</b> chargez avant de rentrer.`;
  if(z[0]){const fin=apres10(p,z[0].kw);h+=` Le plus pratique : ${esc(z[0].s[2])}, à ${nf(z[0].d,1)} km de l'arrivée${z[0].f===null?'':`, ${z[0].f} sur ${z[0].n} libres maintenant`}. En 10 min, vous passez de ${p} à environ ${fin} %, un peu moins si la batterie est froide.`;if(z[1])h+=` En secours : ${esc(z[1].s[2])}.`}h+='</li>'}
 return h+'</ul>'};
const heure=m=>new Date(Date.now()+m*6e4).toLocaleTimeString('fr-FR',{hour:'2-digit',minute:'2-digit'});
const carte=r=>{const g=r.V.g,st=Math.ceil(g.length/600),P=g.filter((_,i)=>i%st===0||i===g.length-1),cs=Math.cos(P[0][1]*Math.PI/180),X=P.map(p=>p[0]*cs),Y=P.map(p=>-p[1]),x0=Math.min(...X),y0=Math.min(...Y),w=Math.max(...X)-x0,h=Math.max(...Y)-y0,k=340/Math.max(w,h,1e-6),ox=(400-w*k)/2,oy=(400-h*k)/2,f=(la,lo)=>[(ox+(lo*cs-x0)*k).toFixed(1),(oy+(-la-y0)*k).toFixed(1)];
 let s=`<path d="M${P.map(p=>f(p[1],p[0]).join(' ')).join('L')}" fill="none" stroke="#fff" stroke-width="5" stroke-linejoin="round" stroke-linecap="round"/>`;const a=f(P[0][1],P[0][0]);s+=`<circle cx="${a[0]}" cy="${a[1]}" r="9" fill="#fff" stroke="#0046ad" stroke-width="3"/>`;
 const z=f(dest.la,dest.lo);s+=`<rect x="${z[0]-9}" y="${z[1]-9}" width="18" height="18" fill="#fff" stroke="#0046ad" stroke-width="3"/>`;
 let i=0;for(const o of r.o)if(o.x?.s){const[x,y]=f(o.x.s[0],o.x.s[1]);s+=`<circle cx="${x}" cy="${y}" r="15" fill="#d1001f" stroke="#fff" stroke-width="3"/><text x="${x}" y="${+y+5}" text-anchor="middle" fill="#fff">${++i}</text>`}return s};
const montre=(r,dep,ar)=>{const st=r.o.filter(o=>o.x?.s),ch=st.reduce((a,o)=>a+o.c-ARRET,0),gm=`https://www.google.com/maps/dir/?api=1&origin=${pos.la},${pos.lo}&destination=${ar?pos.la+','+pos.lo:dest.la+','+dest.lo}&travelmode=driving&waypoints=${encodeURIComponent(r.o.filter(o=>o.x).map(o=>o.x.via?dest.la+','+dest.lo:o.x.s[0]+','+o.x.s[1]).join('|')||(ar?dest.la+','+dest.lo:''))}`;
 $('phero').innerHTML=`<div class="sign"><p>${esc(dep)} vers ${esc(dest.n)}${ar?', aller-retour':''}</p><div class="big">${dur(r.t)}</div><p>${nf(r.km)} km, ${st.length?`${st.length} arrêt${st.length>1?'s':''} recharge, ${dur(ch)} de charge`:'aucun arrêt recharge nécessaire'}.</p><p>${ar?'Retour':'Arrivée'} avec environ ${r.fin} % de batterie, vers ${heure(r.t)} si vous partez maintenant.</p><div class="go"><a class="wz" target="_blank" rel="noopener" href="${st.length?waze(st[0].x.s):waze([dest.la,dest.lo])}">${st.length?'Waze vers le 1er arrêt':'Y aller avec Waze'}</a><a target="_blank" rel="noopener" href="${esc(gm)}">Tout le trajet dans Google Maps</a></div></div><svg viewBox="0 0 400 400" role="img" aria-label="Tracé du parcours, le nord en haut">${carte(r)}</svg>`;
 let i=0,t=0;const wz=(s,n)=>`<a target="_blank" rel="noopener" href="${waze(s)}" aria-label="Aller à ${esc(n)} avec Waze">Waze</a>`;
 $('plist').innerHTML=(r.o.length?r.o:[{end:1,arr:r.fin,leg:{km:r.km,min:r.t}}]).map(o=>{t+=o.leg.min;const h=heure(t),av=`<small>${nf(o.leg.km)} km, ${dur(o.leg.min)} de route, arrivée vers ${h} avec ${o.arr} %</small>`;
  if(o.end)return`<div class="i"><div class="st"><b>${ar?'Retour au départ':esc(dest.n)}</b>${av}</div>${ar?wz([pos.la,pos.lo],'départ'):wz([dest.la,dest.lo],dest.n)}</div>`;
  if(o.x.via)return`<div class="i"><div class="st"><b>${esc(dest.n)}</b>${av}</div>${wz([dest.la,dest.lo],dest.n)}</div>`;
  const s=o.x.s;t+=o.c;return`<div class="i"><div class="st"><b>${++i}. ${esc(s[2])}</b>${av}<strong>Charger ${dur(o.c-ARRET)}, jusqu'à ${o.dep} %</strong><small>${esc(s[5])}, ${o.x.n} bornes à ${o.x.kw} kW${s[4].length>1?' ou moins':''}${live?', '+occ(s).toLowerCase():''}</small></div>${wz(s,s[2])}</div>`}).join('');
 $('pres').hidden=false};
const calcule=async()=>{if(pbusy)return;if(!dest){$('pmsg').textContent="Choisissez l'arrivée dans la liste proposée.";return}pbusy=true;$('pgo').disabled=true;const dep=pos.n,ar=$('ar').checked,dit=m=>$('pmsg').textContent=m;dit('Calcul de la route…');cour=null;conseil();
 try{localStorage.setItem(PK,JSON.stringify({dest,v:{res:$('res').value,cons:$('cons').value}}))}catch{}
 try{const r=await planifie([pos.la,pos.lo],[dest.la,dest.lo],ar,+$('soc').value,+$('res').value,+$('cons').value,dit,R=>{cour=[R.p[0].km,ar?R.p[1].km:R.p[0].km,+$('soc').value,+$('cons').value,ar];conseil()});
  if(r){der=[r,dep,ar];montre(...der);dit('Parcours prêt. Relancez le calcul en route : il repartira de votre position et de votre batterie du moment.')}else{$('pres').hidden=true;dit('Aucun enchaînement de bornes vérifiées ne permet ce trajet. Partez avec plus de batterie ou baissez la réserve à l\'arrivée.')}}
 catch(e){$('pres').hidden=true;dit("Le service d'itinéraire de l'IGN ne répond pas ou ne trouve pas de route. Réessayez, avec un départ et une arrivée en France.")}pbusy=false;$('pgo').disabled=false};
const dshow=()=>{$('dsug').innerHTML=dh.map((c,i)=>`<button type="button" data-i="${i}">${esc(c.n)}</button>`).join('')};
// Stations rapides autour de l'arrivée, avec les places libres du moment
const proches=()=>{const L=S.map(s0=>({s0,d:hav(dest.la,dest.lo,s0[0],s0[1])})).filter(x=>x.d<15&&x.s0[6]==='24').map(x=>({...x,s:now(x.s0)})).filter(x=>x.s&&x.s[4].some(z=>z[0]>=150)).map(x=>{const r=x.s[4].filter(z=>z[0]>=150);return{...x,n:r.reduce((a,z)=>a+z[1],0),f:live?r.reduce((a,z)=>a+z[2],0):null,kw:Math.max(...r.map(z=>z[0]))}});
 const note=x=>x.d+(x.n<4?4:0)+(x.f===0?20:x.f!==null&&x.f<3?2:0);return L.sort((a,b)=>note(a)-note(b))};
const autour=()=>{const b=$('zone');if(!dest||!S.length){b.hidden=true;return}const L=proches();b.hidden=false;
 $('zt').textContent='Autour de '+dest.n;$('zn').textContent=live?`Places libres relevées à ${new Date().toLocaleTimeString('fr-FR',{hour:'2-digit',minute:'2-digit'})}, mises à jour toutes les 2 minutes tant que l'écran reste allumé sur cette page.`:'Occupation en direct indisponible pour le moment.';
 $('zl').innerHTML=L.slice(0,6).map(x=>`<div class="i z"><div class="st"><b>${esc(x.s[2])}</b><small>${esc(x.s[5])}, à ${nf(x.d,1)} km, jusqu'à ${x.kw} kW</small></div><div class="lb"><strong>${x.f===null?x.n:x.f+' / '+x.n}</strong><small>${x.f===null?'bornes':x.f>1?'libres':'libre'}</small></div><a target="_blank" rel="noopener" href="${waze(x.s)}" aria-label="Aller à ${esc(x.s[2])} avec Waze">Waze</a></div>`).join('')||'<p>Aucune station rapide vérifiée à moins de 15 km.</p>'};
const conseil=()=>{$('psans').hidden=!cour;if(cour)$('psans').innerHTML=conseils(...cour)};
const dtake=c=>{dest=c;cour=null;conseil();dh=[];dshow();$('dest').value=c.n;autour()};let der=null;
apres=()=>{autour();conseil();if(der){for(const o of der[0].o)if(o.x?.s0)o.x.s=now(o.x.s0)||o.x.s;montre(...der)}};let dt=0,dn=0;
const dlook=async()=>{const v=$('dest').value.trim(),q=norm(v),k=++dn;if(q.length<2){dh=[];return dshow()}
 const com=V.filter(c=>c.k.startsWith(q)||c[1].split(' ').some(z=>z.startsWith(q))).sort((a,b)=>(b.k===q)-(a.k===q)||b[4]-a[4]).slice(0,3).map(c=>({n:`${c[0]} (${c[1].split(' ')[0]})`,la:c[2],lo:c[3]}));dh=com;dshow();
 if(q.length>3)try{const j=await(await fetch(`${IGN}geocodage/search?index=address,poi&limit=5&q=${encodeURIComponent(v)}`)).json();if(k!==dn)return;
  dh=[...com,...j.features.map(f=>{const p=f.properties,one=x=>Array.isArray(x)?x[0]:x;return{n:one(p.label)||[one(p.name)||one(p.toponym),one(p.postcode),one(p.city)].filter(Boolean).join(' '),la:f.geometry.coordinates[1],lo:f.geometry.coordinates[0]}})].filter((c,i,a)=>c.n&&a.findIndex(x=>x.n===c.n)===i).slice(0,7);dshow()}catch{}};
$('dest').addEventListener('input',()=>{dest=null;clearTimeout(dt);dt=setTimeout(dlook,250)});
$('dsug').addEventListener('click',e=>{const b=e.target.closest('button');if(b)dtake(dh[b.dataset.i])});
$('pf').addEventListener('submit',async e=>{e.preventDefault();clearTimeout(dt);if(!dest){await dlook();if(dh[0])dtake(dh[0])}calcule()});
// Consommation réelle, déduite d'un trajet
const perso=k=>{let o=$('cons').querySelector('[data-p]');if(!o){o=document.createElement('option');o.dataset.p=1;$('cons').prepend(o)}o.value=k;o.textContent=`Mesurée sur ma voiture, ${nf(k,1)} kWh/100 km`};
$('cok').addEventListener('click',()=>{const a=+$('c1').value,b=+$('c2').value,k=+$('c3').value.replace(',','.'),x=Math.round((a-b)/100*NET/k*1000)/10,m=$('cmsg');
 if(!(a>b&&b>=0&&a<=100&&k>0)){m.textContent='Indiquez un pourcentage de départ plus grand que celui d\'arrivée, et la distance.';return}
 if(x<10||x>45){m.textContent=`Cela donne ${nf(x,1)} kWh/100 km, ce qui est improbable. Vérifiez les chiffres.`;return}
 perso(x);$('cons').value=x;try{localStorage.setItem(PK+'-conso',x);const s=JSON.parse(localStorage.getItem(PK))||{};s.v={...s.v,cons:String(x)};localStorage.setItem(PK,JSON.stringify(s))}catch{}m.textContent=`Votre consommation : ${nf(x,1)} kWh/100 km. Elle sera utilisée pour vos prochains parcours.`+(k<30||a-b<8?' Mesure peu précise sur un trajet court : refaites-la sur plus de 30 km.':'')});
try{const x=+localStorage.getItem(PK+'-conso');if(x>=10&&x<=45){perso(x);const s=JSON.parse(localStorage.getItem(PK));if(s?.v?.cons===String(x))$('cons').value=x}}catch{}
const mode=t=>{document.body.classList.toggle('trajet',t);$('m1').setAttribute('aria-pressed',!t);$('m2').setAttribute('aria-pressed',t)};
$('m1').addEventListener('click',()=>mode(false));$('m2').addEventListener('click',()=>mode(true));
try{const s=JSON.parse(localStorage.getItem(PK));if(s){if(s.dest&&isFinite(s.dest.la)&&isFinite(s.dest.lo))dtake(s.dest);for(const k in s.v){const e=$(k);if([...e.options].some(o=>o.value===String(s.v[k])))e.value=s.v[k]}}}catch{}
const pret=setInterval(()=>{if(S.length){clearInterval(pret);autour()}},300);
mode(false);
