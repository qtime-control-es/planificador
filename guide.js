import {chooseGroup,sectionOf} from './qitems/picker.js?v=46';
import {cabin} from './qitems/catalog.js?v=46';
import {BUILD19,GROUP19,PRESETS19} from './buildcatalog19.js?v=46';
import {order19,pack19,unit19,units19,total19,stock19,search19,normalized19,amount19} from './catalogunits19.js?v=46';
import {loadingMinutes,loadingLabel} from './timing.js?v=46';
import {symbol} from './design.js?v=46';
import {parseRequest,sets,MAX_ITEMS} from './lists.js?v=46';

import {guideText} from './guidewords.js?v=46';


const $=id=>document.getElementById(id);
const safe=v=>String(v).replace(/[&<>"']/g,k=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[k]));
const norm=v=>v.toLowerCase().normalize('NFD').replace(/\p{M}/gu,'').trim();
export function installGuide(api){
 const {catalog,t}=api;
 const w=k=>guideText(api.lang(),k);
 const definition=id=>catalog.find(d=>d.id===id);
 const img=d=>'<img loading="lazy" decoding="async" src="m/ic/'+d.m+'.webp" alt="">';
 const itemName=d=>d.n?.[api.lang()]||d.name;
 const detail=d=>[d.L,d.W,d.H].map(number).join('×')+' '+t('cm')+' · '+number(d.kg)+' '+t('kgu');
 const emptyDraft=()=>new Map();
 const stamp=d=>JSON.stringify([d.id,d.m,d.n?null:d.name,d.L,d.W,d.H,d.kg,!!d.fragile]);
 const amount=()=>[...draft.values()].reduce((n,row)=>n+row.n,0);
 function rowKey(d){
  const same=[...draft].find(([,row])=>stamp(row.d)===stamp(d));
  if(same)return same[0];
  return draft.has(d.id)?stamp(d):d.id
 }
 function addDraft(d,n){
  const key=rowKey(d);
  change(key,n,d)
 }
 let draft=emptyDraft(),page='',focusBack,editing=false;
 const tr=(ru,es,en)=>({ru,es,en})[api.lang()];
 const box=document.createElement('dialog');
 box.id='guide';box.setAttribute('aria-labelledby','gTitle');
 box.innerHTML='<header><button id="gBack">'+symbol('left')+'</button><h2 id="gTitle"></h2><button id="gX">'+symbol('close')+'</button></header><p id="gAudioError" role="status" class="gNote" hidden></p><div id="gBody"></div><footer id="gFoot"></footer>';
 document.body.append(box);
 const body=$('gBody'),foot=$('gFoot');
 function close(keep=false){
  if(keep!==true)api.preview([]);
  api.quiet();stopMic();page='';
  if(box.open)box.close();
  body.replaceChildren();foot.replaceChildren();focusBack?.focus?.({preventScroll:true});api.resume()
 }
 box.oncancel=e=>{e.preventDefault();close()};
 box.onclick=e=>{if(e.target===box){const r=box.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)close()}};
 box.addEventListener('keydown',e=>e.stopPropagation());
 $('gX').onclick=()=>close();
 function screen(key,html,buttons='',back=null){
  stopMic();page=key;box.classList.toggle('stockBrowse',key==='choose'&&section==='build');box.classList.toggle('withPile',!editing&&(key==='choose'||key==='review'));$('gAudioError').hidden=true;
  $('gX').setAttribute('aria-label',t('close'));$('gBack').setAttribute('aria-label',t('prev'));
  $('gBack').hidden=!back;$('gBack').onclick=back;
  $('gTitle').textContent=key==='mine'?t('myLoad')+' · '+amount():w(key);
  body.innerHTML=html;foot.innerHTML=buttons;foot.hidden=!buttons;
  if(!box.open){focusBack=document.activeElement;api.close();api.pause();box.showModal()}
  body.scrollTop=0;$('gTitle').tabIndex=-1;$('gTitle').focus({preventScroll:true})
 }
 function mine(id){
  editing=true;draft=emptyDraft();modes.clear();query='';section='home';
  for(const a of api.items()){
   const d=unit19(a);
   const key=rowKey(d);
   addDraft(d,units19(a));
   const row=draft.get(key);(row.originals??=[]).push(a);
   if(a.id===id)row.selected=true
  }
  showMine()
 }
 function showMine(){
  screen('mine','<div class="gList" id="gChoices"></div><button class="stretch" id="gAnother">'+symbol('plus')+w('moreItems')+'</button>',commitButton());
  $('gAnother').onclick=browse;
  rows([...draft.values()].map(a=>a.d),showMine,[...draft.keys()]);
  const active=body.querySelector('.targetItem');
  if(active)active.scrollIntoView({block:'nearest'})
 }
 function draftWarning(){
  for(const {d} of draft.values()){
   const warning=api.heightWarning(d);
   if(warning)return warning
  }
 }
 let activeSection='',selectedGroup='';let section='home',query='',modes=new Map();
 const catalogueName=key=>key==='home'?tr('Мебель и вещи','Muebles y objetos','Furniture & items'):
  tr('Стройматериалы','Construcción','Building materials');
 const setsLabel=()=>tr('Готовые наборы','Conjuntos','Ready-made sets');
 function headerControls(){
  return '<div class="gSwitch catalogTabs">'+['home','build'].map(id=>
   '<button type="button" data-section="'+id+'" aria-pressed="'+(section===id)+'">'+catalogueName(id)+'</button>').join('')+'</div>'
 }
 function tabs(draw){
  for(const b of body.querySelectorAll('[data-section]'))b.onclick=()=>{
   section=b.dataset.section;query='';draw()
  }
 }
 function choose(){
  api.quiet();editing=false;draft=emptyDraft();modes.clear();section='home';query='';selectedGroup='';browse()
 }
 function browse(){
  const search=tr('Поиск по всему каталогу','Buscar en todo el catálogo','Search all items');
  screen('choose',headerControls()+
   '<form class="gSearch">'+symbol('search')+'<input type="search" id="gFind" maxlength="900" enterkeyhint="search" autocomplete="off" placeholder="'+search+'" aria-label="'+search+'"><button type="button" id="gVoice" aria-label="'+w('speech')+'" aria-pressed="false">'+symbol('mic')+'</button><p role="status" hidden></p></form>'+
   '<div class="catalogActions"><button id="gSets">'+symbol('layers')+setsLabel()+'</button><button id="gOwn">'+symbol('plus')+w('other')+'</button></div><div class="gList" id="gChoices"></div>',commitButton(),editing?showMine:null);
  tabs(browse);
  $('gSets').onclick=templates;
  $('gOwn').onclick=()=>edit({id:'own',name:'',m:'box',L:'',W:'',H:'',kg:''},browse,false,'own-'+draft.size+'-'+Date.now());
  const field=$('gFind');
  wireReply(field.form);
  field.value=query;
  let shown=48,lastView='';
  const extra=document.createElement('div');$('gChoices').before(extra);
  if(activeSection!==section){selectedGroup='';activeSection=section}
  const widget=chooseGroup({host:extra,lang:api.lang(),section,filter,getPet:api.petId,setPet:api.setPet,canChange:api.canPet});
  widget.select.value=selectedGroup;
  widget.select.onchange=()=>{field.value='';selectedGroup=widget.select.value;filter()};
  function filter(){
   query=field.value;
   const q=norm(query);
   const matches=catalog.filter(d=>q?search19(d,q):sectionOf(d)===section&&(!selectedGroup||d.group===selectedGroup));
   const petsMatch=q?cabin.some(d=>search19(d,q)):section==='home'&&(!selectedGroup||selectedGroup==='cabin');
   widget.showPets(petsMatch);
   if(q&&selectedGroup){selectedGroup='';widget.select.value=''}
   const viewKey=JSON.stringify([section,selectedGroup,q]);
   if(lastView!==viewKey){shown=48;lastView=viewKey}
   rows(matches.slice(0,shown),browse,undefined,!q);
   if(matches.length>shown){
    const more=document.createElement('button');more.className='stretch';more.type='button';
    more.textContent=tr('Показать ещё','Mostrar más','Show more')+' · '+shown+' / '+matches.length;
    more.onclick=()=>{shown+=48;filter()};
    $('gChoices').append(more)
   }
   if(petsMatch&&!matches.length)$('gChoices').replaceChildren();
   if(!matches.length&&q&&!petsMatch){
    const req=request19(q);
    if(req.entries.length&&!req.unparsed){
     const submit=document.createElement('button');
     submit.type='submit';submit.className='stretch';
     submit.textContent=tr('Проверить список','Revisar lista','Review list');
     field.form.id='gSearchForm';submit.setAttribute('form','gSearchForm');
     $('gChoices').replaceChildren(submit)
    }
   }
  }
  field.addEventListener('input',filter);filter()
 }
 function templates(){
  const kits=section==='build'?PRESETS19.map(x=>({key:x.id,image:x.image,counts:x.items,title:x.n[api.lang()]})):sets;
  screen('trays',headerControls()+'<p class="gNote">'+w('setTip')+'</p><div id="gSetCards">'+kits.map(s=>
   '<button data-kit="'+s.key+'">'+img(definition(s.image))+'<span><strong>'+(s.title||w(s.key))+'</strong><small>'+Object.entries(s.counts).map(([id,n])=>(section==='build'?n+' × ':'')+itemName(definition(id))).join(', ')+'</small></span>'+symbol('right')+'</button>').join('')+'</div>','',browse);
  $('gTitle').textContent=setsLabel();tabs(templates);
  for(const b of body.querySelectorAll('[data-kit]'))b.onclick=()=>{
   const set=kits.find(s=>s.key===b.dataset.kit);
   if(Object.values(set.counts).some(n=>!Number.isInteger(n))||Object.values(set.counts).reduce((a,b)=>a+b,amount()+(editing?0:total19(api.items())))>MAX_ITEMS){
    $('gAudioError').hidden=false;$('gAudioError').textContent=w('limit');return
   }
   for(const [id,n] of Object.entries(set.counts))addDraft(definition(id),n);
   review(templates)
  }
 }
 // Search accepts catalogue names in any language. Leave furniture
 // dictation to the original parser. Never read a dimension as a count.
 function request19(text){
  const raw=norm(text);
  const legacy=parseRequest(raw);
  if(legacy.load)return legacy;
  const direct=BUILD19.filter(d=>search19(d,raw));
  if(!direct.length&&!BUILD19.some(d=>[...d.v,...Object.values(d.n)].some(x=>raw.includes(norm(x)))))return legacy;
  const unique=q=>{
   const same=BUILD19.filter(d=>[...Object.values(d.n),...d.v].some(v=>normalized19(v)===normalized19(q)));
   const matches=same.length?same:BUILD19.filter(d=>search19(d,q));
   return matches.length===1?matches[0]:null
  };
  const lines=raw.split(/\s*(?:\+|;|,(?!\d)|\s+(?:и|and|y)\s+)\s*/);
  const entries=[];let building=false;
  for(const s of lines){
   const parts=s.match(/^(\d+(?:[.,]\d+)?)\s*(?:(м²|m²|м2|m2|шт\.?|pcs|uds\.?)\s*)?(.+)$/u);
   const name=parts?parts[3]:s;
   const unit=parts?.[2],value=parts?Number(parts[1].replace(',','.')):1;
   const def=unique(name);
   if(!def){
    const old=parseRequest(s);
    if(!old.entries.length||old.unparsed||BUILD19.some(d=>search19(d,name)))return {entries:[],unparsed:old.unparsed,load:false};
    entries.push(...old.entries);continue
   }
   building=true;
   const area=unit&&/^[мm]/.test(unit);
   if(!value||area&&!def.m2PerBox||!area&&!Number.isInteger(value))return {entries:[],unparsed:true};
   const pieces=def.id==='profile300'&&!/пач|pack|paquet/.test(name);
   entries.push({id:def.id,n:amount19(def,value,area?'area':pieces?'pieces':'units'),spec:{}})
  }
  if(!building&&!direct.length)return parseRequest(text);
  return {entries,limited:entries.some(e=>e.n>MAX_ITEMS)}
 }

 function change(id,amount,d=definition(id)){
  const old=draft.get(id);const n=Math.max(0,Math.min(MAX_ITEMS,(old?.n||0)+amount));
  if(n||old?.originals)draft.set(id,{...old,d:old?.d||d,n});else draft.delete(id);
  return n
 }
 function review(back,info=''){
  if(editing){showMine();return}
  const again=()=>review(back,info);
  screen('review','<p class="gNote gTranscript">'+safe(info||w('verify'))+'</p><div class="gList" id="gChoices"></div>'+
   '<p class="gNote gWarning" id="gHeight" role="status" hidden></p>'+
   '<button class="stretch" id="gMore">'+symbol('plus')+w('moreItems')+'</button>',commitButton(),back);
  $('gMore').onclick=browse;
  rows([...draft.values()].map(a=>a.d),again,[...draft.keys()])
 }
 function commitButton(){return '<div id="gSelection" role="status"></div><button id="gCommit" class="gMain">'+w(editing?'save':'put')+'</button>'}
 function refresh(){
  const n=amount(),tooMany=(!editing?total19(api.items()):0)+n>MAX_ITEMS;
  const all=tooMany?[]:order19(draft.values());
  if(!editing)api.preview(all);
  if(page==='review'){
   const issue=draftWarning();
   $('gHeight').hidden=!issue;$('gHeight').textContent=issue?.message||''
  }
  if(page==='mine')$('gTitle').textContent=t('myLoad')+' · '+n;
  const selected=$('gSelection'),hasStock=all.some(i=>stock19.has(i.id));
  const invalid=body.querySelector('.stockInput[aria-invalid="true"]');
  const kg=all.reduce((s,d)=>s+d.kg,editing?0:api.items().reduce((s,i)=>s+i.kg,0));
  const over=kg>api.payload();
  selected.classList.toggle('catalogOver',!!(hasStock&&over||invalid||tooMany));
  selected.textContent=invalid?tr('Проверьте количество','Revisa la cantidad','Check quantity'):
   tooMany?t('maxItems'):n?w('selected')+' · '+n:editing?t('stEmpty'):w('pickOne');
  if(n&&!tooMany&&!invalid&&!hasStock&&api.estimate&&!editing){
   const e=api.estimate(all),line=document.createElement('span');line.className='gEstimate';
   const pct=e.vol>0&&e.vol<1?+e.vol.toFixed(1):Math.round(e.vol);
   line.textContent=tr('Объём ','Volumen ','Volume ')+pct+' % · '+Math.round(e.kg)+' '+t('kgu');
   if(e.vol>100||e.kg>api.payload())line.style.color='var(--red)';
   selected.append(line)
  }
  if(hasStock&&!invalid){
   const line=document.createElement('span');line.className='catalogTotal';
   line.textContent=(over?tr('Перегруз','Sobrecarga','Overload')+' · ':'')+number(kg)+' '+t('kgu');
   selected.append(line)
  }else if(n&&!tooMany&&!draftWarning()&&!invalid){
   const minutes=loadingMinutes(editing?all:api.items().concat(all));
   if(minutes){
    const time=document.createElement('span');time.className='gEstimate';
    time.textContent=loadingLabel(minutes,w,true);time.title=w('loadingNote');selected.append(time)
   }
  }
  const commit=$('gCommit');
  commit.disabled=(!editing&&!n)||tooMany||!!invalid;
  commit.onclick=async()=>{
   if(commit.disabled)return;
   commit.disabled=true;
   // The solver checks overweight before lift permissions. For an
   // oversized bulk bag, show the catalogue's handling warning up front.
   const bulk=all.find(d=>d.id==='bulkSand'&&d.kg>api.payload());
   if(bulk){
    const answer=await api.bulkCheck(bulk);
    if(!box.open||commit!==$('gCommit'))return;
    if(!answer){commit.disabled=false;return}
   }
   if(editing){
    const changes=[...draft.values()].map(row=>{
     if(!row.n)return row;
     const d=pack19(row.d,row.n);
     return d.pack19?{...row,d,n:1}:row
    });
    close();api.edit(changes)
   }else{close(true);api.batch(all)}
  }
 }
 const number=n=>Number(Number(n).toFixed(4)).toLocaleString(api.lang(),{useGrouping:false,maximumFractionDigits:4});
 const unitsFor=d=>d.id==='tilePack'?['boxes','area']:d.id==='profile300'?['packs','pieces']:null;
 const namesFor=key=>({
  boxes:tr('Коробки','Cajas','Boxes'),area:tr('м²','m²','m²'),
  packs:tr('Пачки','Paquetes','Packs'),pieces:tr('Штуки','Unidades','Pieces')
 })[key];
 function rows(defs,again,keys=defs.map(d=>d.id),grouped=false){
  const root=$('gChoices'),mine=page==='mine';
  root.innerHTML=defs.map((def,i)=>{
   const key=keys[i],row=draft.get(key),d=row?.d||def,n=row?.n||0,title=safe(itemName(d));
   const bad=mine&&row?.originals?.some(i=>!i.in);
   const stock=stock19.get(d.id),units=unitsFor(d);
   const heading=grouped&&stock&&defs[i-1]?.group!==stock.group?'<h3 class="stockGroup">'+GROUP19[stock.group][api.lang()]+'</h3>':'';
   const field=stock?'<input class="stockInput" type="text" inputmode="numeric" enterkeyhint="done" autocomplete="off" aria-label="'+w('number')+' · '+title+'" value="'+n+'">':'<b>'+n+'</b>';
   const toggle=units?'<div class="stockUnits"><div class="gSwitch">'+units.map(u=>'<button type="button" data-unit="'+u+'">'+namesFor(u)+'</button>').join('')+'</div><output></output></div>':'';
   const lift=stock?.requiresLift?'<small class="stockLift">'+tr('Нужен погрузчик','Requiere carretilla elevadora','Forklift required')+'</small>':'';
   return heading+'<div class="gRow '+(stock?'stockRow ':'')+(n?'chosen ':'')+(mine&&row?.selected?'targetItem ':'')+(bad?'gBlocked':'')+'">'+
    '<button class="gItem" aria-label="'+w('editSize')+' · '+title+'">'+img(d)+'<span>'+title+'<small>'+detail(d)+' '+symbol('edit')+'</small>'+lift+(bad?'<small>'+w('cannotLoad')+'</small>':'')+'</span></button>'+
    '<div class="gCounts"><button aria-label="'+w('minus')+' · '+title+'" '+(!n?'disabled':'')+'>'+symbol('minus')+'</button>'+field+'<button aria-label="'+w('add')+' · '+title+'" '+(n>=MAX_ITEMS?'disabled':'')+'>'+symbol('plus')+'</button></div>'+
    (mine?'<button class="drop17" aria-label="'+t('del')+' · '+title+'">'+symbol('trash')+'</button>':'')+toggle+'</div>'
  }).join('')||'<p class="gNote">'+t(mine?'stEmpty':'noResult')+'</p>';
  [...root.querySelectorAll('.gRow')].forEach((row,i)=>{
   const key=keys[i],d=draft.get(key)?.d||defs[i];
   const size=row.querySelector('.gItem'),drop=row.querySelector('.drop17'),[minus,plus]=row.querySelectorAll('.gCounts button');
   const field=row.querySelector('.stockInput'),modesForItem=unitsFor(d);
   let mode=modes.get(key)||modesForItem?.[0]||'units';
   const value=n=>mode==='area'?n*stock19.get(d.id).m2PerBox:mode==='pieces'?n*10:n;
   const output=row.querySelector('output');
   function paint(n,write=true){
    minus.disabled=!n;plus.disabled=n>=MAX_ITEMS;row.classList.toggle('chosen',!!n);
    if(!field){row.querySelector('b').textContent=n;return}
    if(write){
     field.removeAttribute('aria-invalid');
     const prev=draft.get(key)?.display19;
     field.value=prev?.mode===mode&&prev.n===n?prev.text:number(value(n))
    }
    plus.disabled=Number(field.value.replace(',','.'))>=value(MAX_ITEMS);
    field.inputMode=mode==='area'?'decimal':'numeric';
    const title=itemName(d);
    field.setAttribute('aria-label',(namesFor(mode)||w('number'))+' · '+title);
    if(output){
     for(const b of row.querySelectorAll('[data-unit]'))b.setAttribute('aria-pressed',b.dataset.unit===mode);
     const base=stock19.get(d.id);
     const boxes=tr('кор.','cajas','boxes'),packs=tr('пач.','paq.','packs');
     output.textContent=base.m2PerBox?(n?n+' '+boxes+' · '+number(n*base.m2PerBox)+' '+namesFor('area'):'1 '+tr('кор.','caja','box')+' = '+number(base.m2PerBox)+' '+namesFor('area')):
      n?n+' '+packs+' · '+n*10+' '+tr('шт.','uds.','pcs'):'1 '+tr('пачка','paquete','pack')+' = 10 '+tr('шт.','uds.','pcs')
    }
   }
   function chooseQuantity(n,typed=false){
    const current=draft.get(key)?.n||0;
    change(key,n-current,d);
    const record=draft.get(key);
    if(record)record.display19=typed?{mode,text:field.value,n}:null;
    paint(n,!typed);refresh()
   }
   size.onclick=()=>edit(draft.get(key)?.d||d,again,mine,key);
   if(drop)drop.onclick=()=>{draft.delete(key);modes.delete(key);showMine()};
   for(const [b,delta] of [[minus,-1],[plus,1]])b.onclick=()=>{
    const current=draft.get(key)?.n||0;
    if(mode==='area'||mode==='pieces'){
     // Step by the selected unit. Only round up when converting to a retail pack.
     const quantity=Number(field.value.replace(',','.'));
     const prev=field.hasAttribute('aria-invalid')?value(current):quantity;
     const next=Math.max(0,Math.min(value(MAX_ITEMS),prev+delta));
     field.value=number(next);
     field.oninput();return
    }
    chooseQuantity(Math.max(0,Math.min(MAX_ITEMS,current+delta)))
   };
   if(!field)return;
   field.onfocus=()=>field.select();
   field.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();field.blur()}};
   field.oninput=()=>{
    const s=field.value.trim().replace(',','.');
    const valid=mode==='area'?/^(?:\d+(?:\.\d{0,4})?|\.\d{1,4})?$/.test(s):/^\d*$/.test(s);
    const n=valid?amount19(d,Number(s),mode):NaN;
    if(!Number.isSafeInteger(n)||n<0||n>MAX_ITEMS){
     field.setAttribute('aria-invalid','true');if(output)output.textContent=w('limit');refresh();return
    }
    field.removeAttribute('aria-invalid');chooseQuantity(n,true)
   };
   field.onblur=()=>{if(!field.value.trim())field.value='0'};
   for(const b of row.querySelectorAll('[data-unit]'))b.onclick=()=>{
    mode=b.dataset.unit;modes.set(key,mode);paint(draft.get(key)?.n||0);refresh()
   };
   paint(draft.get(key)?.n||0)
  });
  refresh()
 }

 function edit(d,back,existing=false,key=d.id){
  const fields={L:'len',W:'wid',H:'hei',kg:'kg'},stock=stock19.get(d.id);
  const label=unitsFor(d)?namesFor(unitsFor(d)[0]):w('number');
  screen('editSize',`<form id="gMeasure">
   <div class="gEditHead">${img(d)}${d.id==='own'?'<input id="gCustom" required maxlength="40" aria-label="'+t('ownName')+'" placeholder="'+t('ownName')+'" value="'+safe(d.name)+'">':'<h3>'+safe(itemName(d))+'</h3>'}</div>
   <p class="gNote">${w('verify')}</p>
   <div class="gFields">${Object.entries(fields).map(([k,label])=>`<label>${t(label)}, ${t(k==='kg'?'kgu':'cm')}<input name="${k}" type="number" inputmode="${stock?'decimal':'numeric'}" value="${d[k]}" min="${stock&&k==='kg'?0.01:1}" max="${k==='kg'?5000:999}" step="${stock?'0.01':'1'}"  required></label>`).join('')}
   ${'<label>'+label+'<input name="qty" type="number" min="1" max="'+MAX_ITEMS+'" required inputmode="numeric" value="'+(draft.get(key)?.n||1)+'"></label>'}</div><label class="gNote" style="display:flex;gap:10px;align-items:center;margin-block:12px"><input name="fragile" type="checkbox" style="width:22px;height:22px" ${d.fragile||d.id==='tv'?'checked':''} ${d.id==='tv'?'disabled':''}>${w('fragile')}</label></form>`,
   '<button class="gMain stretch" type="submit" form="gMeasure">'+symbol('check')+w(existing?'save':'add')+'</button>',back);
  $('gMeasure').onsubmit=e=>{
   e.preventDefault();const f=new FormData(e.target);
   const clean={...stock,id:d.id,m:d.m,name:$('gCustom')?.value.trim()||itemName(d)||t('own'),n:d.n,up:d.up,fragile:d.id==='tv'||f.has('fragile')};
   for(const k of Object.keys(fields))clean[k]=+f.get(k);
   modes.delete(key);
   if(editing){draft.set(key,{...draft.get(key),display19:null,d:clean,n:+f.get('qty')});showMine();return}
   draft.set(key,{d:clean,n:+f.get('qty')});review(browse);const issue=draftWarning();if(issue)api.say(issue.message,issue.cue)
  }
 }
 let mic=null;
 function stopMic(){
  if(!mic)return;
  const prev=mic;mic=null;
  prev.finish();try{prev.rec.abort()}catch{}
 }
 function wireReply(form){
  const field=form.querySelector('input'),button=form.querySelector('button'),status=form.querySelector('p');
  // v29: no microphone button where the browser has no speech recognition
  if(button&&!(window.SpeechRecognition||window.webkitSpeechRecognition))button.hidden=true;
  function notice(txt){status.textContent=txt;status.hidden=!txt}
  function recording(on){
   button.classList.toggle('recording',on);button.setAttribute('aria-pressed',String(on));
   button.setAttribute('aria-label',w(on?'stop':'speech'))
  }
  function submit(){
   stopMic();api.quiet();
   const text=field.value.trim(),req=request19(text);
   if(req.load&&amount()){$('gCommit').click();return}
   if(!req.entries.length||req.unparsed){notice(w(req.unparsed?'badSize':'notFound'));return}
   const previous=draft;draft=new Map(previous);
   function invalid(msg){draft=previous;notice(w(msg))}
   if(req.limited)return invalid('limit');
   for(const {id,n,spec,remove} of req.entries){
    const base=definition(id);if(!base)continue;
    if(remove){
     const found=[...draft].find(([,a])=>a.d.id===id&&Object.entries(spec).every(([k,v])=>a.d[k]===v));
     if(!found||found[1].n<n)return invalid('notInList');
     change(found[0],-n,found[1].d)
    }else{
     if(amount()+(editing?0:total19(api.items()))+n>MAX_ITEMS)return invalid('limit');
     addDraft({...base,...spec},n)
    }
   }
   field.value='';query='';field.blur();notice('');
   if(!amount()&&!editing){browse();return}
   review(browse,'«'+text+'» '+w('checkDetails'))
  }
  field.oninput=()=>{stopMic();notice('')};
  form.onsubmit=e=>{e.preventDefault();submit()};
  button.onclick=()=>{
   if(mic?.button===button){try{mic.rec.stop()}catch{stopMic()}return}
   stopMic();api.quiet();
   const SR=window.SpeechRecognition||window.webkitSpeechRecognition;
   if(!SR){notice(w('micOff'));field.focus();return}
   try{
    const rec=new SR();
    rec.lang={ru:'ru-RU',es:'es-ES',en:'en-GB'}[api.lang()];rec.maxAlternatives=3;rec.interimResults=false;
    const running=()=>mic?.rec===rec;
    mic={rec,button,finish(){recording(false);notice('')}};
    recording(true);notice(w('listen'));
    rec.onresult=e=>{
     if(!running())return;
     const alt=Array.from(e.results[e.resultIndex||0]||[],a=>a.transcript);
     field.value=alt.find(x=>{const r=request19(x);return r.entries.length||r.load})||alt[0]||'';
     submit()
    };
    rec.onerror=e=>{
     if(!running())return;
     stopMic();notice(w(/not-allowed|audio-capture|network/.test(e.error)?'micOff':'notFound'))
    };
    rec.onend=()=>{if(running()){stopMic();notice(w('notFound'))}};
    rec.start()
   }catch{stopMic();notice(w('micOff'))}
  }
 }
 document.addEventListener('visibilitychange',()=>{if(document.hidden)stopMic()});
 document.addEventListener('click',e=>{
  if(mic&&!mic.button.contains(e.target))stopMic()
 },true);
 return {choose,mine,recording:()=>!!mic,w}
}
