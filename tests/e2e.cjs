const {chromium,devices}=require('playwright');(async()=>{const b=await chromium.launch({args:['--use-gl=swiftshader']});
const c=await b.newContext({...devices['iPhone 13'],locale:'ru-RU',deviceScaleFactor:1});const p=await c.newPage();
await p.route('**/*',r=>{const u=r.request().url();if(r.request().method()!=='GET'||/googleapis|gstatic|google\.com/.test(u))return r.abort();r.continue()});
const errs=[];p.on('pageerror',e=>errs.push('PE '+e.message));p.on('console',m=>{if(m.type()==='error')errs.push('C '+m.text().slice(0,200))});
const tag=process.argv[3];
await p.goto('http://localhost:8765/?lang=ru');await p.waitForTimeout(18000);
const B=async t=>p.evaluate(t=>{const e=[...document.querySelectorAll('button')].filter(x=>x.getBoundingClientRect().width>0).find(x=>(x.textContent.trim()+' '+(x.getAttribute('aria-label')||'')).includes(t));if(e){e.click();return true}return false},t);
await B('Выбрать вещи');await p.waitForTimeout(1500);
for(const [n,t] of JSON.parse(process.argv[2])){for(let i=0;i<t;i++){await p.evaluate(n=>{const e=[...document.querySelectorAll('button')].find(x=>x.getAttribute('aria-label')==='Добавить · '+n);e&&e.click()},n);await p.waitForTimeout(120)}}
await p.waitForTimeout(800);
console.log('SELECTION',await p.evaluate(()=>document.getElementById('gSelection')?.innerText.replace(/\n/g,' | ')));
await p.screenshot({path:tag+'_1sel.png'});
await B('Загрузить');
let shot=0;
for(let i=0;i<60;i++){await p.waitForTimeout(1500);
 const y=await p.evaluate(()=>{const e=[...document.querySelectorAll('button')].find(x=>x.textContent.trim()==='Да'&&x.getBoundingClientRect().width>0);if(e){const q=[...document.querySelectorAll('h2,h3,p')].filter(x=>x.getBoundingClientRect().width>0).map(x=>x.textContent).filter(t=>/\?/.test(t)).join('|');e.click();return q||'?'}return null});
 if(y)console.log('Q',y);
 if(i===3&&!shot){await p.screenshot({path:tag+'_2plan.png'});shot=1;console.log('GAUGE_DURING',await p.evaluate(()=>['gaugeVol','gaugeKg'].map(k=>{const e=document.getElementById(k);return k+':'+(e.hidden?'hidden':e.innerText.replace(/\n/g,' '))}).join(' ')))}
 const bs=await p.evaluate(()=>[...document.querySelectorAll('button')].some(x=>/Быстро/.test(x.textContent)&&x.getBoundingClientRect().width>0));if(bs)await B('Быстро');
 const done=await p.evaluate(()=>document.getElementById('app')?.dataset.phase);if((done==='done'||done==='warning')&&i>4)break}
await p.waitForTimeout(4000);
console.log('PHASE',await p.evaluate(()=>document.getElementById('app').dataset.phase));
console.log('TEXT',(await p.evaluate(()=>document.body.innerText)).replace(/\n+/g,' / ').slice(0,500));
await p.screenshot({path:tag+'_3res.png'});
// tap center of canvas on cargo
const box=await p.evaluate(()=>{const r=document.getElementById('c').getBoundingClientRect();return [r.x+r.width*0.5,r.y+r.height*0.42]});
await p.touchscreen.tap(box[0],box[1]);await p.waitForTimeout(1500);
console.log('AFTER_TAP',await p.evaluate(()=>[...document.querySelectorAll('.sheet.open,dialog[open]')].map(e=>e.id+':'+e.innerText.slice(0,120).replace(/\n/g,' ')).join(' || ')||'no sheet'));
await p.screenshot({path:tag+'_4tap.png'});
console.log('ERR',errs.slice(0,8));await b.close()})()
