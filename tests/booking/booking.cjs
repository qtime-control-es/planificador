const {chromium}=require('playwright');const http=require('http'),fs=require('fs'),path=require('path');
const srv=http.createServer((q,r)=>{const f=q.url.startsWith('/qtime-booking.js')?path.join(__dirname,'..','..','booking','qtime-booking.js'):path.join(__dirname,'mock.html');fs.readFile(f,(e,b)=>{r.writeHead(e?404:200,{'content-type':f.endsWith('.js')?'text/javascript; charset=utf-8':'text/html; charset=utf-8'});r.end(b)})}).listen(8799);
(async()=>{const b=await chromium.launch();const p=await b.newPage();
p.on('request',rq=>{if(rq.method()!=='GET')console.log('NON-GET',rq.url())});
for(const [name,qs] of [['master ru','?lang=ru&van=master&items=16&kg=435&trips=1&plan='+encodeURIComponent('https://plan.q-time.es/#plan=abc')],
 ['trafic es','?lang=es&van=trafic&items=2&kg=60&trips=2&plan='+encodeURIComponent('https://plan.q-time.es/#plan=x')],
 ['evil','?lang=en&van=<img>&items=<b>&kg=9e9&plan='+encodeURIComponent('javascript:alert(1)')],['none','']]){
 await p.goto('http://localhost:8799/'+qs+'#inquiry');await p.waitForTimeout(300);
 const r=await p.evaluate(()=>({van:document.querySelector('select').selectedOptions[0].text,sum:document.getElementById('qtPlanSummary')?.innerText||null,hid:document.querySelector('input[name=plan_link]')?.value||null,note:document.querySelector('textarea').value,sub:!!window.SUBMITTED,imgs:document.querySelectorAll('#qtPlanSummary img,#qtPlanSummary b').length}));
 console.log(name,JSON.stringify(r))}
await b.close();srv.close()})();
