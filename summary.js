import {loadingMinutes,loadingLabel,rehandling} from './timing.js?v=38';
import {estimate,TRAFIC,RATES} from './estimate.js?v=38';
import {symbol} from './design.js?v=38';
import {drawFloor,waitForSprites,cartonColumns} from './floor.js?v=38';

// v28: the booking page gets the van, language, number of things, weight, trips
// and the link to this plan; the customer only picks the dates there.
// The plan link holds only the list of things (no personal data).
// the rental site (www.q-time.es): logo and booking go there in the planner's language
export const SITE18='https://www.q-time.es/';
export const booking=(lang,b)=>{
 const q=new URLSearchParams({lang});
 if(b){q.set('van',b.van);q.set('items',String(b.n));q.set('kg',String(b.kg));if(Number.isInteger(b.trips)&&b.trips>0)q.set('trips',String(b.trips));if(b.plan)q.set('plan',b.plan)}
 return SITE18+'?'+q+'#inquiry'
};
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export function recommendation(o){
 const {items,s,ok,bad,missing,N,vehicle,trip,w}=o;
 if(!items.length)return null;
 const kg=items.reduce((v,it)=>v+it.kg,0);
 const possible=ok&&items.every(i=>i.kg>0);
 const small=possible?estimate(items):null;
 const mini=!!small?.fits,valid=!!possible;
 const chosen=mini?TRAFIC:vehicle;
 const trips=mini?1:N;
 const percent=Math.round(mini?small.percent:s.vol);
 const rate=RATES[chosen.id];
 const title=valid?(trips>1?w('multi')+' · '+trips:mini?w('ok'):w('need')):w('fail');
 const reason=missing?o.problem(missing):bad?w('over'):w('check');
 const line=valid?chosen.name+' · '+rate+' '+w('byDay'):reason;
 const minutes=valid?loadingMinutes(items,trips):null;
 return {kg,valid,minutes,extra:rehandling(items),mini,chosen,trips,percent,rate,title,line,reason,placement:mini?small.placements:items,trip:mini?1:trip}
}

