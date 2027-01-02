import {sofaVolume} from './shape11.js?v=42';
// All new questions use the existing, keyboard-accessible load review.
const pick=(lang,ru,es,en)=>({ru,es,en})[lang]||es;
const round=(num,lang)=>Number(num.toFixed(2)).toLocaleString(lang);
const $=key=>document.getElementById(key);
export function choice({lang,item,title,text,detail,yes,no,say,quiet}){
 const dialog=$('loadReview'),content=$('reviewReason'),ok=$('reviewEdit'),cancel=$('reviewContinue'),x=$('reviewClose');
 if(dialog.open)return Promise.resolve(null);
 $('reviewTitle').textContent=title;
 $('reviewImage').src='m/ic/'+(item.m||'box')+'.webp';
 $('reviewItem').textContent=item.name+' · '+[item.L,item.W,item.H].join(' × ')+' '+pick(lang,'см','cm','cm');
 content.replaceChildren();
 for(const s of [text,detail])if(s){const el=document.createElement('p');el.textContent=s;content.append(el)}
 ok.textContent=yes||pick(lang,'Да','Sí','Yes');
 cancel.hidden=false;cancel.textContent=no||pick(lang,'Нет','No','No');
 x.setAttribute('aria-label',pick(lang,'Отменить','Cancelar','Cancel'));
 return new Promise(resolve=>{
  const finish=value=>{
   quiet();dialog.oncancel=ok.onclick=cancel.onclick=x.onclick=null;
   dialog.close();resolve(value)
  };
  ok.onclick=()=>finish(true);cancel.onclick=()=>finish(false);
  x.onclick=()=>finish(null);dialog.oncancel=e=>{e.preventDefault();finish(null)};
  dialog.showModal();ok.focus({preventScroll:true});
  say(title+' '+(text||''))
 })
}
export function askPosition(q,all,config){
 const {lang}=config,word=(...args)=>pick(lang,...args);
 const item=all.find(i=>i.id===q.id);
 const number=it=>all.filter(i=>i.def===it.def).findIndex(i=>i.id===it.id)+1;
 const a=number(item),b=number(all.find(i=>i.id===q.base)||item);
 const degree=Math.ceil(item.tiltDeg||0)+'°';
 const prompts={
  cabinetInside:word('Можно положить вещи внутрь '+(all.find(i=>i.id===q.base)?.def==='dresser'?'комода':'шкафа')+'?', '¿Podemos poner las cajas dentro '+(all.find(i=>i.id===q.base)?.def==='dresser'?'de la cómoda':'del armario')+'?', 'May we put the items inside the cabinet?'),
  sofaFlip:word(a===2&&b===1?'Можно положить второй диван ножками вверх на первый (проложив одеяло)?':'Можно положить диван №'+a+' ножками вверх на диван №'+b+', проложив одеяло?',
   '¿Podemos poner el sofá '+a+' boca abajo encima del sofá '+b+' (con una manta en medio)?',
   'May we put sofa '+a+' upside down on sofa '+b+' with a blanket in between?'),
  sofaStack:word('Можно поставить диван №'+a+' на диван №'+b+', проложив одеяло?',
   '¿Podemos poner el sofá '+a+' encima del sofá '+b+' (con una manta en medio)?',
   'May we stack sofa '+a+' on sofa '+b+' with a blanket in between?'),
  heavySofa:word('Можно положить «'+item.name+'» на диван, проложив одеяло?',
   '¿Podemos poner «'+item.name+'» sobre el sofá con una manta en medio?',
   'May we put the '+item.name.toLowerCase()+' on the sofa with a blanket in between?'),
  sofaEnd:word('Можно поставить диван на торец?','¿Podemos colocar el sofá de pie sobre un extremo?','May we stand the sofa on one end?'),
  lift18:word('Чтобы загрузить поддон, нужен погрузчик или рохля. Загрузить поддон?','Para cargar el palé hace falta una carretilla o transpaleta. ¿Lo cargamos?','A forklift or pallet truck is needed to load the pallet. Load it?'),
  disassembleAll:word('Можно разбирать мебель, если понадобится?','¿Podemos desmontar muebles si hace falta?','May we take furniture apart if needed?'),
  wardrobeSide:word('Можно положить шкаф на бок?','¿Podemos tumbar el armario de lado?','May we lay the wardrobe on its side?'),
  wardrobeBack:word('Можно положить шкаф на заднюю стенку?','¿Podemos tumbar el armario sobre la parte trasera?','May we lay the wardrobe on its back?'),
  bikeFlat:word('Можно положить велосипед на бок?','¿Podemos tumbar la bicicleta?','May we lay the bicycle on its side?'),
  tvFlat:word('Можно положить телевизор плашмя сверху на коробки? Заверните его в одеяло — он хрупкий.','¿Podemos poner la tele tumbada encima de las cajas? Envuélvela en una manta: es frágil.','May we lay the TV flat on top of the boxes? Wrap it in a blanket: it is fragile.'),
  fridgeTilt:word('Можно наклонить холодильник до '+degree+' при погрузке?','¿Podemos inclinar la nevera hasta '+degree+' al cargarla?','May we tilt the fridge up to '+degree+' to pass the door?')
 };
 const text=q.key==='fridgeTilt'?word('В пути холодильник будет стоять вертикально.','Durante el viaje irá de pie.','The fridge will travel upright.'):
  q.key==='lift18'?word('Если «Нет» — роботы перегрузят кирпич с поддона в машину вручную, пачками.','Si eliges «No», los robots pasarán los ladrillos del palé a la furgoneta a mano, por paquetes.','If you choose No, the robots will move the bricks from the pallet into the van by hand, in packs.'):q.key==='disassembleAll'?word('Разберём только то, что действительно нужно, и перечислим в итоге. Если «Нет» — пересчитаю без разборки.','Solo desmontaremos lo necesario y lo indicaremos al final. Si eliges «No», recalcularé sin desmontar.','We only take apart what is really needed and list it at the end. If you choose No, I’ll recalculate without it.'):word('Если выбрать «Нет», я пересчитаю укладку без этого варианта.','Si eliges «No», volveré a calcular la carga sin esta opción.','If you choose No, I’ll recalculate without this option.');
 const desc=item.askOrientations?.[item.o];
 const title=prompts[q.key]||desc?.[lang]||desc?.es||word('Можно повернуть предмет?','¿Podemos girar el objeto?','May we rotate the item?');
 return choice({...config,item:q.key==='cabinetInside'?all.find(i=>i.id===q.base)||item:item,title,text})
}
export function explainTrips(all,V,lang,denied=[]){
 const w=(...a)=>pick(lang,...a),n=x=>round(x,lang);
 const {L,W,H,arches}=V.hold;
 const limit=Math.min(V.payload,V.mass.gvw-V.mass.kerb);
 const kg=all.reduce((s,i)=>s+i.kg,0)-limit;
 const volume=(all.reduce((s,i)=>s+sofaVolume(i),0)-L*W*H+(V.arch?(V.arch.u1-V.arch.u0)*(W-arches)*V.arch.h:0))/1e6;
 const reasons=[];
 if(kg>0)reasons.push(w('Превышение грузоподъёмности на '+n(kg)+' кг.','Se supera la carga útil en '+n(kg)+' kg.','The load is '+n(kg)+' kg over the payload limit.'));
 if(volume>0)reasons.push(w('По объёму не хватает минимум '+n(Math.ceil(100*volume)/100)+' м³.','Faltan al menos '+n(Math.ceil(100*volume)/100)+' m³.','At least '+n(Math.ceil(100*volume)/100)+' m³ more space is needed.'));
 if(denied.includes('sofaFlip')&&all.filter(i=>i.def==='sofa').length>=2)
  reasons.push(w('Без переворота дивана уложить весь список за один рейс не удалось.','Sin invertir el sofá no encontré una distribución para un solo viaje.','I couldn’t fit the entire list in one trip without turning the sofa upside down.'));
 if(!reasons.length)reasons.push(w('Я не нашёл укладку за один рейс с достаточной опорой и свободным проходом через двери.','No encontré una distribución para un solo viaje con apoyo suficiente y paso libre por las puertas.','I couldn’t find a single-trip arrangement with adequate support and a clear route through the doors.'));
 return reasons.join(' ')
}
export function tripChoice(all,V,denied,config,existing=[]){
 const {lang}=config,w=(...a)=>pick(lang,...a);
 const trip=Math.max(...all.map(x=>x.trip)),later=all.filter(i=>i.trip>1);
 const groups=new Map();for(const it of later)groups.set(it.name,(groups.get(it.name)||0)+1);
 const count=[...groups].map(([name,n])=>n===1?name:n+' × '+name).join(', ');
 const description=explainTrips(all,V,lang,denied);
 return choice({...config,item:later[0],
  title:w('Понадобится рейсов — '+trip,'Se necesitan '+trip+' viajes',trip+' trips needed'),
  text:description,detail:w('Отдельно поедут','En otro viaje','To take separately')+' — '+count+'. '+w('Можно также выбрать фургон побольше.','Otra opción es una furgoneta más grande.','A larger van is another option.'),
  yes:w('Разделить на '+trip+(trip>4?' рейсов':' рейса'),'Dividir en '+trip+' viajes','Split into '+trip+' trips'),
  no:existing.length?w('Оставить как есть','Dejar como está','Keep as is'):w('Изменить список','Editar lista','Edit list')})
}
