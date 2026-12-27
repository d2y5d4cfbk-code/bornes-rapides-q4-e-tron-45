const ROOT=require('path').join(__dirname,'..');
const {chromium}=require('playwright'),http=require('http'),fs=require('fs');
const s=http.createServer((q,r)=>{r.setHeader('content-type','text/html');r.end(fs.readFileSync(ROOT+'/autonome/index.html'))}).listen(8124);
(async()=>{const b=await chromium.launch();
const go=async perm=>{const c=await b.newContext({viewport:{width:390,height:844},permissions:perm?['geolocation']:[],geolocation:{latitude:45.75,longitude:4.85}});const p=await c.newPage();p.on('pageerror',e=>console.log('ERR',e.message));
 await p.route('**/*googleapis*/**',r=>r.abort());await p.route('**/consolidation-nationale*',r=>r.fulfill({path:ROOT+'/raw/dyn.csv',headers:{'access-control-allow-origin':'*'}}));
 await p.goto('http://localhost:8124/');await p.waitForTimeout(2500);const st=async l=>console.log(l,'|',await p.innerText('#msg'),'|',await p.innerText('.sign .n'),'|',await p.innerText('#gps'));
 await st(perm?'ouverture':'refus');if(!perm)return;
 await c.setGeolocation({latitude:43.6045,longitude:1.444});await p.waitForTimeout(1200);await st('deplacement');
 await p.fill('#q','Angers');await p.press('#q','Enter');await c.setGeolocation({latitude:48.85,longitude:2.35});await p.waitForTimeout(1200);await st('ville manuelle');
 await p.click('#gps');await p.waitForTimeout(1200);await st('reprise')};
await Promise.all([go(1),go(0)]);await b.close();s.close()})()