function groupItems(o){
 const map=new Map();
 for(const a of o.items){
  const what=[a.L,a.W,a.H].join('×')+' '+o.t('cm')+' · '+a.kg+' '+o.t('kgu');
  const key=JSON.stringify([a.name,what,a.def,!a.in||!o.entry(a)]);
  if(!map.has(key))map.set(key,{a,what,n:0});
  const row=map.get(key);row.n++;row.a=a
 }
 return [...map.values()]
}
function summaryFile(canvas,blocks,header,subtitle,detail,w){
 const c=document.createElement('canvas');
 const views=canvas.filter(a=>a.width&&a.height);
 const heights=views.map(v=>Math.min(490,Math.round(v.height*920/v.width)));
 c.width=1000;c.height=240+heights.reduce((a,b)=>a+b+58,0)+blocks.length*44;
 const g=c.getContext('2d');
 if(!g)return Promise.resolve(null);
 const write=(txt,x,y,max,style,color='#182435')=>{g.fillStyle=color;g.font=style;g.fillText(txt,x,y,max)};
 g.fillStyle='#f5f8fa';g.fillRect(0,0,c.width,c.height);
 write('QTime',40,68,225,'bold 48px sans-serif','#cf1432');
 write(header,255,66,706,'bold 35px sans-serif');
 write(subtitle,40,120,920,'bold 30px sans-serif');
 let y=145;
 views.forEach((a,i)=>{
  const h=heights[i],width=h*a.width/a.height;
  write(a.getAttribute('aria-label'),40,y+28,910,'26px sans-serif');
  g.drawImage(a,(c.width-width)/2,y+36,width,h);y+=h+58
 });
 for(const {a,what,n} of blocks){
  write(n+' × '+a.name,40,y+30,415,'bold 28px sans-serif');
  write(what,470,y+30,488,'27px sans-serif');y+=44
 }
 write(detail,40,y+34,915,'24px sans-serif','#425266');
 write('www.q-time.es   ·   +34 613 358 326',40,y+72,915,'bold 24px sans-serif');
 return new Promise(res=>c.toBlob(res,'image/jpeg',.92))
}
export function outcome(root,o,h){
 const {$,w,t,items,dims,lang,r}=o;
 const {chosen,mini,rate,valid,reason,trips,placement,title}=r;
 const rows=groupItems(o);
 const info=items.length+' · '+w('cargoMass')+' '+r.kg+' '+t('kgu');
 const tip=valid?(mini?w('smallNote'):w('bigNote')):reason;
 const view=valid?chosen.name:w('needsHelp');
 const link=booking(lang);
 const tripNum=i=>trips>1?t('trip',{n:i})+' · ':'';
 const volume=i=>Math.round(mini?r.percent:o.stats(i).vol);
 const line=i=>tripNum(i)+w('full')+' '+Math.max(0,Math.min(100,volume(i)))+'%';
 const layers=cartonColumns(placement,dims);
 const showKey=[...layers.values()].some(n=>n>1);
 const key={ru:'Число на коробке показывает, сколько коробок стоит друг на друге.',es:'El número indica cuántas cajas hay en cada pila.',en:'The number shows how many boxes are stacked at that spot.'}[lang];
 const listing=rows.map(({n,a,what})=>n+' × '+a.name+' · '+what).join('\n');
 root.innerHTML=`
  <section class="gHero ${mini?'smallVan':'bigVan'} ${valid?'':'needsCheck'}">
   ${valid?'<div class="gPhoto"><img src="m/'+chosen.id+'.webp" alt=""></div>':''}
   <div><strong>${esc(view)}</strong><p>${w('total')} ${info}</p>
    ${valid?'<b>'+rate+' '+w('byDay')+'</b>':''}</div>
  </section>
  ${r.minutes?`<div class="gTime" role="status">
   <strong>${loadingLabel(r.minutes,w)}</strong>
   ${trips>1?'<span> · '+w('loadingSum')+'</span>':''}
   ${r.extra?.min?'<p>'+w('loadingExtra')+' ≈ '+r.extra.min+'–'+r.extra.max+' '+w('minutes')+'</p>':''}
   <p>${w('loadingNote')}</p>
  </div>`:''}
  <p class="gNote ${valid?'':'gWarning'}">${esc(tip)}</p>
  ${valid?`<div class="gPrice">
    <label>${w('days')} <input id="gDays" type="number" min="1" max="365" step="1" inputmode="numeric" value="${o.rentalDays||1}"></label>
    <span>${w('price')} <b id="gCost" aria-live="polite">${rate} €</b></span>
   </div><p class="gNote">${w('tax')}</p>
   <a href="${link}" id="gDate" target="_blank" rel="noopener noreferrer" class="gMain stretch">${symbol('calendar')}${w('calendar')}</a><p class="gNote">${w('calendarTip')}</p>`:''}
  <section class="gConnect">
   <a class="wa" id="gWa" target="_blank" rel="noopener noreferrer">${symbol('message')}${w('whatsapp')}</a>
   <button id="gShare" disabled>${symbol('share')}<span>${w('sendPhoto')}</span></button>
  </section>
  <p class="gNote" id="gExplain">${w('draft')}</p>
  <div id="gExtra" hidden><textarea readonly aria-label="${w('list')}"></textarea><button id="gCopy">${symbol('copy')}${w('copyText')}</button></div>
  <h3>${w('list')}</h3>
  <div class="gList">${rows.map(({a,n,what})=>`<div class="gRow ${!a.in||!o.entry(a)?'gBlocked':''}">
   <button class="gItem" data-edit="${a.id}" aria-label="${w('change')} · ${esc(a.name)}"><img src="m/ic/${a.m||'box'}.webp" alt=""><span>${esc(a.name)}<small>${esc(what)}</small></span></button>
   <div class="gCounts"><button data-minus="${a.id}" aria-label="${w('minus')} · ${esc(a.name)}">${symbol(n===1?'trash':'minus')}</button><b>${n}</b><button data-plus="${a.id}" aria-label="${w('add')} · ${esc(a.name)}">${symbol('plus')}</button></div></div>`).join('')}</div>
  <button id="gAppend" class="stretch">${symbol('plus')}${w('moreItems')}</button>
  <button id="gUndo" class="stretch gLink" ${$('bUndo').disabled?'hidden':''}>${symbol('undo')}${w('undoFull')}</button>
  ${valid?`<h3>${chosen.name} · ${w('topPlan')}</h3>
  ${showKey?'<p class="gNote">'+key+'</p>':''}
  ${Array.from({length:trips},(_,k)=>`<section class="gScheme"><b>${line(k+1)}</b><meter min="0" max="100" value="${volume(k+1)}"></meter>
  <canvas class="gPlan" aria-label="${line(k+1)}"></canvas></section>`).join('')}`:''}
  <p class="gNote">${w('check')}</p>
  <button class="stretch gLink" id="gReset">${symbol('trash')}${w('startOver')}</button>`;
 const message=()=>{
  const days=$('gDays');
  const validDays=days?.value&&days.validity.valid;
  if(validDays)h.saveDays(+days.value);
  const price=validDays?'\n'+w('days')+' '+days.value+' · '+(+days.value*rate)+' €':'';
  if(days)$('gCost').textContent=validDays?(+days.value*rate)+' €':'—';
  const lead=w('message')+'\n'+view+' · '+title+price+'\n'+w('total')+' '+info+'\n';
  const long=lead+listing;
  const useFile=encodeURIComponent(long).length>5500;
  $('gExtra').hidden=!useFile;$('gExtra').querySelector('textarea').value=long;
  $('gCopy').onclick=async()=>{try{await navigator.clipboard.writeText(long);$('gCopy').textContent=w('ready')}catch{$('gExtra').querySelector('textarea').select()}};
  $('gWa').href='https://wa.me/34613358326?text='+encodeURIComponent(useFile?lead+w('listMore'):long);
  return long
 };
 message();if($('gDays'))$('gDays').oninput=message;
 $('gAppend').onclick=h.add;
 $('gUndo').onclick=h.undo;
 $('gReset').onclick=h.reset;
 for(const action of ['minus','plus','edit'])for(const btn of root.querySelectorAll('[data-'+action+']')){
  btn.onclick=()=>h[action](items.find(a=>a.id===+btn.dataset[action]))
 }
 const canvases=[...root.querySelectorAll('.gPlan')];
 const render=()=>canvases.forEach((c,i)=>drawFloor(c,{V:chosen,items:placement,trip:i+1,dims,lang,mode:'top',zoom:1,pick:id=>h.edit(items.find(a=>a.id===id))}));
 const share=$('gShare');let file=null,objectUrl=null,detached=false;
 const save=()=>{const a=document.createElement('a');a.href=objectUrl;a.download='QTime-plan.jpg';root.append(a);a.click();a.remove()};
 const observer=new ResizeObserver(()=>render());canvases.forEach(c=>observer.observe(c));
 requestAnimationFrame(async()=>{
  if(detached)return;
  render();
  await waitForSprites(items.map(a=>a.m));
  if(detached)return;
  render();
  const blob=await summaryFile(canvases,rows,view,title+' · '+w('total')+' '+info,valid?w('check'):reason,w);
  if(detached||!blob)return;
  objectUrl=URL.createObjectURL(blob);
  if(typeof File==='function')file=new File([blob],'QTime-plan.jpg',{type:blob.type});
  let shareable=false;
  try{shareable=!!(file&&navigator.share&&navigator.canShare?.({files:[file]}))}catch{}
  if(!shareable)share.querySelector('span').textContent=w('getPhoto');
  share.disabled=false;
  share.onclick=async()=>{
   if(!shareable)return save();
   try{await navigator.share({files:[file],text:message(),title:'QTime'})}
   catch(err){if(err.name!=='AbortError')save()}
  };
  if(!detached)$('gExplain').textContent=w('draft')+' '+w(shareable?'files':'attach')
 });
 return ()=>{detached=true;observer.disconnect();if(objectUrl)URL.revokeObjectURL(objectUrl)}
}
