// Photo ou capture : lit la batterie et l'autonomie. Tout se passe dans le téléphone, l'image n'est envoyée nulle part.
let audi=null,ocr=null;
const outil=()=>ocr||(ocr=(async()=>{if(!self.Tesseract)await new Promise((o,n)=>{const e=document.createElement('script');e.src='ocr/tesseract.min.js';e.onload=o;e.onerror=n;document.head.append(e)});
 const u=new URL('ocr/',location.href).href,w=await Tesseract.createWorker('eng',1,{workerPath:u+'worker.min.js',corePath:u,langPath:u,workerBlobURL:false});await w.setParameters({tessedit_pageseg_mode:'11'});return w})().catch(e=>{ocr=null;throw e}));
const image=f=>new Promise((o,n)=>{const i=new Image(),u=URL.createObjectURL(f);i.onload=()=>{URL.revokeObjectURL(u);o(i)};i.onerror=n;i.src=u});
// Texte noir sur fond clair, à une taille que l'outil lit bien
const prepare=(im,inv,max)=>{const W=im.naturalWidth,H=im.naturalHeight,k=Math.min(2,max/Math.max(W,H)),c=document.createElement('canvas');c.width=W*k;c.height=H*k;const x=c.getContext('2d',{willReadFrequently:true});x.imageSmoothingQuality='high';x.drawImage(im,0,0,c.width,c.height);const d=x.getImageData(0,0,c.width,c.height),p=d.data;let s=0;
 for(let i=0;i<p.length;i+=4){const g=.3*p[i]+.59*p[i+1]+.11*p[i+2];p[i]=g;s+=g}const sombre=s/(p.length/4)<110;for(let i=0;i<p.length;i+=4){const g=sombre!==inv?255-p[i]:p[i];p[i]=p[i+1]=p[i+2]=g}x.putImageData(d,0,0);return c};
const analyse=d=>{const w=d.words.map(z=>({t:z.text.trim(),b:z.bbox,c:z.confidence})).filter(z=>z.t),h=z=>z.b.y1-z.b.y0,L=d.lines.map(l=>({t:l.text,b:l.bbox}));
 const num=(z,max)=>{const m=z.t.replace(/[OoQ]/g,'0').replace(/[Il|]/g,'1').replace(/[.,;:]+$/,'').match(/^(\d{1,3})$/);return m&&+m[1]<=max?+m[1]:null};
 // Le nombre juste à gauche d'une unité, sur la même hauteur
 const gauche=(u,max)=>w.filter(z=>z!==u&&num(z,max)!==null&&z.b.x1<=u.b.x0+8&&u.b.x0-z.b.x1<Math.max(h(z),h(u))*2&&z.b.y0<u.b.y1+5&&z.b.y1>u.b.y0-5).sort((a,b)=>b.b.x1-a.b.x1)[0];
 const cible=b=>L.some(l=>/objectif|r[ée]gl[ée]|cible|limite|target/i.test(l.t)&&l.b.y0<b.y1&&l.b.y1>b.y0);const P=[],K=[];
 for(const z of w){let m;if((m=z.t.match(/^(\d{1,3})\s*[%]$/))&&+m[1]<=100){if(!cible(z.b))P.push([+m[1],h(z)])}else if(z.t==='%'){const g=gauche(z,100);if(g&&!cible(z.b))P.push([num(g,100),h(g)])}
  if(m=z.t.match(/^(\d{1,3})\s*km$/i))K.push([+m[1],h(z)]);else if(/^km$/i.test(z.t)){const g=gauche(z,700);if(g)K.push([num(g,700),h(g)])}}
 // L'application Audi écrit l'autonomie en très grand : à défaut de « km » lisible, prend ce nombre s'il est cohérent
 if(!K.length&&P.length){const g=w.filter(z=>num(z,700)>P[0][0]&&h(z)>P[0][1]*1.8).sort((a,b)=>h(b)-h(a))[0];if(g)K.push([num(g,700),h(g)])}
 const top=a=>a.sort((x,y)=>a.filter(z=>z[0]===y[0]).length-a.filter(z=>z[0]===x[0]).length||y[1]-x[1])[0]?.[0]??null,v=d.text.match(/il\s*y\s*a\s*[l|]?(\d{1,2})\s*(h|j)/i);
 return{p:top(P),k:top(K),age:v?+v[1]*(v[2].toLowerCase()==='j'?24:1):0}};
const lire=async f=>{const m=$('phmsg'),dit=t=>{m.hidden=false;m.textContent=t};dit(ocr?'Lecture de la photo…':'Préparation de la lecture (quelques secondes la première fois)…');
 try{const im=await image(f),w=await outil();dit('Lecture de la photo…');let r={p:null,k:null,age:0};
  for(const[inv,max]of[[false,1000],[false,1800],[true,1000]]){const a=analyse((await w.recognize(prepare(im,inv,max))).data);r={p:r.p??a.p,k:r.k??a.k,age:r.age||a.age};if(r.p!==null&&r.k!==null)break}
  if(r.p&&r.k&&(r.k/r.p<1.5||r.k/r.p>8))r.k=null; // autonomie incohérente avec la batterie : mal lue
  if(r.p===null)return dit("Je n'arrive pas à lire le pourcentage de batterie. Essayez une capture de l'application Audi, ou réglez le curseur.");
  $('soc').value=r.p;audi=r.k&&r.p>4?{p:r.p,k:r.k}:null;draw();if(cour){cour[2]=+$('soc').value;conseil()}
  dit(`Lu sur la photo : ${r.p} % de batterie${r.k?`, ${r.k} km d'autonomie`:''}. Corrigez avec le curseur si besoin.`+(r.age>1?` Attention, ces données datent de ${r.age} h : actualisez l'application Audi.`:'')+(der?' Relancez le calcul du parcours.':''))}
 catch{dit("La lecture n'a pas fonctionné. Vérifiez votre connexion et réessayez, ou réglez le curseur.")}};
$('photo').addEventListener('change',e=>{const f=e.target.files[0];e.target.value='';if(f)lire(f)});
$('soc').addEventListener('input',e=>{if(audi&&+e.target.value!==audi.p){audi=null;conseil()}});
