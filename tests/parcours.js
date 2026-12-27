// Appelle le vrai service d'itinéraire de l'IGN ; l'état des bornes vient de raw/dyn.csv.
const {chromium}=require('playwright'),http=require('http'),fs=require('fs'),ROOT=require('path').join(__dirname,'..');
const s=http.createServer((q,r)=>{r.setHeader('content-type','text/html');r.end(fs.readFileSync(ROOT+'/autonome/index.html'))}).listen(0);
const T=[['lilas',48.8799,2.4170,'aeroport orly',22,'10',0],['lilasAR',48.8799,2.4170,'aeroport orly',22,'10',1],['orly22loin',48.4469,1.4892,'aeroport orly',22,'10',0],['orlyAR',48.0733,-0.7669,'Orly',80,'20',1],['long',48.8566,2.3522,'Marseille',90,'20',0],['bas',45.75,4.85,'Biarritz',25,'10',0]];
(async()=>{const b=await chromium.launch(process.env.PX?{proxy:{server:process.env.PX}}:{});
await Promise.all(T.map(async([n,la,lo,d,soc,res,ar])=>{const c=await b.newContext({viewport:{width:390,height:844},permissions:['geolocation'],geolocation:{latitude:la,longitude:lo},ignoreHTTPSErrors:false});const p=await c.newPage();p.on('pageerror',e=>console.log(n,'ERR',e.message));
 await p.route('**/*googleapis*/**',r=>r.abort());await p.route('**/consolidation-nationale*',r=>r.fulfill({path:ROOT+'/raw/dyn.csv',headers:{'access-control-allow-origin':'*'}}));
 // Node relaie l'IGN pour passer par le proxy de la machine de test
 await p.route('https://data.geopf.fr/**',async r=>{const{execFile}=require('child_process');execFile('curl',['-s','-m','25',r.request().url()],{maxBuffer:5e7},(e,o)=>e?r.abort():r.fulfill({body:o,contentType:'application/json',headers:{'access-control-allow-origin':'*'}}))});
 await p.goto(`http://localhost:${s.address().port}/`);await p.waitForFunction(()=>document.getElementById('msg').textContent.startsWith('Ma position'));await p.waitForTimeout(800);
 await p.click('#m2');await p.fill('#dest',d);await p.waitForTimeout(2500);const sg=(await p.innerText('#dsug')).split('\n').slice(0,4);await p.locator('#dsug button').first().click();
 await p.evaluate(v=>{const e=document.getElementById('soc');e.value=v;e.dispatchEvent(new Event('input'))},soc);await p.selectOption('#res',res);if(ar)await p.check('#ar');
 const t=Date.now();await p.click('#pgo');await p.waitForFunction(()=>!document.getElementById('pgo').disabled,null,{timeout:45000});
 console.log('\n==',n,(Date.now()-t)/1000+'s',sg.join(' | '),'\n',await p.innerText('#pmsg'),'\n SANS',(await p.innerText('#psans')).replace(/\n/g,' / '),'\n',(await p.innerText('#phero')).replace(/\n+/g,' / '),'\n',(await p.innerText('#plist')).replace(/\n+/g,' / '),'\n Z',(await p.innerText('#zone')).replace(/\n+/g,' / ').slice(0,420),'\n debord',await p.evaluate(()=>document.documentElement.scrollWidth-innerWidth));

 if(n==='lilas'){await p.click('summary');await p.fill('#c1','80');await p.fill('#c2','50');await p.fill('#c3','100');await p.click('#cok');console.log('CONSO',await p.innerText('#cmsg'),await p.inputValue('#cons'));await p.reload();await p.waitForTimeout(1500);console.log('RETENUE',await p.inputValue('#cons'),await p.inputValue('#dest'));await p.click('#m2');await p.click('#pgo');await p.waitForFunction(()=>!document.getElementById('pgo').disabled)}
 await p.screenshot({path:`${ROOT}/raw/p-${n}.png`,fullPage:true})}));await b.close();s.close()})()
