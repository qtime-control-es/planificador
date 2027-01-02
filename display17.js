import {sofaVolume,supportItems} from './rules11.js?v=42';
import {RATES} from './estimate.js?v=42';
import {guideText} from './guidewords.js?v=42';
import {booking} from './summary.js?v=42';
import {reserveF18,reserveR18} from './limits18.js?v=42';

const $=id=>document.getElementById(id);
const set=(node,text)=>{if(node.textContent!==text)node.textContent=text};
const choose=(lang,ru,es,en)=>({ru,es,en})[lang]||es;
const qtyTrips=(lang,n)=>choose(lang,n+(n===1?' рейс':n<5?' рейса':' рейсов'),n+(n===1?' viaje':' viajes'),n+(n===1?' trip':' trips'));
// The complete calculation is immutable here. During playback we only read
// parcels that have been set down. The requested total is useful on refusal.
export function estimate19(list,V){
 const {hold:h,arch}=V;
 const capacity=h.L*h.W*h.H-(arch?(arch.u1-arch.u0)*(h.W-h.arches)*arch.h:0);
 return {vol:list.reduce((n,i)=>n+sofaVolume(i),0)*100/capacity,kg:list.reduce((n,i)=>n+i.kg,0)}
}
export function meters({list,pieces,V,dims,stats,trip,ids,problem,draft=[]}){
 const {hold:h,axle:a,scene:s,arch}=V;
 const capacity=h.L*h.W*h.H-(arch?(arch.u1-arch.u0)*(h.W-h.arches)*arch.h:0);
 // v29: the real pieces (packs of bricks, panels) with their own positions, not the grouped rows
 const onBoard=(pieces||list).filter(i=>i.in&&i.trip===trip&&(!ids||ids.has(i.id)));
 // v28 (audit): axle loads always from the things actually in this trip, with
 // their own positions and masses; the empty van (real kerb mass, pet included)
 // is split as in the planner. Check: front + rear = kerb + cargo.
 const actual={F:a.emptyF+reserveF18(V),R:a.emptyR+reserveR18(V)};
 let onKg=0;
 for(const i of onBoard){
  const x=s.x0-(i.u+dims(i).du/2)/100;
  const r=i.kg*(s.xf-x)/(s.xf-s.xr);
  actual.R+=r;actual.F+=i.kg-r;onKg+=i.kg
 }
 actual.kg=onKg;actual.gross=V.mass.kerb+onKg;
 if(Math.abs(actual.F+actual.R-actual.gross)>.5)console.warn('axle sum',actual.F+actual.R,actual.gross);
 let requested=problem&&!onBoard.length?list:onBoard;
 if(!requested.length&&draft.length)requested=draft;
 const kg=requested.reduce((n,i)=>n+i.kg,0);
 const vol=requested.reduce((n,i)=>n+sofaVolume(i),0)*100/capacity;
 const extra=Math.max(0,kg-V.payload,kg+V.mass.kerb-V.mass.gvw);
 const axle=actual.F>a.maxF||actual.R>a.maxR;
 // the weight gauge and the axles describe the same things: what is in the van
 // now; before anything is placed the axles show a dash, not the empty van
 const shownKg=onBoard.length?onKg:kg,axleKnown=onBoard.length>0||kg<=0;
 return {kg,vol,extra,axle,actual,shownKg,axleKnown}
}
const names={bed:'кровать',boxS:'маленькую коробку',boxM:'коробку',boxL:'большую коробку',washer:'стиральную машину',microwave:'микроволновку',rug:'ковёр',bike:'велосипед',chair:'стул',pallet:'палету'};
function action(item,z,lang){
 const w=(...args)=>choose(lang,...args);
 if(z.success)return [w('Готово!','¡Listo!','All done!'),w('Показываем укладку','Así queda la carga','Here’s how it fits'),'done'];
 if(z.unload||z.reverse)return [w('Выносим из кузова','Descargamos','Unloading'),z.name||'','unload'];
 if(z.putBack)return [w('Возвращаем на место','Volvemos a colocarlo','Putting it back'),z.name||'','putback'];
 const duo=!!z.tandem,name=(item?.names?.[lang]||item?.name||z.name||'').toLocaleLowerCase(lang);
 const ru=names[item?.def]||name;
 const n=z.bundle||1;
 const head=n>1?w('Заносим коробки · '+n,'Cargamos '+n+' cajas','Loading '+n+' boxes'):
 w('Заносим '+ru+(duo?' вдвоём':''),'Cargamos '+name+(duo?' entre dos':''),'Loading '+name+(duo?' together':''));
 const tip=item?.flip?w('Укладываем валетом','Sofás encajados, uno invertido','Nesting the sofas head to foot'):
 item?.inside?w('Используем свободное место','Aprovechamos el hueco','Using the space inside'):
 item?.fragile?w('Оставляем верх свободным','No ponemos nada encima','Keeping the top clear'):
 item?.w>1?w('Ставим на опору','Colocamos sobre una base','Placing it on a support'):
 item?.kg>40?w('Тяжёлое — к кабине и вниз','El peso, abajo y cerca de la cabina','Heavy items low and near the cab'):
 z.relay?w('Передаём из рук в руки','Pasamos de mano en mano','Passing it hand to hand'):
 w('Оставляем проход у дверей','Dejamos libre la entrada','Keeping the doorway clear');
 // spoken clip: m/voice/<key>-<lang>.mp4
 const key=n>1?'carry-boxes':duo?'carry-duo':item?.flip?'carry-flip':item?.inside?'carry-inside':item?.fragile?'carry-fragile':item?.w>1?'carry-support':item?.kg>40?'carry-heavy':z.relay?'carry-relay':'carry-door';
 return [head,tip,key]
}
export function details(it,{list,V,dims,lang,t,tie}){
 const w=(...args)=>choose(lang,...args);
 $('itemTitle').textContent=it.name;
 $('iThumb').src='m/ic/'+it.m+'.webp';
 $('iMeta').textContent=[it.L,it.W,it.H].join(' × ')+' '+t('cm')+' · '+it.kg+' '+t('kgu');
 const base=i=>supportItems(i,list,dims);
 const memo=new Map();
 const level=i=>{
  if(!memo.has(i.id)){
   memo.set(i.id,1);
   memo.set(i.id,1+Math.max(0,...base(i).map(level)))
  }
  return memo.get(i.id)
 };
 const l=level(it),b=base(it),d=dims(it);
 const pos=it.v<=15&&it.v+d.dv>=V.hold.W-15?w('Поперёк кузова','A lo ancho','Across the van'):
  it.v<=15?w('У левой стены','Junto a la pared izquierda','By the left wall'):
  it.v+d.dv>=V.hold.W-15?w('У правой стены','Junto a la pared derecha','By the right wall'):
  it.u<25?w('У перегородки','Junto a la cabina','By the bulkhead'):
  it.u+d.du>V.hold.L-35?w('У задних дверей','Junto a las puertas traseras','By the rear doors'):w('По центру','En el centro','In the middle');
 const under=b.length&&b.every(i=>i.m==='box')?w(', на коробке',', sobre una caja',', on a box'):
  b.length&&b.every(i=>i.m==='washer')?w(', на стиральной машине',', sobre la lavadora',', on the washer'):
  it.inside?w(', внутри мебели',', dentro de un mueble',', inside furniture'):'';
 $('iWhere').textContent=pos+', '+w(l+'-й ярус','nivel '+l,'layer '+l)+under;
 const numbers=tie?.numbers||[],n=numbers.join(', ');
 $('iTies').parentElement.hidden=true;$('iTies').textContent=n?w((numbers.length===1?'Ремень ':'Ремни ')+n+' — к точкам у бортов',(numbers.length===1?'Correa ':'Correas ')+n+' a los anclajes laterales',(numbers.length===1?'Strap ':'Straps ')+n+' to side anchors'):
  tie?.nearest?w('Рядом — ремень '+tie.nearest,'Cerca de la correa '+tie.nearest,'Near strap '+tie.nearest):
  w('Прямой ремень не показан','Sin correa directa en la vista','No direct strap shown');
 $('editMine').textContent=w('Изменить в «Мой груз»','Editar en «Mi carga»','Edit in My cargo')
}
export function createDisplay(){
 const gauges=['Vol','Kg'].map(k=>{
  const root=$('gauge'+k);
  return (label,value,ratio,warning)=>{
   const n=Math.min(100,Math.max(0,ratio));
   root.classList.toggle('alert17',!!warning);
   root.classList.toggle('warm17',!warning&&ratio>=85);
   root.style.setProperty('--level',n+'%');
   set(root.querySelector('b'),value);
   const note=root.querySelector('em');
   note.hidden=!warning;set(note,warning||'');
   root.setAttribute('aria-label',[label,value,warning].filter(Boolean).join(' · '))
  }
 });
 let cue=null;
 const carrying0=z=>!!z&&!z.refused;
 function draw(o){
  let {lang,t,list,V,N,trip,z,ready,failed,tie,problem,planning,draft=[],outside=[],departed=false,counts=null,trips=null}=o;
  const w=(...args)=>choose(lang,...args),g=k=>guideText(lang,k);
  const {kg,vol,extra,actual,axle,shownKg,axleKnown}=meters(o);
  // v28.2: a few small light things left outside ride in the cab (≤50 kg, ≤5 % of the hold, each ≤25 kg and ≤130 cm)
  const hold=V.hold.L*V.hold.W*V.hold.H;
  const trifle=outside.length>0&&!carrying0(z)&&outside.reduce((n,i)=>n+i.kg,0)<=50&&outside.reduce((n,i)=>n+i.L*i.W*i.H,0)<=.05*hold&&
   outside.every(i=>i.kg<=25&&Math.max(i.L,i.W,i.H)<=130&&!(i.why19==='size'||i.why19==='length'));
  const over=extra||axle,high=vol>100;
  const unit=t('kgu');
  gauges[0](t('volume'),(vol>0&&vol<1?+vol.toFixed(1):Math.round(vol))+' %',vol,high?g('cannotLoad'):'');
  gauges[1](t('weight'),Math.round(shownKg)+' '+unit,shownKg/V.payload*100,over?w('Перегруз','Sobrecarga','Overload'):'');
  for(const [k,m] of [['F',V.axle.maxF],['R',V.axle.maxR]]){
   const b=$('v'+k);set(b,(axleKnown?Math.round(actual[k]):'—')+' / '+m+' '+unit);
   b.style.color=axleKnown&&actual[k]>m?'var(--red)':''
  }
  const a=$('book17'),pick=$('gPick'),app=$('app'),bar=$('carryBar');
  const carrying=!!z&&!z.refused;
  const visible=!!list.length||carrying||!!draft.length;
  const readyState=ready&&!carrying&&visible&&!problem;
  bar.hidden=!carrying;
  $('tools').hidden=carrying||planning;
  app.dataset.phase=carrying?'loading':planning?'thinking':problem?'warning':readyState?'done':'empty';
  $('gaugeVol').hidden=$('gaugeKg').hidden=!visible;
  $('qty').textContent=list.length;
  $('loadTab').setAttribute('aria-label',t('myLoad')+' '+list.length);
  let title=g('hello'),tip=g('help');cue=null;
  const item=list.find(i=>i.id===z?.id);
  if(carrying){
   const count=z.totalJobs||list.filter(i=>i.in&&i.trip===trip).length;
   const index=z.success?count:Math.max(1,count-(z.waiting||0));
   set($('carryTime'),w(z.unload?'Выгружаем':'Грузим',z.unload?'Descargando':'Cargando',z.unload?'Unloading':'Loading')+' · '+t('progressCount',{n:index,m:count}));
   [title,tip,cue]=action(item,z,lang)
  }else if(planning){
   title=w('Подбираем место для вещей','Buscamos sitio para todo','Finding space for your items');
   tip=w('Крупные вещи — первыми','Primero lo más grande','Large items first');cue='plan'
  }else if(trifle&&!extra&&!axle){
   // v28.2: only small light things are left after squeezing in: no second trip for them
   const cnt=new Map();for(const i of outside)cnt.set(i.name,(cnt.get(i.name)||0)+1);
   const names=[...cnt].map(([n,k])=>k>1?k+' × '+n:n).join(', ');
   const kgOut=outside.reduce((n,i)=>n+i.kg,0);
   title=w('Почти всё влезло','Cabe casi todo','Nearly everything fits');
   tip=w('В кузов не встали: '+names+' ('+kgOut+' кг). Возьмите их в кабину — второй рейс не нужен. Перед поездкой закрепите груз',
    'No caben en la caja: '+names+' ('+kgOut+' kg). Llévalos en la cabina, no hace falta otro viaje. Sujeta la carga antes de salir',
    'Not in the cargo area: '+names+' ('+kgOut+' kg). Take them in the cab, no second trip needed. Secure the load before you drive');
   cue='secure'
  }else if(outside.length&&!extra&&!axle){
   const names=[...new Set(outside.map(i=>i.name))];
   const shown=names.slice(0,2).join(', ')+(names.length>2?w(' и ещё '+(names.length-2),' y '+(names.length-2)+' más',' and '+(names.length-2)+' more'):'');
   title=w('Не влезло: ','No cabe: ','Didn’t fit: ')+shown;
   // v28: how much is in, how much waits outside and why, and the real number of trips
   const c=counts||{inN:0,inKg:0,outN:outside.length,outKg:0};
   const why=outside.find(i=>i.reason18?.[lang])?.reason18[lang];
   const head=w('Загружено '+c.inN+' шт. · '+c.inKg+' кг. У машины (красным): '+c.outN+' шт. · '+c.outKg+' кг',
    'Cargado: '+c.inN+' · '+c.inKg+' kg. Fuera (en rojo): '+c.outN+' · '+c.outKg+' kg',
    'Loaded: '+c.inN+' · '+c.inKg+' kg. Outside (in red): '+c.outN+' · '+c.outKg+' kg');
   const reason=why||w('не хватило места','no queda sitio','no room left');
   let next;
   if(!trips)next=w('Считаем, сколько нужно рейсов…','Calculando cuántos viajes hacen falta…','Working out how many trips it takes…');
   else if(trips.never.length)next=w(trips.never.join(', ')+' в эту машину не войдёт ни за сколько рейсов — '+(V.id==='trafic'?'возьмите Renault Master':'разберите или возьмите другую машину'),
    trips.never.join(', ')+' no entra en esta furgoneta — '+(V.id==='trafic'?'elige la Renault Master':'desmóntalo o elige otra'),
    trips.never.join(', ')+' won’t fit this van in any number of trips — '+(V.id==='trafic'?'take the Renault Master':'take it apart or use another van'));
   else next=w('Всего '+qtyTrips(lang,1+trips.extra)+(V.id==='trafic'?', или всё за один раз в Renault Master':''),'En total '+qtyTrips(lang,1+trips.extra)+(V.id==='trafic'?', o todo de una vez en la Renault Master':''),qtyTrips(lang,1+trips.extra)+' in all'+(V.id==='trafic'?', or all at once in the Renault Master':''));
   tip=head+'. '+reason.charAt(0).toUpperCase()+reason.slice(1)+'. '+next;cue='outside'
  }else if(problem){
   const blocked=list.find(i=>!i.in);
   title=extra?w('Перегруз на '+extra+' кг','Sobrecarga de '+extra+' kg',extra+' kg overweight'):
    axle?w('Перегруз оси','Eje sobrecargado','Axle overloaded'):
    blocked?blocked.name+' — '+g('cannotLoad').toLowerCase():w('Всё за один рейс не влезает','No cabe todo en un viaje','It won’t fit in one trip');
   cue=extra?'overload':axle?'axle':blocked?'toobig':'trips';
   tip=blocked?w('Проверьте размеры и вес в «Мой груз»','Revisa las medidas y el peso en «Mi carga»','Check size and weight in My cargo'):
    w((extra?'Уберите что-то тяжёлое':'Уберите часть вещей')+' или '+qtyTrips(lang,N),'Reduce la carga o haz '+qtyTrips(lang,N),'Remove some items or take '+qtyTrips(lang,N))
  }else if(readyState){
   // say plainly that this van is the right one and what comes next
   const van=(V.name||'').replace(/\s+L\dH\d$/,'');
   title=w('Всё влезло — '+van+' подходит!','¡Todo cabe! La '+van+' te sirve','Everything fits — the '+van+' is right');
   const n=0; // owner: no straps shown, customers secure the load themselves
   tip=n?w('Советуем закрепить '+(n===1?'одним ремнём':n+' ремнями')+', как показано. Можно бронировать','Sujeta con '+n+(n===1?' correa':' correas')+' (puntos marcados). Ya puedes reservar','Tie with '+n+(n===1?' strap':' straps')+' (points shown). Ready to book'):
    w('Перед поездкой закрепите груз. Можно бронировать','Antes de salir, sujeta la carga. Ya puedes reservar','Secure the load before you drive. Ready to book');
   // v29: say which furniture has to be taken apart
   const apart=[...new Set(list.filter(i=>i.in&&(i.apart18||i.kind==='panel'&&i.parent)).map(i=>i.parent?.name||i.name))];
   if(apart.length)tip=w('Нужно разобрать: ','Hay que desmontar: ','Take apart: ')+apart.join(', ')+'. '+tip;
   // v29: pallets go in by forklift or pallet truck
   if(list.some(i=>i.in&&i.unpacked18))tip=w('Кирпич с поддона погружен вручную, пачками. ','Los ladrillos del palé van cargados a mano, por paquetes. ','The bricks from the pallet are loaded by hand, in packs. ')+tip;
   else if(list.some(i=>i.in&&i.requiresLift))tip=w('Для поддона нужен погрузчик или рохля на месте загрузки и выгрузки. ','Para el palé hace falta carretilla o transpaleta al cargar y al descargar. ','The pallet needs a forklift or pallet truck at loading and unloading. ')+tip;
   cue=V.id==='trafic'?'fit-trafic':'fit-master'
  }
  if(departed&&readyState){
   title=w('Готово! Машина уехала с вашими вещами','¡Listo! La furgoneta se va con tus cosas','Done! The van is on its way with your things');
   tip=w('Перед поездкой закрепите груз. Бронируйте или верните машину, чтобы что-то поменять','Antes de salir, sujeta la carga. Reserva o haz volver la furgoneta para cambiar algo','Secure the load before you drive. Book it, or bring the van back to change something');cue='gone'
  }
  set($('gHello'),title);set($('gTip'),tip);
  pick.hidden=carrying||planning;
  set(pick,problem?t('myLoad'):departed&&readyState?w('Вернуть машину','Volver','Bring it back'):readyState?g('moreItems'):g('choose'));
  pick.classList.toggle('start17',!visible);
  a.hidden=!visible||planning&&!carrying;
  a.href=booking(lang,o.book&&{...o.book,trips:trifle?1:outside.length?(trips?1+trips.extra:null):N});
  // v28: trips for what waits outside come from a real calculation, never a fixed two
  const split=problem&&!carrying&&!trifle&&(outside.length>0?!!trips&&!trips.never.length:!list.some(i=>!i.in)&&N>1);
  if(outside.length&&trips&&!trips.never.length)N=1+trips.extra;
  set(a,problem&&!carrying&&!trifle?(split?w(qtyTrips(lang,N)+' · бронь',qtyTrips(lang,N)+' · reservar',qtyTrips(lang,N)+' · book'):w('Обсудить перевозку','Consultar opciones','Discuss options')):
   w('Забронировать · '+RATES[V.id]+' €/сутки','Reservar · '+RATES[V.id]+' €/día','Book · €'+RATES[V.id]+'/day'));
  $('goFilm').hidden=!readyState||failed;
  return [title,tip].join(' ')
 }
 return {draw,cue:()=>cue}
}
