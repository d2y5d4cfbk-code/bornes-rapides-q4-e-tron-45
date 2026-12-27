const ROOT=require('path').join(__dirname,'..');
const {chromium}=require('playwright'),http=require('http'),fs=require('fs');
const srv=http.createServer((q,r)=>{const p=ROOT+q.url.split('?')[0].replace(/\/$/,'/index.html');try{const b=fs.readFileSync(p);r.setHeader('content-type',p.endsWith('html')?'text/html':'application/json');r.end(b)}catch{r.statusCode=404;r.end()}}).listen(8123);
(async()=>{const b=await chromium.launch();
await Promise.all([['site',1200,900,'light'],['site',390,844,'dark'],['autonome',390,844,'light']].map(async([v,w,h,cs])=>{
 const c=await b.newContext({viewport:{width:w,height:h},colorScheme:cs,permissions:['geolocation'],geolocation:{latitude:45.75,longitude:4.85}});const p=await c.newPage();
 p.on('pageerror',e=>console.log(v,'ERR',e.message));
 await p.route('**/*googleapis*/**',r=>r.abort());
 await p.route('**/consolidation-nationale*',r=>r.fulfill({path:ROOT+'/raw/dyn.csv',headers:{'access-control-allow-origin':'*'}}));
 await p.goto('http://localhost:8123/'+v+'/');await p.waitForSelector('.r');
 if(v==='autonome'){await p.waitForFunction(()=>document.getElementById('occn').textContent.includes('direct à'));await p.click('#gps');await p.waitForFunction(()=>document.getElementById('msg').textContent.startsWith('Ma position'))}
 else{await p.fill('#q','49100');console.log('sug',await p.innerText('#sug'));await p.press('#q','Enter')}
 await p.waitForTimeout(300);
 console.log(v,w,await p.innerText('#msg'),'|',(await p.innerText('#best')).replace(/\n+/g,' / '),'\n',(await p.innerText('#list')).split('\n').slice(0,24).join(' / '),'\n',await p.innerText('#occn'),await p.innerText('#cnt'),'overflow',await p.evaluate(()=>document.documentElement.scrollWidth-innerWidth));
 await p.screenshot({path:`${ROOT}/raw/${v}-${w}.png`,fullPage:true});
 console.log(v,'WAZE',await p.locator('.i a').count(),await p.getAttribute('.wz','href'),await p.getAttribute('.i a','href'));await p.selectOption('#ver','2');console.log(v,'double',await p.innerText('#msg'));
 await p.selectOption('#cold','0.6');await p.fill('#q','48.8566, 2.3522');await p.press('#q','Enter');console.log(v,'froid',await p.innerText('#msg'),(await p.innerText('.big')));
}));await b.close();srv.close()})();
