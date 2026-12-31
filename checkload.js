// No changes to the current plan until the customer has seen any exclusions.
const copy={
 title:['Не всё проходит в фургон','Hay objetos que no caben','Some items won’t fit'],
 tall:['Слишком высокий для двери','Demasiado alto para la puerta','Too tall for the doorway'],
 over:['Выше потолка фургона','Supera la altura interior','Taller than the cargo bay'],
 height:['Высота предмета','Altura del objeto','Item height'],
 rear:['Задний проём','Puerta trasera','Rear opening'],
 side:['Боковой проём','Puerta lateral','Side opening'],
 inside:['Высота внутри','Altura interior','Interior height'],
 upright:['Холодильник перевозим стоя.','La nevera se transporta de pie.','The fridge travels upright.'],
 short:['Чтобы пройти стоя, нужно ещё {n} см.','Faltan {n} cm para que pase de pie.','It needs {n} cm more clearance to pass upright.'],
 reviewed:['Проверьте настоящие размеры с упаковкой.','Comprueba las medidas reales con embalaje.','Check the actual measurements including packaging.'],
 fix:['Изменить список','Editar lista','Edit list'],
 rest:['Загрузить только подходящие ({n})','Cargar solo los que caben ({n})','Load only the items that fit ({n})'],
 restOne:['Загрузить без холодильника ({n})','Cargar sin la nevera ({n})','Load without the fridge ({n})'],
 more:['Ещё не помещается {n} шт.','Otros objetos que no caben: {n}','Other items that do not fit: {n}'],
 exit:['Отменить добавление','Cancelar','Cancel'],
};
export function reviewLoad({blocked,valid,V,lang,dims,t,detail,fix,accept,cancel,say,quiet}){
 const $=k=>document.getElementById(k),box=$('loadReview'),root=$('reviewReason');
 const word=(k,n)=>copy[k][{ru:0,es:1,en:2}[lang]].replace('{n}',n);
 const high=blocked.find(i=>i.def==='fridge'&&dims(i).dw>V.doorRear.h)||
   blocked.find(i=>i.up&&dims(i).dw>V.doorRear.h);
 const it=high||blocked[0],h=dims(it).dw,fridge=high&&it.def==='fridge';
 const number=n=>n.toLocaleString({ru:'ru-RU',es:'es-ES',en:'en-GB'}[lang]);
 const line=(tag,text,parent=root)=>{const el=document.createElement(tag);el.textContent=text;parent.append(el);return el};
 const name=i=>i.name+' · '+[i.L,i.W,i.H].join(' × ')+' '+t('cm');
 root.replaceChildren();
 $('reviewTitle').textContent=word(high?(h>V.hold.H?'over':'tall'):'title');
 $('reviewImage').src='m/ic/'+it.m+'.webp';
 $('reviewItem').textContent=name(it);
 $('reviewClose').setAttribute('aria-label',word('exit'));
 if(high){
  const table=line('dl','');
  for(const [key,n] of [['height',h],['rear',V.doorRear.h],['side',V.doorSide.h],['inside',V.hold.H]]){
   line('dt',word(key),table);line('dd',number(n)+' '+t('cm'),table);
  }
  line('p',(fridge?word('upright')+' ':'')+word('short',number(h-V.doorRear.h))+' '+word('reviewed'));
 }else line('p',detail(it));
 if(blocked.length>1){
  const others=blocked.filter(i=>i!==it);
  const lines=new Map();
  for(const a of others)lines.set(name(a),(lines.get(name(a))||0)+1);
  const details=line('details','');line('summary',word('more',others.length),details);
  for(const [what,count] of lines)line('p',count+' × '+what,details)
 }
 function finish(fn){
  quiet();box.close();box.oncancel=null;
  for(const id of ['reviewClose','reviewEdit','reviewContinue'])$(id).onclick=null;
  fn?.()
 }
 $('reviewClose').onclick=()=>finish(cancel);
 $('reviewEdit').textContent=word('fix');
 $('reviewEdit').onclick=()=>finish(fix);
 const button=$('reviewContinue');
 button.hidden=!valid.length;
 button.textContent=word(fridge&&blocked.every(i=>i.def==='fridge')?'restOne':'rest',valid.length);
 button.onclick=()=>finish(accept);
 box.oncancel=e=>{e.preventDefault();finish(fix)};
 box.showModal();$('reviewEdit').focus({preventScroll:true});
 say(detail(it),fridge&&V.doorRear.h===182?'tooTall':'check')
}

// Accepting a change is the only way a later request can move earlier cargo.
export function reviewExtra({item,plan,trip,accept,done,say,quiet,lang,t}){
 const $=id=>document.getElementById(id),box=$('loadReview'),root=$('reviewReason');
 const tr=(ru,es,en)=>({ru,es,en})[lang];
 const n=plan?.moved.length,extra=plan?.extra;
 const title=plan?tr('Нужно переставить коробки','Hay que mover unas cajas','Some boxes need moving'):
  tr('Нужен ещё один рейс','Hace falta otro viaje','Another trip is needed');
 const detail=plan?tr(
  'Вынесем коробки ('+n+' шт.), загрузим «'+item.name+'» и вернём коробки в кузов. Остальные вещи останутся на месте.',
  'Sacaremos '+n+' cajas, cargaremos «'+item.name+'» y volveremos a colocar las cajas. El resto no se mueve.',
  'We’ll take out '+n+' boxes, load the '+item.name.toLowerCase()+' and put the boxes back. Everything else stays in place.'):
  tr('При такой укладке всё за один рейс не поместится. Уже загруженные вещи останутся на месте.',
     'Con esta distribución no cabe todo en un viaje. Lo que ya está cargado se queda en su sitio.',
     'With this arrangement the whole load won’t fit in one trip. The items already loaded stay in place.');
 const time=plan?tr('Дополнительно','Tiempo extra','Extra time')+' ≈ '+extra.min+'–'+extra.max+' '+tr('мин','min','min'):'';
 $('reviewTitle').textContent=title;
 $('reviewImage').src='m/ic/'+item.m+'.webp';
 $('reviewItem').textContent=item.name+' · '+[item.L,item.W,item.H].join(' × ')+' '+t('cm');
 const line=(tag,text)=>{const el=document.createElement(tag);el.textContent=text;root.append(el)};
 root.replaceChildren();line('p',detail);
 if(plan){
  line('strong',time);
  line('p',tr('Чтобы сэкономить время, укажите крупные вещи в начале.','Para ahorrar tiempo, incluye los objetos grandes desde el principio.','To save time, include bulky items from the start.'))
 }
 const yes=$('reviewEdit'),no=$('reviewContinue'),close=$('reviewClose');
 function finish(ok){
  quiet();box.close();box.oncancel=yes.onclick=no.onclick=close.onclick=null;
  done();if(ok)accept()
 }
 yes.textContent=plan?tr('Переложить и загрузить','Mover las cajas y cargar','Move boxes and load'):
  tr('Добавить в рейс ','Añadir al viaje ','Add to trip ')+trip;
 no.hidden=false;no.textContent=tr('Оставить как есть','Dejar como está','Keep as is');
 close.setAttribute('aria-label',no.textContent);
 yes.onclick=()=>finish(true);no.onclick=close.onclick=()=>finish(false);
 box.oncancel=e=>{e.preventDefault();finish(false)};
 box.showModal();yes.focus({preventScroll:true});
 say(title+'. '+detail+' '+time)
}
