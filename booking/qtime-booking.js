// QTime: приём параметров планировщика на странице бронирования (q-time.es).
// Подключение одной строкой перед </body>:
//   <script src="https://plan.q-time.es/booking/qtime-booking.js" defer></script>
// Ссылка из планировщика: https://q-time.es/?lang=ru&van=master&items=16&kg=435&trips=1&plan=https://plan.q-time.es/#plan=...#inquiry
// Что делает: выбирает машину в форме, показывает над формой краткую сводку груза,
// кладёт ссылку на план в скрытое поле (и в комментарий, если он пуст).
// Заявку НЕ отправляет: отправляет только клиент своей кнопкой.
// Селекторы можно задать атрибутами тега <script>:
//   data-form="#inquiry form"  data-van="select[name=van]"  data-note="textarea[name=message]"
(()=>{
 const me=document.currentScript;
 const q=new URLSearchParams(location.search);
 if(!q.has('van')&&!q.has('plan'))return;
 const VANS={master:['master','renault master','l3h2'],trafic:['trafic','renault trafic','l2h1']};
 const van=Object.hasOwn(VANS,q.get('van'))?q.get('van'):null;
 const lang=['ru','es','en'].includes(q.get('lang'))?q.get('lang'):(document.documentElement.lang||'es').slice(0,2);
 const int=(k,max)=>{if(!q.get(k))return null;const n=Number(q.get(k));return Number.isInteger(n)&&n>=0&&n<=max?n:null};
 const items=int('items',200),kg=int('kg',5000),trips=int('trips',20);
 let plan=null;
 try{const u=new URL(q.get('plan')||'');if(u.protocol==='https:'&&u.hostname==='plan.q-time.es')plan=u.href}catch{}
 const T={ru:{title:'Ваш груз из планировщика',van:'Машина',items:'Вещей',kg:'Вес',trips:'Рейсов',plan:'Открыть план погрузки',kgu:'кг',note:'План погрузки'},
  es:{title:'Su carga del planificador',van:'Furgoneta',items:'Objetos',kg:'Peso',trips:'Viajes',plan:'Abrir el plan de carga',kgu:'kg',note:'Plan de carga'},
  en:{title:'Your load from the planner',van:'Van',items:'Items',kg:'Weight',trips:'Trips',plan:'Open the loading plan',kgu:'kg',note:'Loading plan'}}[lang]||null;
 if(!T)return;
 const NAMES={master:'Renault Master L3H2',trafic:'Renault Trafic L2H1'};
 const pick=(attr,def)=>me?.dataset?.[attr]||def;
 const apply=()=>{
  const anchor=document.querySelector(pick('form','#inquiry form'))||document.getElementById('inquiry')||document.querySelector('form');
  // 1) машина: <select> или радиокнопки, по value или тексту
  if(van){
   const words=VANS[van];
   const sel=document.querySelector(pick('van','#inquiry select, form select'));
   if(sel){const o=[...sel.options].find(o=>words.some(w=>(o.value+' '+o.text).toLowerCase().includes(w)));
    if(o&&!o.selected){sel.value=o.value;sel.dispatchEvent(new Event('input',{bubbles:true}));sel.dispatchEvent(new Event('change',{bubbles:true}))}}
   for(const r of document.querySelectorAll('input[type=radio]')){
    const label=(r.value+' '+(r.labels?.[0]?.textContent||'')).toLowerCase();
    if(words.some(w=>label.includes(w))&&!r.checked){r.checked=true;r.dispatchEvent(new Event('change',{bubbles:true}))}
   }
  }
  // 2) сводка над формой (только текст, без HTML из ссылки)
  if(anchor&&!document.getElementById('qtPlanSummary')){
   const box=document.createElement('div');box.id='qtPlanSummary';box.setAttribute('role','status');
   box.style.cssText='margin:0 0 12px;padding:10px 12px;border:1px solid #c9d6e3;border-radius:10px;background:#f4f8fb;font:inherit;line-height:1.4';
   const h=document.createElement('strong');h.textContent=T.title;box.append(h);
   const rows=[[T.van,van&&NAMES[van]],[T.items,items],[T.kg,kg!=null&&kg+' '+T.kgu],[T.trips,trips]].filter(r=>r[1]!=null&&r[1]!==false);
   const p=document.createElement('div');p.textContent=rows.map(r=>r[0]+': '+r[1]).join(' · ');box.append(p);
   if(plan){const a=document.createElement('a');a.href=plan;a.target='_blank';a.rel='noopener';a.textContent=T.plan;box.append(a)}
   anchor.parentNode.insertBefore(box,anchor)
  }
  // 3) ссылка на план в скрытое поле и в комментарий (если клиент его ещё не заполнил)
  const form=anchor?.tagName==='FORM'?anchor:anchor?.querySelector?.('form')||document.querySelector('form');
  if(form&&plan){
   let hid=form.querySelector('input[name=plan_link]');
   if(!hid){hid=document.createElement('input');hid.type='hidden';hid.name='plan_link';form.append(hid)}
   hid.value=plan;
   const note=form.querySelector(pick('note','textarea'));
   if(note&&!note.value.trim()){
    note.value=[T.note+': '+plan,van?T.van+': '+NAMES[van]:'',items!=null?T.items+': '+items:'',kg!=null?T.kg+': '+kg+' '+T.kgu:'',trips!=null?T.trips+': '+trips:''].filter(Boolean).join('\n');
    note.dispatchEvent(new Event('input',{bubbles:true}))
   }
  }
  try{sessionStorage.setItem('qtPlan',JSON.stringify({van,lang,items,kg,trips,plan}))}catch{}
  return !!anchor
 };
 // форма может появиться позже (сайт-конструктор) — ждём до 10 с
 if(!apply()){const t0=Date.now(),mo=new MutationObserver(()=>{if(apply()||Date.now()-t0>10000)mo.disconnect()});mo.observe(document.documentElement,{childList:true,subtree:true})}
})();
