import {SITE18} from './summary.js?v=46';
import {reserveF18,reserveR18} from './limits18.js?v=46';
import {originals18,question18,shown18,grouped18,input18,read18,group18,ungroup18} from './manifest18.js?v=46';
import {skit} from './skit11.js?v=46';
import {startSong,stopSong} from './song.js?v=46';
import {compute,hurry11} from './compute11.js?v=46';
import {askPosition,choice} from './choice11.js?v=46';
import {loadOrder} from './packing.js?v=46';
import * as rules11 from './rules11.js?v=46';
import {reviewExtra} from './checkload.js?v=46';
import {installGuide} from './guide.js?v=46';
import {BUILD19} from './buildcatalog19.js?v=46';
import {stock19,cargo19,save19,restore19} from './catalogunits19.js?v=46';
import {createNarrator,initialLanguage} from './narration.js?v=46';
import {createDisplay,details,estimate19} from './display17.js?v=46';
let guide;
import {drawFloor} from './floor.js?v=46';
import {strapPlan} from './strapplan17.js?v=46';
import {symbol,setupIcons,locales} from './design.js?v=46';
// Planificador de carga (QTime). Todo en el navegador: no se envía ni se guarda nada en servidores.
import {VEHICLES,DEFAULT_VEHICLE} from './vehicles.js?v=46';
import {withCab,pet} from './qitems/cabin.js?v=46';
import {estimate as fitsTrafic,RATES} from './estimate.js?v=46';
// v29: fit the page to the part of the screen that is really visible (iPhone Safari toolbar)
function fitViewport(){
 const vv=window.visualViewport,h=Math.round(Math.min(window.innerHeight||1e5,vv?vv.height*(vv.scale||1):1e5));
 if(h>200&&h<1e5)document.documentElement.style.setProperty('--app-h',h+'px')
}
fitViewport();
window.visualViewport?.addEventListener('resize',fitViewport);
window.addEventListener('resize',fitViewport);
window.addEventListener('orientationchange',()=>setTimeout(fitViewport,350));
let cabinId='';
const $=id=>document.getElementById(id);

// ===== Furgoneta: todo sale de vehicles.js =====
let V,HOLD,ARCH,DOOR_REAR,DOOR_SIDE,PAYLOAD,EMPTY_F,EMPTY_R,MAX_F,MAX_R,X0,XF,XR,WB,STATIC;
function useVehicle(id){V=withCab(VEHICLES[id]||VEHICLES[DEFAULT_VEHICLE],cabinId);HOLD=V.hold;ARCH=V.arch;DOOR_REAR=V.doorRear;DOOR_SIDE=V.doorSide;PAYLOAD=V.payload;
 ({emptyF:EMPTY_F,emptyR:EMPTY_R,maxF:MAX_F,maxR:MAX_R}=V.axle);({x0:X0,xf:XF,xr:XR}=V.scene);WB=XF-XR;
 // v28: the same axle baseline as the planner (real kerb mass, counted once)
 EMPTY_F+=reserveF18(V);EMPTY_R+=reserveR18(V);
 const aw=(HOLD.W-HOLD.arches)/2;STATIC=ARCH?[{u:ARCH.u0,v:0,w:0,du:ARCH.u1-ARCH.u0,dv:aw,dw:ARCH.h},{u:ARCH.u0,v:HOLD.W-aw,w:0,du:ARCH.u1-ARCH.u0,dv:aw,dw:ARCH.h}]:[]}
// The van is chosen before the 3D scene starts: ?van=trafic or the van saved in a plan link
const bootVan=(()=>{try{
 const q=new URLSearchParams(location.search).get('van');if(q&&Object.hasOwn(VEHICLES,q))return q;
 const m=location.hash.match(/plan=([\w-]+)/);
 if(m){const st=JSON.parse(decodeURIComponent(escape(atob(m[1].replace(/-/g,'+').replace(/_/g,'/')))));if(Object.hasOwn(VEHICLES,st?.v))return st.v}
}catch{}return DEFAULT_VEHICLE})();
useVehicle(bootVan);
const short=v=>v.name.replace(/^Renault /,'').split(' ')[0];

// ===== Textos (sin palabras técnicas) =====
const T={
es:{loading:'Cargando 3D…',step1:'Elige las cosas',step2:'Mira si cabe',step3:'Reserva',hint1:'Toca una cosa: se carga sola en la furgoneta',
volume:'Espacio ocupado',weight:'Peso',catalog:'Elige las cosas',own:'Otra cosa',ownTitle:'Otra cosa',ownName:'Nombre',add:'Cargar',
undo:'Deshacer',more:'Más',close:'Cerrar',change:'Cambiar',prev:'Atrás',next:'Siguiente',
book:'Todo cabe → Reservar {v}',bookN:'Reservar {v} · {n} viajes',bookOff:'Reservar {v}',bookWhy0:'Primero elige las cosas',bookWhy:'Antes, que todo quepa',
rotY:'Girar',lay:'Tumbar',stand:'De pie',rotX:'De lado',rotZ:'Inclinar',auto:'Mejor sitio',toCab:'Hacia la cabina',toDoor:'Hacia las puertas',left:'Izquierda',right:'Derecha',onTop:'Encima',entry:'Cómo meterlo',del:'Quitar',
sizes:'Medidas',len:'Largo',wid:'Ancho',hei:'Alto',kg:'Peso',
glass:'Techo de cristal',howLoad:'Cómo cargar',doorsOpen:'Abrir puertas',doorsClose:'Cerrar puertas',voice:'Hablar',voiceOn:'Te escucho…',soundOn:'Sonido: sí',soundOff:'Sonido: no',share:'Guardar / Compartir',
trips:'Viajes',trip:'Viaje {n}',mine:'En la furgoneta',details:'Peso delante y detrás',front:'Delante',rear:'Detrás',vehicle:'Furgoneta',language:'Idioma',clear:'Vaciar todo',clearQ:'¿Vaciar todo?',clearYes:'Sí, vaciar',no:'No',
stEmpty:'Aún no hay nada',stOk:'Todo cabe',stTrips:'Hacen falta {n} viajes con la {v}',stNo:'{n} no cabe',stKg:'Demasiado peso',stDoor:'{n} no pasa por la puerta',
fill:'{n} cosas · {p} % lleno',loaded:'{n}: cargado',loadedT:'{n}: va en el viaje {t}',nothing:'Nada que deshacer',
err3d:'No se pudo cargar el 3D. Puedes seguir eligiendo cosas: los cálculos funcionan.',retry:'Reintentar',noGL:'Este navegador no muestra 3D. Puedes seguir eligiendo cosas: los cálculos funcionan.',slow:'Internet va lento, seguimos cargando…',
noFit:'{n} no cabe en la furgoneta. Gíralo, cambia las medidas o quita algo.',overKg:'Demasiado peso: {k} de {p} kg.',overAx:'Demasiado peso {a}. Pon lo pesado más al centro.',axF:'delante',axR:'detrás',
tryOther:'No cabe en la {a} → coge la {b}.',
eStraight:'{n} entra recto por {d}.',eTurned:'{n} solo pasa girado por {d}.',eTilted:'{n} solo pasa inclinado por {d}.',eNever:'{n} no pasa por ninguna puerta.',dRear:'las puertas traseras',dSide:'la puerta lateral',
tipEmpty:'Toca una cosa de la lista.',tipHeavy:'Lo pesado, abajo y contra la pared de la cabina.',tipFridge:'Nevera: solo de pie.',tipSofa:'Sofá: a lo largo del lateral.',tipStrap:'Átalo con correa aquí: anillas marcadas en el suelo.',tipWasher:'Lavadora: de pie, contra la pared de la cabina.',tipMattress:'Colchón: de canto, junto al lateral.',
fridgeOnly:'La nevera va solo de pie.',cantRot:'Así no cabe aquí.',blocked:'No se puede mover más.',moved:'Hecho.',
stepT:'Paso {i} de {n}: {x}',stepLast:'Listo.',pCab:'contra la cabina',pDoor:'junto a las puertas',pMid:'en el centro',pL:'a la izquierda',pR:'a la derecha',pC:'en medio',pTop:'encima',oStand:'de pie',oLay:'tumbado',noSteps:'Primero carga algo.',
voiceNo:'Aquí no funciona la voz. Usa los botones.',voiceDenied:'No hay permiso para el micrófono. Usa los botones.',voiceWhat:'No te entendí. Prueba: «carga el sofá», «gira», «a la cabina», «quita».',
copied:'Enlace copiado. El plan va dentro del enlace.',strap:'Atar con correa',strapOn:'Atado con correa',drive:'¡Vamos!',shot:'Foto',shotShare:'Compartir',shotSave:'Guardar',shotHint:'En iPhone: mantén pulsada la foto para guardarla.',ar:'La Master en tu calle',arHint:'Apunta el móvil a un suelo plano. Hace falta luz de día.',arGo:'Abrir cámara',reset:'Dejar como estaba',ready:'¡Todo listo! ¿Reservamos la {v}?',bookShort:'Reservar',stay:'Quedarme',count:'Vamos a las fechas en {n} s…',dMoved:'{n} cosas se han movido: átalas con correa.',dMoved1:'{x} se ha movido: átalo con correa.',dOk:'Nada se ha movido.',shareHint:'Copia este enlace. El plan va dentro del enlace.',restored:'Plan abierto desde el enlace.'},
en:{loading:'Loading 3D…',step1:'Pick your things',step2:'See if it fits',step3:'Book',hint1:'Tap a thing: it loads into the van by itself',
volume:'Space used',weight:'Weight',catalog:'Pick your things',own:'Something else',ownTitle:'Something else',ownName:'Name',add:'Load',
undo:'Undo',more:'More',close:'Close',change:'Change',prev:'Back',next:'Next',
book:'All fits → Book the {v}',bookN:'Book the {v} · {n} trips',bookOff:'Book the {v}',bookWhy0:'Pick your things first',bookWhy:'First make everything fit',
rotY:'Turn',lay:'Lay down',stand:'Stand up',rotX:'On its side',rotZ:'Tilt',auto:'Best spot',toCab:'Towards the cab',toDoor:'Towards the doors',left:'Left',right:'Right',onTop:'On top',entry:'How to get it in',del:'Remove',
sizes:'Size',len:'Length',wid:'Width',hei:'Height',kg:'Weight',
glass:'Glass roof',howLoad:'How to load',doorsOpen:'Open doors',doorsClose:'Close doors',voice:'Speak',voiceOn:'Listening…',soundOn:'Sound: on',soundOff:'Sound: off',share:'Save / Share',
trips:'Trips',trip:'Trip {n}',mine:'In the van',details:'Weight front and back',front:'Front',rear:'Back',vehicle:'Van',language:'Language',clear:'Clear all',clearQ:'Clear everything?',clearYes:'Yes, clear',no:'No',
stEmpty:'Nothing loaded yet',stOk:'Everything fits',stTrips:'You need {n} trips with the {v}',stNo:'{n} does not fit',stKg:'Too heavy',stDoor:'{n} does not go through the door',
fill:'{n} things · {p} % full',loaded:'{n}: loaded',loadedT:'{n}: goes in trip {t}',nothing:'Nothing to undo',
err3d:'3D could not load. You can still pick things: the maths works.',retry:'Try again',noGL:'This browser cannot show 3D. You can still pick things: the maths works.',slow:'Slow internet, still loading…',
noFit:'{n} does not fit in the van. Turn it, change the size or remove something.',overKg:'Too heavy: {k} of {p} kg.',overAx:'Too much weight at the {a}. Put heavy things nearer the middle.',axF:'front',axR:'back',
tryOther:'Does not fit the {a} → take the {b}.',
eStraight:'{n} goes in straight through {d}.',eTurned:'{n} only goes in turned, through {d}.',eTilted:'{n} only goes in tilted, through {d}.',eNever:'{n} does not go through any door.',dRear:'the back doors',dSide:'the side door',
tipEmpty:'Tap a thing in the list.',tipHeavy:'Heavy things low and against the cab wall.',tipFridge:'Fridge: upright only.',tipSofa:'Sofa: along the side.',tipStrap:'Strap it here: rings marked on the floor.',tipWasher:'Washing machine: upright, against the cab wall.',tipMattress:'Mattress: on its edge along the side.',
fridgeOnly:'The fridge travels upright only.',cantRot:'Like that it does not fit here.',blocked:'It cannot move further.',moved:'Done.',
stepT:'Step {i} of {n}: {x}',stepLast:'Done.',pCab:'against the cab',pDoor:'by the doors',pMid:'in the middle',pL:'on the left',pR:'on the right',pC:'in the centre',pTop:'on top',oStand:'standing',oLay:'lying',noSteps:'Load something first.',
voiceNo:'Voice does not work here. Use the buttons.',voiceDenied:'No microphone permission. Use the buttons.',voiceWhat:'Did not get that. Try: “load the sofa”, “turn”, “to the cab”, “remove”.',
copied:'Link copied. The plan is inside the link.',strap:'Strap it',strapOn:'Strapped',drive:'Let’s go!',shot:'Photo',shotShare:'Share',shotSave:'Save',shotHint:'On iPhone: press and hold the photo to save it.',ar:'The Master in your street',arHint:'Point the phone at flat ground. Daylight helps.',arGo:'Open camera',reset:'Put it back',ready:'All set! Shall we book the {v}?',bookShort:'Book',stay:'Stay here',count:'Going to the dates in {n} s…',dMoved:'{n} things moved: strap them.',dMoved1:'{x} moved: strap it.',dOk:'Nothing moved.',shareHint:'Copy this link. The plan is inside the link.',restored:'Plan opened from the link.'},
ru:{loading:'Загрузка 3D…',step1:'Выберите вещи',step2:'Смотрите, влезает ли',step3:'Забронировать',hint1:'Нажмите на вещь — она сама загрузится в машину',
volume:'Занято места',weight:'Вес',catalog:'Выберите вещи',own:'Своя вещь',ownTitle:'Своя вещь',ownName:'Название',add:'Загрузить',
undo:'Отменить',more:'Ещё',close:'Закрыть',change:'Изменить',prev:'Назад',next:'Далее',
book:'Всё влезает → Забронировать {v}',bookN:'Забронировать {v} · {n} рейса',bookOff:'Забронировать {v}',bookWhy0:'Сначала выберите вещи',bookWhy:'Сначала нужно, чтобы всё влезло',
rotY:'Повернуть',lay:'Положить',stand:'Поставить',rotX:'На бок',rotZ:'Наклонить',auto:'Лучшее место',toCab:'К кабине',toDoor:'К дверям',left:'Влево',right:'Вправо',onTop:'Наверх',entry:'Как занести',del:'Убрать',
sizes:'Размеры',len:'Длина',wid:'Ширина',hei:'Высота',kg:'Вес',
glass:'Стекло',howLoad:'Как грузить',doorsOpen:'Открыть двери',doorsClose:'Закрыть двери',voice:'Микрофон',voiceOn:'Слушаю…',soundOn:'Озвучка включена',soundOff:'Озвучка выключена',share:'Сохранить / Поделиться',
trips:'Рейсы',trip:'Рейс {n}',mine:'В машине',details:'Вес спереди и сзади',front:'Спереди',rear:'Сзади',vehicle:'Машина',language:'Язык',clear:'Очистить всё',clearQ:'Очистить всё?',clearYes:'Да, очистить',no:'Нет',
stEmpty:'Пока ничего нет',stOk:'Всё влезает',stTrips:'Нужно {n} рейса на {v}',stNo:'{n} не влезает',stKg:'Перегруз',stDoor:'{n} не проходит в дверь',
fill:'{n} вещ. · занято {p} %',loaded:'{n}: загружено',loadedT:'{n}: едет {t}-м рейсом',nothing:'Нечего отменять',
err3d:'3D не загрузилось. Вещи выбирать можно — расчёт работает.',retry:'Повторить',noGL:'Этот браузер не показывает 3D. Вещи выбирать можно — расчёт работает.',slow:'Медленный интернет, загружаем…',
noFit:'{n} не влезает. Поверните, измените размер или уберите что-то.',overKg:'Перегруз: {k} из {p} кг.',overAx:'Слишком тяжело {a}. Переложите тяжёлое ближе к середине.',axF:'спереди',axR:'сзади',
tryOther:'Не влезает в {a} → возьмите {b}.',
eStraight:'{n} проходит прямо через {d}.',eTurned:'{n} пройдёт только повёрнутым через {d}.',eTilted:'{n} пройдёт только наклонённым через {d}.',eNever:'{n} не пройдёт ни в одну дверь.',dRear:'задние двери',dSide:'сдвижную дверь',
tipEmpty:'Выберите нужную вещь внизу экрана.',tipHeavy:'Тяжёлое — вниз и к перегородке.',tipFridge:'Холодильник — только стоя.',tipSofa:'Диван — вдоль борта.',tipStrap:'Закрепите груз ремнями за кольца на полу.',tipWasher:'Стиралка — стоя, к перегородке.',tipMattress:'Матрас — на ребро вдоль борта.',
fridgeOnly:'Холодильник — только стоя.',cantRot:'Так здесь не влезает.',blocked:'Дальше не сдвинуть.',moved:'Готово.',
stepT:'Шаг {i} из {n}: {x}',stepLast:'Готово.',pCab:'к перегородке',pDoor:'у дверей',pMid:'в середину',pL:'слева',pR:'справа',pC:'по центру',pTop:'сверху',oStand:'стоя',oLay:'лёжа',noSteps:'Сначала загрузите вещи.',
voiceNo:'Голос здесь не работает. Пользуйтесь кнопками.',voiceDenied:'Нет доступа к микрофону. Пользуйтесь кнопками.',voiceWhat:'Не понял. Скажите: «загрузи диван», «поверни», «к кабине», «убери».',
copied:'Ссылка скопирована. План — внутри ссылки.',strap:'Закрепить ремнём',strapOn:'Закреплено ремнём',drive:'Поехали',shot:'Снимок',shotShare:'Поделиться',shotSave:'Сохранить',shotHint:'На iPhone: нажмите и держите фото, чтобы сохранить.',ar:'Master у вас во дворе',arHint:'Наведите телефон на ровную землю. Нужен дневной свет.',arGo:'Открыть камеру',reset:'Вернуть как было',ready:'Всё готово! Бронируем {v}?',bookShort:'Забронировать',stay:'Остаться',count:'Переход к датам через {n} с…',dMoved:'{n} вещи сдвинулись — закрепите их ремнями.',dMoved1:'{x} сдвинулся — закрепите ремнём.',dOk:'Ничего не сдвинулось.',shareHint:'Скопируйте ссылку. План — внутри ссылки.',restored:'План открыт по ссылке.'}};
// иконки — маленькие превью наших 3D-моделей (m/ic/*.webp)
const icon=d=>`<img class="ic" src="m/ic/${d.m||'box'}.webp" alt="" width="44" height="44" decoding="async">`;
const ITEMS=[
 {id:'armchair',m:'armchair',L:88,W:85,H:86,kg:28,n:{es:'Sillón',en:'Armchair',ru:'Кресло'},v:['sillón','armchair','кресл']},
 {id:'tv',m:'tv',L:123,W:25,H:76,kg:17,up:1,n:{es:'Televisor',en:'TV',ru:'Телевизор'},v:['televisor','televisión','tv','телевизор']},
 {id:'dresser',m:'dresser',L:120,W:45,H:85,kg:50,n:{es:'Cómoda',en:'Dresser',ru:'Комод'},v:['cómoda','dresser','комод']},
 {id:'suitcase',m:'suitcase',L:49,W:31,H:76,kg:18,n:{es:'Maleta',en:'Suitcase',ru:'Чемодан'},v:['maleta','suitcase','чемодан']},
 {id:'microwave',m:'microwave',L:48,W:38,H:29,kg:13,up:1,n:{es:'Microondas',en:'Microwave',ru:'Микроволновка'},v:['microondas','microwave','микроволнов']},
 {id:'sofa',seatHeight:45,backDepth:25,armHeight:63,armWidth:13,i:'🛋️',m:'sofa',L:210,W:90,H:85,kg:60,n:{es:'Sofá',en:'Sofa',ru:'Диван'},v:['sof','couch','диван']},
 {id:'wardrobe',i:'🚪',m:'wardrobe',L:100,W:60,H:200,kg:70,n:{es:'Armario',en:'Wardrobe',ru:'Шкаф'},v:['armario','wardrobe','closet','шкаф']},
 {id:'bed',i:'🛏️',m:'bed',L:200,W:150,H:45,kg:45,n:{es:'Cama',en:'Bed',ru:'Кровать'},v:['cama','bed','кровать']},
 {id:'mattress',i:'🛌',m:'mattress',L:200,W:150,H:25,kg:25,n:{es:'Colchón',en:'Mattress',ru:'Матрас'},v:['colch','mattress','матрас']},
 {id:'fridge',i:'🧊',m:'fridge',L:60,W:65,H:175,kg:75,up:1,n:{es:'Nevera',en:'Fridge',ru:'Холодильник'},v:['nevera','frigor','fridge','refrigerator','холодильник']},
 {id:'washer',i:'🫧',m:'washer',L:60,W:60,H:85,kg:70,up:1,n:{es:'Lavadora',en:'Washing machine',ru:'Стиральная машина'},v:['lavadora','washer','washing','стирал']},
 {id:'table',i:'🍽️',m:'table',L:160,W:90,H:75,kg:35,n:{es:'Mesa',en:'Table',ru:'Стол'},v:['mesa','table','стол']},
 {id:'chair',i:'🪑',m:'chair',L:45,W:50,H:90,kg:6,n:{es:'Silla',en:'Chair',ru:'Стул'},v:['silla','chair','стул']},
 {id:'boxS',i:'📦',m:'box',L:40,W:30,H:30,kg:8,n:{es:'Caja S',en:'Box S',ru:'Коробка S'},v:['caja pequeña','small box','маленькую коробку','коробку s','caja s','box s']},
 {id:'boxM',i:'📦',m:'box',L:50,W:40,H:40,kg:15,n:{es:'Caja M',en:'Box M',ru:'Коробка M'},v:['caja','box','коробк']},
 {id:'boxL',i:'📦',m:'box',L:60,W:50,H:50,kg:20,n:{es:'Caja L',en:'Box L',ru:'Коробка L'},v:['caja grande','big box','large box','большую коробку','коробку l','caja l','box l']},
 {id:'bike',i:'🚲',m:'bike',L:175,W:60,H:105,kg:14,n:{es:'Bicicleta',en:'Bicycle',ru:'Велосипед'},v:['bici','bike','bicycle','велосипед','велик']},
 {id:'rug',m:'rug',L:200,W:20,H:20,kg:10,n:{es:'Alfombra enrollada',en:'Rolled rug',ru:'Ковёр в рулоне'},v:['ковер','ковёр','ковр','alfombra','rug','carpet']},
 {id:'pallet',i:'🪵',m:'pallet',L:120,W:80,H:15,kg:25,n:{es:'Palé europeo',en:'Euro pallet',ru:'Европаллета'},v:['pal','pallet','паллет','поддон']}];
for(const d of ITEMS)Object.assign(d,rules11.properties({...d,def:d.id}));
ITEMS.push(...BUILD19);
// язык: ?lang= (язык сайта q-time.es) → выбранный раньше → язык телефона; по умолчанию ES
let lang=initialLanguage();
const t=(k,o={})=>(T[lang][k]??T.es[k]??k).replace(/\{(\w)\}/g,(_,x)=>o[x]??'');

// ===== Motor (cm). u: desde la cabina hacia las puertas · v: desde la pared izquierda · w: altura =====
let items=[],selId=null,uid=1,curTrip=1;const MAXT=6,EPS=.01;
const PERMS=[[0,1,2],[2,1,0],[0,2,1],[1,2,0],[1,0,2],[2,0,1]];// [qué medida va a lo largo, en alto, a lo ancho] de [L,H,W]
const ov=(a0,a1,b0,b1)=>a0<b1-EPS&&b0<a1-EPS;
function dims(it,o=it.o){const b=[it.L,it.H,it.W];return {du:b[PERMS[o][0]],dw:b[PERMS[o][1]],dv:b[PERMS[o][2]]}}
const boxes=ex=>STATIC.concat(items.filter(i=>i.in&&i!==ex&&i.trip===ex.trip).flatMap(i=>rules11.parts(i,dims).map(p=>({...p,solid:rules11.topLimit(i)>0}))));
function rest(it,u,v,d,bs=boxes(it)){
 let w=0;
 for(const b of bs)if(ov(u,u+d.du,b.u,b.u+b.du)&&ov(v,v+d.dv,b.v,b.v+b.dv))w=Math.max(w,b.w+b.dw);
 return w
}
function margin(high,end){
 let gap=0;
 for(const [z,inset] of V.taper||[])if(high>z+EPS)gap=inset;
 if(V.rearPost&&end>HOLD.L-V.rearPost.depth+EPS)gap=Math.max(gap,V.rearPost.inset);
 return gap
}
// A tall upright load must first pass the header and then rotate back
// upright under the roof. Keep the same 1 cm handling gap as tilt.js.
function needsTilt(d){return d.dw>Math.max(DOOR_REAR.h,DOOR_SIDE.h)}
function tiltBlocked(d){return needsTilt(d)&&d.dw<=HOLD.H&&Math.hypot(d.du,d.dw)+1>HOLD.H}
function tall(it){
 const d=dims(it);
 return !it.in&&((it.up&&needsTilt(d))||(d.du<=HOLD.L&&d.dv<=HOLD.W&&tiltBlocked(d)))
}
function tiltNotice(it,short=false){
 return t(short?'tiltShort':it.up?'uprightTooTall':'tiltWarn',{n:it.name,d:DOOR_REAR.h,s:DOOR_SIDE.h,h:dims(it).dw})
}
function unavailable(it,short=false){
 if(tall(it))return tiltNotice(it,short);
 if(it.kg>PAYLOAD)return t('overKg',{k:it.kg,p:PAYLOAD});
 return t(short?'stNo':'noFit',{n:it.name})
}
function loadHint(it){return it.in?entry(it):null}
function warningCue(it){
 return it?.def==='fridge'&&tall(it)&&DOOR_REAR.h===182?'tooTall':'check'
}
function free(u,v,w,d,it,bs=boxes(it)){
 if(![u,v,w].every(Number.isFinite)||u<-EPS||v<-EPS||w<-EPS||u+d.du>HOLD.L+EPS||v+d.dv>HOLD.W+EPS||w+d.dw>HOLD.H+EPS)return false;
 if(needsTilt(d)){
  if(it.up||tiltBlocked(d)||w>EPS||u+d.du>HOLD.L-(V.rearPost?.depth||0)+EPS)return false;
  const channel=Math.min(DOOR_REAR.w,HOLD.arches||HOLD.W,HOLD.W-2*margin(Math.hypot(d.du,d.dw)+1,HOLD.L));
  if(d.dv+2>channel)return false
 }
 const gap=margin(w+d.dw,u+d.du);
 if(v<gap-EPS||v+d.dv>HOLD.W-gap+EPS)return false;
 for(const b of bs)if(ov(u,u+d.du,b.u,b.u+b.du)&&ov(v,v+d.dv,b.v,b.v+b.dv)&&ov(w,w+d.dw,b.w,b.w+b.dw))return false;
 return true
}
function supported(it,u,v,w,d,bs=boxes(it)){
 if(w<EPS)return true;
 const o=d.o??rules11.orientations(it).find(k=>{const r=dims(it,k);return d.du===r.du&&d.dv===r.dv&&d.dw===r.dw});
 if(o==null)return false;
 const placed=[...new Set(bs.map(b=>b.it).filter(Boolean))].map(i=>({...i,in:true,trip:1}));
 if(!placed.length)return rules11.patchSupport(it,u,v,w,d,bs);
 const candidate={...it,o,u,v,w,in:true,trip:1};
 return rules11.supportCheck(candidate,placed,dims)&&rules11.permission(candidate,rules11.supportItems(candidate,placed,dims)).every(q=>it.consents?.includes(q.key))
}
const allowedO=it=>rules11.orientations(it).filter(o=>rules11.permission({...it,o}).every(q=>it.consents?.includes(q.key)));
function findSpot(it,os,pref){
 const bs=boxes(it);let best=null;
 for(const o of os){
  const d=dims(it,o);if(d.du>HOLD.L||d.dv>HOLD.W||d.dw>HOLD.H)continue;
  if(needsTilt(d)&&(tiltBlocked(d)||!tripEmpty(it.trip,it)))continue;
  if(!needsTilt(d)&&!passes(it,o,'rear')&&!passes(it,o,'side'))continue;
  const us=new Set([0,HOLD.L-d.du]),vs=new Set([0,HOLD.W-d.dv]);
  for(const b of bs){us.add(b.u+b.du);us.add(b.u-d.du);vs.add(b.v+b.dv);vs.add(b.v-d.dv);us.add(b.u);vs.add(b.v)}
  if(V.rearPost){
   us.add(HOLD.L-V.rearPost.depth-d.du);vs.add(V.rearPost.inset);vs.add(HOLD.W-V.rearPost.inset-d.dv)
  }
  for(const [z,inset] of V.taper||[])if(z<d.dw||bs.some(b=>b.solid&&b.w+b.dw+d.dw>z)){
   vs.add(inset);vs.add(HOLD.W-inset-d.dv)
  }
  for(const u of us)for(const v of vs){
   if(u<-EPS||v<-EPS||u+d.du>HOLD.L+EPS||v+d.dv>HOLD.W+EPS)continue;
   const w=rest(it,u,v,d,bs);
   if(!free(u,v,w,d,it,bs)||!supported(it,u,v,w,d,bs))continue;
   const sc=pref?pref(u,v,w,d,o):w*1000+(o>1?2500:0)+u*3+v+(o===it.o?0:1);
   if(!best||sc<best.sc)best={sc,u,v,w,o}
  }
 }
 return best
}
const tripKg=(tr,ex)=>items.filter(i=>i.in&&i!==ex&&i.trip===tr).reduce((s,i)=>s+(+i.kg||0),0);
const tripEmpty=(tr,ex)=>!items.some(i=>i.in&&i!==ex&&i.trip===tr);
// el mejor sitio libre: primero en el viaje 1, si no cabe — en el siguiente
function autoPlace(it,maxT=MAXT,minT=1){
 delete it.loadRank;delete it.port;
 if(it.kg>PAYLOAD||it.up&&needsTilt(dims(it))&&!it.tiltDeg){it.in=false;it.trip=1;it.strap=false;return false}
 const os=allowedO(it);const order=os.includes(it.o)?[it.o,...os.filter(o=>o!==it.o)]:os;
 for(let tr=minT;tr<=maxT;tr++){const empty=tripEmpty(tr,it);if(!empty&&tripKg(tr,it)+(+it.kg||0)>PAYLOAD)continue;
  const keep=it.trip;it.trip=tr;const b=findSpot(it,order);if(b){Object.assign(it,{u:b.u,v:b.v,w:b.w,o:b.o,in:true});return true}it.trip=keep;if(empty)break}
 it.in=false;it.trip=1;
 if(tall(it)){it.u=it.v=it.w=0;it.strap=false}
 return false}
function settle(){
 const affected=[];
 for(const it of items.filter(i=>i.in).sort((a,b)=>a.w-b.w)){
   const d=dims(it),bs=boxes(it);
   if(!rules11.parts(it,dims).every(p=>free(p.u,p.v,p.w,p,it,bs))||!supported(it,it.u,it.v,it.w,d,bs)){
     it.in=false;affected.push(it)
   }
 }
 for(const it of affected)autoPlace(it)
}
// tras quitar algo: lo de viajes posteriores intenta pasar a uno anterior
function compact(){for(const it of [...items].sort((a,b)=>(a.in?a.trip:99)-(b.in?b.trip:99))){if(it.in&&it.trip===1)continue;
  const keep={...it};const lim=it.in?it.trip-1:MAXT;if(!autoPlace(it,lim))Object.assign(it,keep)}settle()}
const nTrips=()=>Math.max(1,...items.filter(i=>i.in).map(i=>i.trip));
// puertas: medidas reales de vehicles.js
function passes(it,o,door){const d=dims(it,o);return door==='rear'?(d.dv<=DOOR_REAR.w&&d.dw<=DOOR_REAR.h):(d.du<=DOOR_SIDE.w&&d.dw<=DOOR_SIDE.h&&d.dv<=HOLD.W)}
function entry(it){if(tiltBlocked(dims(it))||it.up&&needsTilt(dims(it))&&!it.tiltDeg)return null;
 if(it.def==='fridge'&&it.tiltDeg>0&&it.tiltDeg<=45)return {door:'rear',o:it.o,how:'tilted'};
 for(const door of ['rear','side'])if(passes(it,it.o,door))return {door,o:it.o,how:'straight'};
 const cur=dims(it);for(const door of ['rear','side'])for(const o of allowedO(it))if(passes(it,o,door))return {door,o,how:dims(it,o).dw===cur.dw&&PERMS[o][1]===PERMS[it.o][1]?'turned':'tilted'};return null}
function entryText(it,door){if(tall(it))return tiltNotice(it);const e=entry(it);if(!e)return t('eNever',{n:it.name});return t({straight:'eStraight',turned:'eTurned',tilted:'eTilted'}[e.how],{n:it.name,d:t((door||e.door)==='rear'?'dRear':'dSide')})}
function stats(tr=curTrip){const vin=items.filter(i=>i.in&&i.trip===tr);const volH=HOLD.L*HOLD.W*HOLD.H-STATIC.reduce((s,b)=>s+b.du*b.dv*b.dw,0);
 const vol=vin.reduce((s,i)=>s+rules11.sofaVolume(i),0)/volH*100;const kg=vin.reduce((s,i)=>s+(+i.kg||0),0);
 let F=EMPTY_F,R=EMPTY_R;for(const i of vin){const d=dims(i);const x=X0-(i.u+d.du/2)/100;const r=(+i.kg||0)*(XF-x)/WB;R+=r;F+=(+i.kg||0)-r}
 return {vol,kg,F,R,n:vin.length}}
function tripBad(tr){const s=stats(tr);return s.kg>PAYLOAD||(V.mass&&V.mass.kerb+s.kg>V.mass.gvw)||s.F>MAX_F||s.R>MAX_R}
function packsIn(id){const keepV=V.id,keep=items;const copy=items.map(i=>({...i,in:false,o:0,trip:1}));useVehicle(id);items=[];let ok=true;
 for(const it of copy.sort((a,b)=>b.L*b.W*b.H-a.L*a.W*a.H)){items.push(it);if(!autoPlace(it,1)||!entry(it)){ok=false;break}}
 items=keep;useVehicle(keepV);return ok}

function makeItem(def,id,ov_={}){
 if(stock19.has(def.id))return {...cargo19(def,id,lang),...ov_};
 return {id,def:def.id,m:def.m,up:def.up,...rules11.properties({...def,def:def.id}),...(def.id==='sofa'?{seatHeight:def.seatHeight??45,backDepth:def.backDepth??25,armHeight:def.armHeight??ITEMS.find(s=>s.id===def.id)?.armHeight,armWidth:def.armWidth??ITEMS.find(s=>s.id===def.id)?.armWidth}:{}),name:def.n?def.n[lang]:def.name,names:def.n||null,
  L:def.L,W:def.W,H:def.H,kg:def.kg,o:0,u:0,v:0,w:0,in:false,trip:1,...ov_}
}
function addItem(def){return commitItems([def])}
const ordered=['sofa','armchair','dresser','fridge','washer','wardrobe','boxM','suitcase','bike','bed','mattress','chair','tv','table','microwave','boxS','boxL','pallet','rug'].map(id=>ITEMS.find(d=>d.id===id)).concat(BUILD19);
// ===== El plan dentro del enlace (después de #, no llega a ningún servidor) =====
const b64e=str=>btoa(unescape(encodeURIComponent(str))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
const b64d=str=>decodeURIComponent(escape(atob(str.replace(/-/g,'+').replace(/_/g,'/'))));
// v29: a short link to the same list, van and answers; the customer sends it themselves
async function sharePlan(){
 if(!items.length&&!leftover.length)return;
 const url=planLink(),title='QTime · '+V.name;
 try{if(navigator.share){await navigator.share({title,url});return}}catch(e){if(e?.name==='AbortError')return}
 try{await navigator.clipboard.writeText(url);toast(word11('Ссылка на план скопирована','Enlace del plan copiado','Plan link copied'))}
 catch{window.prompt(word11('Ссылка на план','Enlace del plan','Plan link'),url)}
}
function planLink(){
 // Recompute from the original manifest, never trust old coordinates or
 // independently editable panel masses after a reload.
 // v28: everything the customer listed, also what is waiting outside the van
 return location.origin+location.pathname+'?lang='+lang+'&van='+V.id+'#plan='+b64e(JSON.stringify(planState()))}
function planState(){return {v:V.id,pet:cabinId,geometry:18,...group18(originals18(physical()).map(i=>save19(i,input18))),approved:[...approved],denied:[...denied]}}
// v29: the list stays on this device (things, van, pet, answers; nothing personal)
const SAVE18='qt_plan18';let savedLast='';
function keepList(){
 if(planning||playing)return;
 const st=list().length||leftover.length||cabinId?b64e(JSON.stringify(planState())):'';
 if(st===savedLast)return;savedLast=st;
 try{st?localStorage.setItem(SAVE18,st):localStorage.removeItem(SAVE18)}catch{}
}
function savedBanner(){
 const bar=document.createElement('div');bar.id='saved18';bar.setAttribute('role','status');
 const span=document.createElement('span');span.textContent=word11('Ваш список сохранён','Tu lista está guardada','Your list is saved');
 const b=document.createElement('button');b.type='button';b.textContent=word11('Начать заново','Empezar de nuevo','Start over');
 b.onclick=()=>{bar.remove();if(!planning)clearAll()};
 bar.append(span,b);$('app').append(bar);setTimeout(()=>bar.remove(),30000)
}
function startList(){
 // a shared plan link has priority over the list saved on this device
 if(!/plan=/.test(location.hash)){
  let st='';try{st=localStorage.getItem(SAVE18)||''}catch{}
  if(/^[\w-]{8,60000}$/.test(st)){
   let v='';try{v=JSON.parse(b64d(st)).v}catch{}
   const q=new URLSearchParams(location.search);
   if(Object.hasOwn(VEHICLES,v)&&v!==V.id){
    // the saved list was for the other van: open that van's page with it
    q.set('van',v);try{sessionStorage.setItem('qt_saved18','1')}catch{}
    location.replace(location.pathname+'?'+q+'#plan='+st);return
   }
   history.replaceState(null,'',location.pathname+location.search+'#plan='+st);
   restorePlan().then(ok=>{if(ok)savedBanner()});return
  }
 }
 let again=false;try{again=sessionStorage.getItem('qt_saved18')==='1';sessionStorage.removeItem('qt_saved18')}catch{}
 restorePlan().then(ok=>{if(ok&&again)savedBanner()})
}
// Another van: reload with the same load (the plan is recalculated for that van)
function switchVan(id){
 if(!Object.hasOwn(VEHICLES,id)||id===V.id||playing||planning||driving)return;
 const q=new URLSearchParams(location.search);q.set('van',id);
 let hash='';
 // v28: the whole list goes along (also what did not fit), with sizes, weights, answers and the pet
 const all=originals18(physical());
 if(all.length||cabinId){const st={v:id,pet:cabinId,geometry:18,...group18(all.map(i=>save19(i,input18))),approved:[...approved],denied:[...denied]};hash='#plan='+b64e(JSON.stringify(st))}
 location.assign(location.pathname+'?'+q+hash)
}
let hintKey='',hintVan=null;
function vanHint(){
 const b=$('vanHint');if(!b)return;
 const phase=$('app').dataset.phase,loaded=items.filter(i=>i.in);
 let to=null;
 if(V.id==='master'&&phase==='done'&&loaded.length&&loaded.every(i=>i.trip===1)){
  const key=JSON.stringify(loaded.map(i=>[i.def,i.L,i.W,i.H,i.kg]));
  if(key!==hintKey){hintKey=key;let r=null;try{r=fitsTrafic(loaded.map(i=>({...i,consents:[...approved]})))}catch{}hintVan=r?.fits?'trafic':null;
   // v29: the quick check is cautious (axles, simple layout): when it doubts but the weight is
   // within the Trafic limit, the real Trafic planner decides, quietly in the background
   const kgAll=loaded.reduce((n,i)=>n+(+i.kg||0),0);
   if(!hintVan&&r&&(r.reason==='axle'||r.reason==='layout')&&kgAll<=VEHICLES.trafic.payload&&!planning){
    const myKey=key,added=originals18(physical()).map(i=>makeItem(asDef(i),i.id));
    compute({fixed:[],added,V:withCab(VEHICLES.trafic,cabinId),options:{...askOptions(),askLimit:0}}).then(res=>{
     if(hintKey!==myKey||!res?.ordered?.length)return;
     if(res.ordered.every(i=>i.in!==false&&(i.trip||1)===1)&&!res.questions?.length){hintVan='trafic';vanHint()}
    }).catch(()=>{})
   }
  }
  to=hintVan
 }else if(V.id!=='master'&&(phase==='warning'||leftover.length))to='master';
 b.hidden=!to;if(!to)return;
 const name='Renault '+short(VEHICLES[to]);
 b.dataset.van=to;
 b.querySelector('span').textContent=to==='trafic'?
  word11('Всё влезет и в Trafic — '+RATES.trafic+' €/сутки вместо '+RATES.master+' €','Todo cabe también en la Trafic: '+RATES.trafic+' €/día en vez de '+RATES.master+' €','Everything also fits the Trafic: €'+RATES.trafic+'/day instead of €'+RATES.master):
  word11('Больше места: '+name+' · '+RATES.master+' €/сутки','Más espacio: '+name+' · '+RATES.master+' €/día','More room: '+name+' · €'+RATES.master+'/day');
 // v29: the cheaper van is an offer with its own button
 b.classList.toggle('cheaper',to==='trafic');
 b.querySelector('b').textContent=to==='trafic'?word11('Выбрать Trafic','Elegir Trafic','Choose Trafic'):''
}
async function restorePlan(){
 const m=location.hash.match(/plan=([\w-]+)/);if(!m)return false;
 let st;try{st=JSON.parse(b64d(m[1]))}catch{return false}
 if(!st||!Array.isArray(st.i))return false;
 st=ungroup18(st);
 if(Object.hasOwn(VEHICLES,st.v)){
   cabinId=(st.v==='master'||VEHICLES[st.v].seat)&&pet(st.pet)?st.pet:'';
   useVehicle(st.v);view.qPet?.(cabinId)
  }
 if(!st.i.length){view.sync?.();return true}
 let added;try{added=read18(st,ITEMS,restore19(st,makeItem,uid),uid)}catch{return false}
 if(!added)return false;
 if(st.geometry===18){
  for(const k of ['approved','denied'])if(Array.isArray(st[k]))for(const key of st[k]){
   if(typeof key==='string'&&key.length<85&&(key.startsWith('disassemble18-')||asked18(approved)+asked18(denied)<3))(k==='approved'?approved:denied).add(key)
  }
 }
 return transaction(async unchanged=>{
  const plan=await reviewed({fixed:[],added},unchanged);
  if(!plan||!unchanged())return false;
  // v28: as when adding things, the best partial load is kept and the rest waits outside
  let all=plan.ordered.slice().sort((a,b)=>a.id-b.id);
  const partial=partialOf(all),outside=partial?outsideOf(all):[];
  if(partial)all=all.filter(i=>i.in);
  const failed=all.some(i=>!i.in||i.trip>1);
  await performanceScene.finish(!failed);
  if(failed)return refusePlan(all.concat(outside));
  items=all;leftover=outside;uid+=added.length;
  if(outside.length)queueMicrotask(deeper);
  view.stageDraft?.([]);view.sync();view.review?.();return true
 })
}
function slideItem(it,du,dv,dist){
 // Only loose floor items can slide. Never pull a support out from under a stack.
 if(it.strap||it.w>EPS)return 0;
 const d=dims(it),bs=boxes(it);
 if(bs.some(b=>b.w>=d.dw-EPS&&ov(it.u,it.u+d.du,b.u,b.u+b.du)&&ov(it.v,it.v+d.dv,b.v,b.v+b.dv)))return 0;
 let n=0;
 while(n<dist){
  const u=it.u+du,v=it.v+dv;
  if(!free(u,v,0,d,it,bs))break;
  it.u=u;it.v=v;n++
 }
 return n
}
function drivePhases(){
 const list=items.filter(i=>i.in&&i.trip===curTrip);
 const st=()=>list.map(({id,u,v,w})=>({id,u,v,w}));
 const states=[st()],changed=new Set();
 // One shared progress value per linear phase. Interpolation between two
 // valid, order-preserving positions on a single axis cannot cross a neighbour.
 for(const [du,dv,dist] of [[1,0,12],[0,1,10],[-1,0,22]]){
  const mv=list.filter(i=>!i.strap).sort((a,b)=>du>0?b.u-a.u:du<0?a.u-b.u:b.v-a.v);
  for(const it of mv)if(slideItem(it,du,dv,dist))changed.add(it.id);
  states.push(st())
 }
 return {states,moved:list.filter(i=>changed.has(i.id)),loose:new Set(list.filter(i=>!i.strap).map(i=>i.id))}
}
let driveAfter=null,showed=false,departed=false,driving=false,webglReady=false,webglFailed=false,mode='model',rate=1;
let sound=true,planning=false,performanceScene=null,previewList=[],shortPlan=false,leftover=[];
// Articles that did not fit stay beside the van, named, until edited.
const outsideOf=list=>list.filter(i=>!i.in&&i.reason==='space19');
const partialOf=list=>outsideOf(list).length>0&&list.some(i=>i.in)&&list.every(i=>(i.in&&(i.trip||1)===1)||i.reason==='space19');
let playing=false,current=null,progressIds=null,angle='model',expected=null;
let refusal=null,focusBefore=null,toastT=0,lastFrame='',announcing=false;
const view={doorsOpen:true,sync(){},snapshot:async()=>null};
const display=createDisplay(),load=$('load');
const motionAllowed=()=>!matchMedia('(prefers-reduced-motion: reduce)').matches;
const narration=createNarrator({$,language:()=>lang,translate:t,notify:txt=>{
 if(!$('guide')?.open)return toast(txt);
 const e=$('gAudioError');e.textContent=txt;e.hidden=false
},disable:()=>{sound=false;syncSound()}});
addEventListener('crewline',e=>{if(e.detail?.cue&&!narration.playing())say(e.detail.line,e.detail.cue)});
function say(text,cue=null){if(sound&&!guide?.recording())narration.speak(text,false,cue)}
function syncSound(){
 $('bSound').disabled=!narration.supported();
 $('bSound').setAttribute('aria-pressed',String(sound));
 $('sndTxt').textContent=sound?word11('Звук: вкл','Sonido: sí','Sound: on'):word11('Звук: выкл','Sonido: no','Sound: off');
}
function toast(text){
 $('toast').textContent=text;$('toast').style.display='flex';
 clearTimeout(toastT);toastT=setTimeout(()=>$('toast').style.display='none',3700)
}
const physical=()=>refusal?.all||items.concat(leftover);
const list=()=>originals18(physical());
const stepList=()=>items.filter(i=>i.in&&i.trip===curTrip).sort(loadOrder);
// v29: a pallet is not carried by the robots, it just appears in the van
const loadPairs=batch=>batch.map(it=>({it,ent:loadHint(it)})).filter(p=>p.ent&&!p.it.requiresLift);
const blocked=()=>!!refusal||leftover.length>0||nTrips()>1||items.some(i=>!i.in)||tripBad(curTrip);
const underDialog=()=>$('guide')?.open||!!document.querySelector('.sheet.open');
function pause(){if(playing)view.pauseLoad?.(true)}
function resume(){if(!planning&&!underDialog())view.pauseLoad?.(false)}
function openSheet(id){
 narration.stop();pause();
 if(!document.querySelector('.sheet.open'))focusBefore=document.activeElement;
 for(const e of document.querySelectorAll('.sheet.open'))e.classList.remove('open');
 $('toast').style.display='none';$('app').inert=true;
 const s=$(id);s.classList.add('open');s.firstElementChild.scrollTop=0;
 s.querySelector('button:enabled,input,select')?.focus({preventScroll:true})
}
function closeSheets(){
 const sel=$('shItem').classList.contains('open');
 $('app').inert=false;
 for(const s of document.querySelectorAll('.sheet.open'))s.classList.remove('open');
 if(sel){selId=null;view.sync();paint()}
 focusBefore?.focus?.({preventScroll:true});focusBefore=null;resume()
}
for(const s of document.querySelectorAll('.sheet'))s.addEventListener('click',e=>{if(e.target===s||e.target.closest('[data-close]'))closeSheets()});
document.addEventListener('keydown',e=>{
 const s=document.querySelector('.sheet.open');
 if(e.key==='Escape'){if(s)closeSheets();else if(driving)view.endDrive?.()}
 if(s&&e.key==='Tab'){
  const links=[...s.querySelectorAll('button:enabled,select,a[href]')].filter(x=>x.offsetWidth);
  const first=links[0],last=links.at(-1);
  if(e.shiftKey&&document.activeElement===first||!e.shiftKey&&document.activeElement===last){
   e.preventDefault();(e.shiftKey?last:first)?.focus()
  }
 }
});
function openItem(id){
 if(driving||planning||playing&&progressIds&&!progressIds.has(id))return;
 const item=items.find(x=>x.id===id&&x.in&&x.trip===curTrip);
 if(!item)return;
 selId=id;view.sync();paint();
 details(item,{list:items,V,dims,lang,t,tie:tieInfo(id)});
 openSheet('shItem')
}
$('editMine').onclick=()=>{const id=grouped18(items,selId);closeSheets();guide.mine(id)};
$('bMore').onclick=()=>openSheet('shMore');
$('loadTab').onclick=()=>list().length?guide.mine():guide.choose();
// All loaded: the crew gets in and the van leaves for the horizon.
function depart(){
 if(playing||planning||driving||departed||underDialog()||blocked()||!view?.depart)return;
 closeSheets();
 say(word11('Всё загрузили! Перед поездкой обязательно закрепите груз.','¡Todo cargado! Antes de salir, sujeta bien la carga.','All loaded! Before you drive, make sure the load is secured.'),'secure');
 if(view.depart(()=>{departed=true;paint();say(redraw(),display.cue())}))driving=false
}
function comeBack(){if(!departed&&!view?.isGone?.())return;departed=false;view.comeBack?.();update();say(word11('Машина вернулась. Можно поменять список.','La furgoneta ha vuelto. Puedes cambiar la lista.','The van is back. You can change the list.'),'back')}
$('gPick').onclick=()=>departed||view?.isGone?.()?comeBack():blocked()?guide.mine():guide.choose();
$('bSound').onclick=()=>{
 sound=!sound;syncSound();
 if(!sound){narration.stop();stopSong()}else if(!list().length)narration.greet();else say(redraw(),display.cue())
};
$('bClear').onclick=()=>openSheet('shConfirm');
$('cfYes').onclick=clearAll;
$('share17').onclick=sharePlan;
$('vehicleTitle').onclick=$('gaugeVol').onclick=$('gaugeKg').onclick=e=>{
 $('shInfo').classList.toggle('axle17',e.currentTarget.id==='gaugeKg');
 openSheet('shInfo')
};
$('pickLang').onchange=()=>{
 lang=$('pickLang').value;
 try{localStorage.setItem('qt_lang',lang)}catch{}
 const url=new URL(location.href);url.searchParams.set('lang',lang);history.replaceState(null,'',url);
 closeSheets();applyLang()
};
function applyLang(initial=false){
 if(!initial)narration.stop();
 narration.options();document.documentElement.lang=lang;document.title=t('headline')+' · QTime';
 // the QTime logo leads to the rental site in the same language
 $('siteHome').href=SITE18+'?lang='+lang;
 for(const e of document.querySelectorAll('[data-t]'))e.textContent=t(e.dataset.t);
 for(const e of document.querySelectorAll('[data-label]')){e.title=t(e.dataset.label);e.setAttribute('aria-label',e.title)}
 for(const e of document.querySelectorAll('header button[data-close]'))e.setAttribute('aria-label',t('close'));
 for(const it of new Set([...items,...list()]))if(it.names)it.name=it.names[lang];
 const menu=(id,label)=>$(id).querySelector('span').textContent=label;
 menu('watch',word11('Показать погрузку снова','Repetir la carga','Replay loading'));
 menu('bShot',word11('Фото / Поделиться','Foto / Compartir','Photo / Share'));
 menu('bAR',word11(short(V)+' у вас на улице',short(V)+' en tu calle',short(V)+' on your street'));
 $('bAR').hidden=!V.arUsdz;
 $('vehicleTitle').querySelector('h2').textContent='Renault '+short(V);
 $('vanPick').replaceChildren(...Object.values(VEHICLES).map(v=>{const b=document.createElement('button');b.className='b'+(v.id===V.id?' teal':'');b.setAttribute('aria-pressed',String(v.id===V.id));
  b.textContent='Renault '+short(v)+' · '+RATES[v.id]+(lang==='en'?' €/day':lang==='es'?' €/día':' €/сутки');b.onclick=()=>{if(v.id===V.id)closeSheets();else switchVan(v.id)};return b}));
 menu('bClear',word11('Очистить всё','Vaciar todo','Clear all'));
 menu('goFilm',word11('Поехали','¡Vamos!','Let’s go'));
 $('pickLang').value=lang;
 menu('lang17',word11('Язык: Русский','Idioma: Español','Language: English'));
 $('arTitle').textContent=AR?t('arHint'):word11('Для просмотра в AR откройте планировщик в Safari на iPhone или в Chrome на Android.','Para usar RA, abre el planificador en Safari en un iPhone o en Chrome en Android.','For AR, open the planner in Safari on iPhone or Chrome on Android.');
 $('skipRest').textContent=guide.w('jump');
 $('chooseTrip').setAttribute('aria-label',t('trips'));$('floor').setAttribute('aria-label',t('myLoad'));
 $('vSizes').textContent=[HOLD.L,HOLD.W,HOLD.H].map(x=>Math.round(x*10)).join(' × ')+' '+t('millimeters');
 $('archSpan').textContent=t('archSpan')+' '+Math.round(HOLD.arches*10)+' '+t('millimeters');
 $('maxMass').textContent=PAYLOAD+' '+t('kgu');
 $('srcnote').textContent=V.note[lang];
 $('estimate17').textContent=word11('План примерный. Перед поездкой закрепите груз.','El plan es orientativo. Sujeta la carga antes del viaje.','The plan is a guide. Secure the load before driving.');
 syncSound();update()
}
let floorTies=null;
function tieInfo(id){
 return webglReady?view.tieInfo?.(id):floorTies?.info(id)
}
function paint(){
 const plan=!webglReady&&mode!=='model';
 if(!items.length&&webglFailed&&mode==='model')$('tools').hidden=true;
 $('floor').hidden=!plan;$('c').hidden=plan;$('poster').hidden=plan||webglReady||V.id!=='master';
 for(const b of document.querySelectorAll('[data-mode]'))b.setAttribute('aria-pressed',String(b.dataset.mode===(webglReady?angle:mode)));
 {const k=webglReady?angle:mode,deg={model:-45,top:180,rear:0}[k]??0;
  $('needle').style.transform='rotate('+deg+'deg)';
  $('compassLabel').textContent=k==='model'?'3D':t(k==='top'?'above':'behind');$('compass').setAttribute('aria-label',$('compassLabel').textContent)}
 if(plan)drawFloor($('floor'),{V,items,trip:curTrip,dims,selId,pick:openItem,mode,zoom:1,lang,runs:floorTies?.runs});
 $('dock').inert=$('top').inert=driving||planning;
 $('view').classList.toggle('ride17',driving);
 $('demo').hidden=!driving
}
// the compass turns the view: 3D → from above → from behind → 3D
$('compass').onclick=()=>{
 const order=webglFailed?['top','rear']:['model','top','rear'],k=webglReady?angle:mode;
 const next=order[(order.indexOf(k)+1)%order.length];
 if(webglReady)view.angle(next);else if(webglFailed){mode=next;paint()}
};
for(const b of document.querySelectorAll('[data-mode]'))b.onclick=()=>{
 if(webglReady)view.angle(b.dataset.mode);
 else if(webglFailed){mode=b.dataset.mode;paint()}
};
function redraw(){
 const sh=$('share17');if(sh){sh.hidden=!list().length||planning||playing||driving;sh.setAttribute('aria-label',word11('Поделиться планом','Compartir el plan','Share the plan'));sh.title=sh.getAttribute('aria-label')}
 const z=current|| (playing?{totalJobs:stepList().length,waiting:Math.max(0,stepList().length-1),id:stepList()[0]?.id}:null);
 queueMicrotask(vanHint);queueMicrotask(countTrips);
 return display.draw({lang,t,list:shown18(physical(),lang,z),pieces:physical(),V,trip:curTrip,dims,stats,ids:progressIds,problem:blocked(),N:refusal?.N||nTrips(),z,
  ready:!playing&&!planning,planning,failed:!webglReady,tie:tieInfo(),draft:previewList,outside:leftover,departed,
  counts:cargoCounts(),book:bookInfo(),trips:leftover.length&&tripsInfo?.key===tripKey()?tripsInfo:null})
}
function update(){
 const N=nTrips();
 $('tripPick').hidden=N<2||playing||planning;
 $('chooseTrip').replaceChildren();
 for(let n=1;n<=N;n++)$('chooseTrip').add(new Option(t('trip',{n})+' / '+N,n,false,n===curTrip));
 $('bClear').disabled=(!list().length&&!cabinId)||planning;
 $('watch').disabled=!webglReady||!stepList().length||planning||!!refusal;
 floorTies=false&&!planning&&!blocked()&&items.length?strapPlan(stepList(),V,dims):null;
 if(webglFailed&&items.length&&mode==='model')mode='top';
 if(!items.length)mode='model';
 document.querySelector('[data-mode="model"]').disabled=webglFailed;
 view.sync();
 view.ties?.(false,lang); // owner: no straps
 redraw();paint();keepList()
}
function setSpeed(n){
 rate=n;view.speedLoad?.(n);
 for(const [i,id] of ['speedOne','speedTwo'].entries())$(id).setAttribute('aria-pressed',String(rate===i+1))
}
$('speedOne').onclick=()=>setSpeed(1);$('speedTwo').onclick=()=>setSpeed(2);
function renderCarry(z){
 if(!z||z.refused||!playing)return;
 current=z;
 const key=[z.id,z.totalJobs,z.waiting,z.success,z.loadedIds?.join(',')].join('/');
 if(key===lastFrame)return;
 lastFrame=key;
 if(z.success)progressIds=null;else if(z.loadedIds)progressIds=new Set(z.loadedIds);
 const said=redraw(),c=display.cue();
 // the robots talk while loading: a new kind of step, not more often than every 3.5 s
 if(c&&c!==carryCue&&performance.now()-carryAt>3500&&!narration.playing()){carryCue=c;carryAt=performance.now();say(said,c)}
}
// v28: loaded / outside in pieces and kg, and the real number of trips for what waits outside
function cargoCounts(){
 const kg=l=>Math.round(l.reduce((s,i)=>s+(+i.kg||0),0));
 const inn=items.filter(i=>i.in);
 return {inN:originals18(inn).length,inKg:kg(inn),outN:originals18(leftover).length,outKg:kg(leftover)}
}
function bookInfo(){
 const all=physical();if(!all.length)return null;
 return {van:V.id,n:originals18(all).length,kg:Math.round(all.reduce((s,i)=>s+(+i.kg||0),0)),plan:planLink()}
}
// v28: progress of the search, and the best plan found so far on request
function planProgress(p){
 const bar=$('planBar');if(!bar)return;
 bar.hidden=p.stage==='done';if(bar.hidden)return;
 const txt=(p.stage==='quick'?word11('Быстрый поиск','Búsqueda rápida','Quick search'):word11('Ищем лучше','Buscando mejor','Searching deeper'))+' · '+p.pct+' %';
 if($('planText').textContent!==txt)$('planText').textContent=txt;
 $('planMeter').firstElementChild.style.width=p.pct+'%';
 const b=$('planNow'),label=word11('Показать лучший','Ver el mejor','Show best');
 if(b.hidden!==!p.canHurry)b.hidden=!p.canHurry;if(b.textContent!==label)b.textContent=label
}
let tripsInfo=null,tripsJob=null;
const tripKey=()=>JSON.stringify([V.id,leftover.map(i=>i.id).sort((a,b)=>a-b)]);
function countTrips(){
 if(!leftover.length||refusal||planning)return;
 const key=tripKey();
 if(tripsInfo?.key===key||tripsJob===key)return;
 tripsJob=key;
 const cannot=new Set(leftover.filter(i=>i.why19==='size'||i.why19==='length').map(i=>i.parentId??i.id));
 const all=originals18(leftover),never=all.filter(i=>cannot.has(i.id));
 let rest=all.filter(i=>!cannot.has(i.id)),extra=0;
 (async()=>{
  // each further trip: as much as fits into the empty van, until nothing is left
  for(let k=0;k<8&&rest.length;k++){
   const added=rest.map(i=>makeItem(asDef(i),i.id));
   let r=await compute({fixed:[],added,V,options:{...askOptions(),askLimit:0,deadlineMs:4000}});
   let inn=new Set((r?.ordered||[]).filter(i=>i.in!==false&&(i.trip||1)===1).map(i=>i.parentId??i.id));
   // v29: a wardrobe fits lying on its side or back: that needs a yes, asked when that trip
   // is planned. Without it, it is not "never fits".
   if(!inn.size){
    r=await compute({fixed:[],added,V,options:{...askOptions(),askLimit:3,deadlineMs:4000}});
    inn=new Set((r?.ordered||[]).filter(i=>i.in!==false&&(i.trip||1)===1).map(i=>i.parentId??i.id))
   }
   if(!inn.size){never.push(...rest);break}
   extra++;rest=rest.filter(i=>!inn.has(i.id))
  }
  if(tripsJob!==key)return;
  tripsJob=null;tripsInfo={key,extra,never:never.map(i=>i.name)};update()
 })().catch(()=>{if(tripsJob===key)tripsJob=null})
}
let carryCue='',carryAt=0;
// owner: while the crew loads, keep looking for a way to take everything.
// If one is found, they take things out and load again in the better order.
let deep=null;
function deeper(){
 if(deep||!leftover.length||refusal||!items.length)return;
 const key=JSON.stringify([V.id,items.map(i=>[i.id,i.u,i.v,i.w,i.o]),leftover.map(i=>i.id)]);
 const fixed=items.slice(),added=originals18(leftover).map(i=>makeItem(asDef(i),i.id));
 const job={key,plan:null};deep=job;
 compute({fixed,added,V,options:{...askOptions(),askLimit:0,deadlineMs:30000}}).then(r=>{
  if(deep!==job)return;
  if(r&&Array.isArray(r.ordered)&&r.ordered.length&&r.ordered.every(i=>i.in!==false&&(i.trip||1)===1)&&!r.questions?.length)job.plan=r;
  else deep=null;
  useDeeper()
 }).catch(()=>{if(deep===job)deep=null})
}
function useDeeper(){
 const job=deep;
 if(!job?.plan||playing||planning||driving||underDialog())return;
 const key=JSON.stringify([V.id,items.map(i=>[i.id,i.u,i.v,i.w,i.o]),leftover.map(i=>i.id)]);
 deep=null;
 if(key!==job.key)return deeper();
 say(word11('Нашли, как уложить всё! Перекладываем.','¡Encontramos cómo meterlo todo! Lo recolocamos.','Found a way to fit it all! Re-packing.'));
 commitItems([],true,job.plan)
}
function finishShow(){
 stopSong();carryCue='';
 current=null;playing=false;lastFrame='';progressIds=null;expected=null;
 view.pauseLoad?.(false);update();
 if(announcing&&!planning&&!underDialog()&&list().length)say(redraw(),display.cue());
 // All loaded and it all fits: close the doors and drive off, so the client
 // sees the van is ready. Only after a watched loading show, once.
 clearTimeout(driveAfter);
 if(showed&&webglReady&&items.length&&!blocked())
  showed=false,driveAfter=setTimeout(depart,5500);
 announcing=false
 if(leftover.length){deeper();setTimeout(useDeeper,0)}
}
function startShow(ids){
 clearTimeout(driveAfter);showed=true;if(departed)comeBack();
 if(sound)startSong();
 view.ties?.(false);lastFrame='';current=null;playing=true;announcing=true;
 progressIds=new Set(ids);
 $('tripPick').hidden=true;setSpeed(rate)
}
function instant(){
 announcing=false;
 if(playing&&webglReady)view.finishCarry?.();
 if(playing)finishShow();
}
$('planNow').onclick=()=>hurry11();
$('skipRest').onclick=()=>{instant();if(list().length)say(redraw(),display.cue())};
$('watch').onclick=()=>{
 if(!webglReady||planning||driving||!stepList().length||refusal)return;
 closeSheets();narration.stop();expected=null;
 const batch=stepList();startShow([]);redraw();
 if(!view.addBatch(loadPairs(batch)))motionError()
};
$('chooseTrip').onchange=()=>{
 curTrip=+$('chooseTrip').value;selId=null;update();view.review?.()
};
function motionError(){
 // the show broke off: some things may still stand outside, so the van never drives off
 announcing=false;showed=false;finishShow();
 toast(word11('Не удалось показать весь путь. Проверьте расположение на виде сверху.','No se pudo mostrar el recorrido completo. Revisa la vista superior.','Could not show the entire route. Check the top view.'))
}
$('goFilm').onclick=()=>{
 if(playing||planning||!webglReady||!items.length||blocked())return;
 closeSheets();driving=true;paint();
 // This is a film of the secured load. Keep the calculated poses immutable.
 const poses=stepList().map(({id,u,v,w})=>({id,u,v,w}));
 $('demoText').textContent=t('start');
 view.drive([poses,poses,poses,poses],new Set(),()=>{driving=false;paint();view.review()})
};
$('endDemo').onclick=()=>view.endDrive?.();
$('book17').onclick=()=>{
 if(!refusal&&items.length)history.replaceState(null,'',planLink())
};
function clearAll(){
 deferredEdit=null;closeSheets();instant();resetPermissions();
 // the van comes back first: a reset while it is away leaves nothing behind
 if(departed||view?.isGone?.()){departed=false;clearTimeout(driveAfter);view.comeBack?.()}
 cabinId='';useVehicle(V.id);view.qPet?.('');
 items=[];uid=1;selId=null;curTrip=1;refusal=null;expected=null;previewList=[];leftover=[];
 view.stageDraft?.([]);view.ties?.(false);
 if(location.hash.startsWith('#plan='))history.replaceState(null,'',location.pathname+location.search);
 try{localStorage.removeItem(SAVE18)}catch{};savedLast='';
 update();view.review?.()
}
let shotBlob=null;
$('bShot').onclick=async()=>{closeSheets();const blob=await takePhoto();if(!blob){toast(t('retry'));return}if(shotBlob)URL.revokeObjectURL($('shotSave').href);shotBlob=blob;const url=URL.createObjectURL(blob);$('shotImg').src=url;$('shotSave').href=url;
 $('shotShare').style.display=(navigator.canShare&&navigator.canShare({files:[new File([blob],'qtime-master.jpg',{type:'image/jpeg'})]}))?'':'none';openSheet('shShot')};
$('shotShare').onclick=async()=>{try{await navigator.share({files:[new File([shotBlob],'qtime-master.jpg',{type:'image/jpeg'})],title:'QTime · Renault Master'})}catch(e){}};
// ===== AR: la Master vacía a tamaño real (iPhone: AR Quick Look · Android: Scene Viewer) =====
const AR=(()=>{const a=document.createElement('a');if(a.relList&&a.relList.supports&&a.relList.supports('ar'))return 'ios';if(/Android/i.test(navigator.userAgent)&&/Mobile|Android/i.test(navigator.userAgent))return 'android';return null})();
$('arGo').hidden=!AR;
$('bAR').onclick=()=>openSheet('shAR');
$('vanHint').onclick=e=>switchVan(e.currentTarget.dataset.van);
$('arGo').onclick=()=>{closeSheets();const base=new URL('m/',location.href).href;
 if(AR==='ios'){const a=document.createElement('a');a.rel='ar';a.href=base+(V.arUsdz||'van_ar.usdz')+'#allowsContentScaling=0';const img=document.createElement('img');a.appendChild(img);document.body.appendChild(a);a.click();setTimeout(()=>a.remove(),1000)}
 else if(AR==='android'){const f=encodeURIComponent(base+(V.arGlb||'van_ar.glb'));location.href=`intent://arvr.google.com/scene-viewer/1.2?file=${f}&mode=ar_preferred&resizable=false&title=${encodeURIComponent(V.name)}#Intent;scheme=https;package=com.google.android.googlequicksearchbox;action=android.intent.action.VIEW;S.browser_fallback_url=${encodeURIComponent(location.href)};end;`}};

async function takePhoto(){
 if(mode==='model'&&webglReady)return view.snapshot();
 const src=mode==='model'?$('vanPhoto'):$('floor');
 const cv=document.createElement('canvas');cv.width=src.naturalWidth||src.width;cv.height=src.naturalHeight||src.height;
 const g=cv.getContext('2d');g.fillStyle='#f1f4f7';g.fillRect(0,0,cv.width,cv.height);g.drawImage(src,0,0,cv.width,cv.height);
 return new Promise(r=>cv.toBlob(r,'image/jpeg',.94))
}
const denied=new Set(),approved=new Set();
function resetPermissions(){denied.clear();approved.clear()}
function word11(ru,es,en){return ({ru,es,en})[lang]||es}
// all furniture disassembly answers count as one question
const DISASSEMBLY18=['disassemble18-bed','disassemble18-wardrobe','disassemble18-table'];
function asked18(set){const k=[...set];return k.filter(x=>!x.startsWith('disassemble18-')).length+(k.some(x=>x.startsWith('disassemble18-'))?1:0)}
function askOptions(){
 return {language:lang,denied:[...denied],approved:[...approved],budget:shortPlan?1950:11700,maxTrials:2000,askLimit:Math.max(0,3-asked18(denied)-asked18(approved))}
}
function reviewConfig(){return {lang,t,say,quiet:narration.stop}}
function uniqueCargo(before,after){
 const next=new Map(after.map(i=>[i.id,i]));
 return [...new Map(before.concat(after).map(i=>[i.id,next.get(i.id)||i])).values()]
}
async function reviewed(data,unchanged){
 for(;;){
  const options=askOptions();
  const result=await compute({...data,options,V},{progress:planProgress});
  if(!unchanged())return;
  if(result.unsafe)throw Error('No safe removal path');
  const all=uniqueCargo(data.fixed,result.ordered).sort((a,b)=>a.id-b.id);
  let retry=false;
  for(const q of result.questions){
   if(approved.has(q.key))continue;
   // v29: one question for taking furniture apart; a "yes" covers whatever piece needs it later
   const apart=q.key.startsWith('disassemble18-');
   if(apart&&[...approved].some(k=>k.startsWith('disassemble18-'))){approved.add(q.key);retry=true;continue}
   if(apart&&[...denied].some(k=>k.startsWith('disassemble18-')))denied.add(q.key);
   if(denied.has(q.key)||!askOptions().askLimit)throw Error('Unconfirmed position');
   const keys=apart?[...new Set(result.questions.map(x=>x.key).filter(k=>k.startsWith('disassemble18-')))]:[q.key];
   const shownQ=apart?{...q,key:'disassembleAll'}:q;
   performanceScene?.ask(true);
   const ok=await askPosition(shownQ,question18(shownQ,all),reviewConfig());
   performanceScene?.ask(false);
   if(ok===null||!unchanged())return;
   // v29 (owner, a joke): no forklift, so the robots carry every brick by hand
   if(!ok&&q.key==='lift18'){const joke=word11('Вам это дорого обойдётся!','¡Esto te va a salir caro!','This is going to cost you!');toast(joke);say(joke,'plan')}
   if(!ok){for(const k of apart?DISASSEMBLY18:keys)denied.add(k);retry=true;break}
   for(const k of keys)approved.add(k)
  }
  if(!retry)return result
 }
}
function preview(defs){
 if(planning)return;
 previewList=defs.map((d,k)=>makeItem(d,-1-k));
 if(!playing)view.stageDraft?.(previewList)
}
async function transaction(task,defs=[]){
 if(planning||driving)return false;
 planning=true;
 shortPlan=items.length>0;previewList=defs.map((d,k)=>makeItem(d,-1-k));
 if(playing)view.pauseLoad?.(true);
 const show=webglReady&&!playing;
 if(show){view.ties(false);view.stageDraft?.(previewList)}
 load.hidden=true;
 const original=JSON.stringify([V.id,items,uid,curTrip]);
 const unchanged=()=>!driving&&original===JSON.stringify([V.id,items,uid,curTrip]);
 performanceScene=skit(show?view:{},lang,previewList,shortPlan,motionAllowed());
 let accepted=false;
 try{
  paint();redraw();
  accepted=await task(unchanged);
  return accepted
 }catch(error){
  console.error('Load planning',error);
  toast(word11('Не удалось проверить путь. Список сохранён.','No se pudo comprobar el recorrido. La lista no ha cambiado.','Unable to verify a safe route. Your list is unchanged.'));
  return false
 }finally{
  performanceScene?.end(false);performanceScene=null;previewList=[];
  if(!accepted&&show)view.stageDraft?.([]);
  planning=false;resume();update();
  if(!accepted&&!playing)view.review?.();
  if(accepted&&!playing&&list().length)say(redraw(),display.cue())
 }
}
// Rejected contents stay in the editor only. Nothing outside the selected
// trip becomes part of the vehicle or of an axle reading.
function refusePlan(all){
 refusal={all,N:Math.max(1,...all.map(i=>i.trip||1))};
 view.stageDraft?.([]);
 if(!playing){view.review?.();view.refuse?.()}
 return true
}
function playBatch(batch,moved=[],append=false){
 const pairs=loadPairs(batch.filter(i=>i.in&&i.trip===curTrip));
 if(!pairs.length)return false;
 const future=new Set(pairs.map(p=>p.it.id));
 startShow(progressIds||stepList().filter(i=>!future.has(i.id)).map(i=>i.id));
 update();
 if(!webglReady){expected=stepList();return true}
 if(!view.addBatch(pairs,moved,append)){motionError();return false}
 return true
}
function commitItems(defs,retry=true,pre=null){
 if(!defs.length&&!pre||originals18(items).length+defs.length>200){toast(t('maxItems'));return}
 return transaction(async unchanged=>{
  const fixed=items.slice();
  const again=retry?originals18(leftover).map(i=>makeItem(asDef(i),i.id)):[];
  const added=defs.map((d,k)=>makeItem(d,uid+k)).concat(again);
  const pending=view.waitingTail?.()||[];
  const plan=pre||await reviewed({fixed,added,pendingIds:pending.map(i=>i.id)},unchanged);
  if(!plan||!unchanged())return false;
  const batch=plan.ordered.filter(i=>i.in);
  let changed=uniqueCargo(items,plan.ordered).sort((a,b)=>a.id-b.id);
  const partial=partialOf(changed),outside=partial?outsideOf(changed):[];
  if(partial)changed=changed.filter(i=>i.in);
  const failed=changed.some(i=>!i.in||i.trip>1);
  await performanceScene.finish(!failed);
  if(!unchanged())return false;
  if(failed)return refusePlan(changed.concat(outside));
  const moved=plan.moved||[];
  // owner: no question, the crew just takes things out and loads again
  if(moved.length)say(word11('Переложим груз, чтобы всё влезло.','Recolocamos la carga para que quepa todo.','Re-packing so everything fits.'));
  if(false&&moved.length&&!pre&&!await new Promise(resolve=>reviewExtra({...reviewConfig(),item:added[0],plan,
   done:()=>queueMicrotask(()=>resolve(false)),accept:()=>resolve(true)})))return false;
  if(!unchanged())return false;
  const previous=items.length;
  if(plan.pending?.length)view.replaceTail(pending,moved);
  items=changed;leftover=outside;uid+=defs.length;selId=null;refusal=null;
  if(outside.length)queueMicrotask(deeper);
  if(!batch.length){view.stageDraft?.([]);view.sync();view.review?.();return true}
  curTrip=previous&&batch.some(i=>i.trip===curTrip)?curTrip:batch[0].trip;
  if(!webglFailed&&motionAllowed())playBatch(batch,moved,!!previous&&(!moved.length||!!plan.pending?.length));
  else {view.stageDraft?.([]);view.sync();view.review?.()}
  return true
 },defs)
}
const asDef=i=>({id:i.def,pack19:i.pack19,unit19:i.unit19,m:i.m,n:i.names,name:i.name,up:i.up,L:i.L,W:i.W,H:i.H,kg:i.kg,fragile:i.fragile,
 seatHeight:i.seatHeight,backDepth:i.backDepth,armWidth:i.armWidth,armHeight:i.armHeight});
function same(i,d){
 return i.def===d.id&&i.m===d.m&&i.L===d.L&&i.W===d.W&&i.H===d.H&&i.kg===d.kg&&
  !!i.fragile===!!d.fragile&&(i.def!=='own'||i.name===d.name)
}
function editList(rows){
 deferredEdit=null;
 // Preserve identities when the user edits counts, including individual
 // copies and separately sized articles sharing one catalogue model.
 const kept=new Set(),added=[];
 for(const {originals=[],d,n} of rows){
  for(let i=0;i<n;i++){
   const a=originals[i];
   const group=a&&items.filter(i=>(i.parentId??i.id)===a.id);
   if(group?.length&&same(originals18(group)[0],d))group.forEach(i=>kept.add(i));
   else added.push(d)
  }
 }
 const removed=items.filter(i=>!kept.has(i));
 if(!removed.length){
  if(added.length)return commitItems(added,false);
  refusal=null;leftover=[];update();view.review?.();return
 }
 if(playing){
  // Complete the current transfer before changing its support or its mesh.
  deferredEdit=rows;toast(word11('Изменю груз после погрузки','Ajustaré la carga al terminar','I’ll update the load when this run finishes'));return
 }
 return transaction(async unchanged=>{
  const previous=stepList();
  let out,back,next;
  if(removed.length===1&&!added.length){
   const plan=await reviewed({fixed:items,remove:true,id:removed[0].id},unchanged);
   if(!plan||!unchanged())return false;
   out=plan.out;back=plan.ordered;
   next=uniqueCargo(items.filter(i=>i!==removed[0]),back)
  }else{
   // Keep the unchanged prefix. Return the rest in reverse validated order,
   // then reuse the same worker and permissions as on an ordinary addition.
   let cut=previous.findIndex(i=>!kept.has(i));
   // Keep each set of parts atomic at the boundary of the unchanged prefix.
   while(cut>0){
    const reload=new Set(previous.slice(cut).map(i=>i.parentId??i.id));
    const earlier=previous.slice(0,cut).findIndex(i=>reload.has(i.parentId??i.id));
    if(earlier<0)break;
    cut=earlier
   }
   const fixed=previous.slice(0,cut);
   out=previous.slice(cut).reverse();
   const reenter=originals18(previous.slice(cut).filter(i=>kept.has(i))).map(i=>makeItem(asDef(i),i.id));
   const fresh=added.map((d,k)=>makeItem(d,uid+k));
   const plan=await reviewed({fixed,added:reenter.concat(fresh)},unchanged);
   if(!plan||!unchanged())return false;
   back=plan.ordered;out.push(...plan.moved||[]);next=uniqueCargo(fixed,back)
  }
  const partial=partialOf(next),outside=partial?outsideOf(next):[];
  if(partial)next=next.filter(i=>i.in);
  const failed=next.some(i=>!i.in||i.trip>1);
  await performanceScene.finish(!failed);
  if(!unchanged())return false;
  if(failed)return refusePlan(next.concat(outside));
  const animate=webglReady&&motionAllowed();
  const play=animate&&view.prepareExit?.(out,loadPairs(back));
  if(animate&&!play)throw Error('Unverified return route');
  items=next.sort((a,b)=>a.id-b.id);leftover=outside;uid+=added.length;refusal=null;curTrip=1;selId=null;
  if(outside.length)queueMicrotask(deeper);
  if(!items.length)resetPermissions();
  if(play){startShow(previous.map(i=>i.id));update();play()}
  else{view.stageDraft?.([]);view.sync();view.review?.()}
  return true
 },added)
}
let deferredEdit=null;
function onReview(){
 if(playing)finishShow();
 else if(!planning)update();
 if(deferredEdit){
  const changes=deferredEdit;
  queueMicrotask(()=>{if(deferredEdit===changes)editList(changes)})
 }
}
locales(T);setupIcons();
guide=installGuide({
 petId:()=>cabinId,canPet:()=>(V.id==='master'||!!V.seat)&&!planning&&!playing&&!driving,
 setPet(id){
  if(!(V.id==='master'||V.seat)||planning||playing||driving||id&&!pet(id)||id===cabinId)return;
  const all=originals18(physical());
  if(all.length){
   // The pet changes payload and axle loads: the list is planned again with it, like a van switch
   const st={v:V.id,pet:id,geometry:18,...group18(all.map(i=>save19(i,input18))),approved:[...approved],denied:[...denied]};
   history.replaceState(null,'',location.pathname+location.search+'#plan='+b64e(JSON.stringify(st)));
   location.reload();return
  }
  cabinId=id;useVehicle(V.id);view.qPet?.(id);update()
 },
 estimate:defs=>estimate19(items.concat(defs.map((d,k)=>makeItem(d,-1-k))),V),
 heightWarning(d){
  const it=makeItem(d,0);
  return it.up&&needsTilt(dims(it))&&tiltBlocked(dims(it))?{message:unavailable(it),cue:warningCue(it)}:null
 },
 catalog:ordered,t,say,quiet:narration.stop,lang:()=>lang,items:list,payload:()=>V.payload,
 bulkCheck(d){
  return choice({...reviewConfig(),item:makeItem(d,0),
   title:word11('Есть рохля или погрузчик?','¿Tienes transpaleta o carretilla?','Do you have a pallet truck or a forklift?'),
   text:word11('Биг-бэг требует техники. Даже с ней вес превышает предел Master.',
    'El big bag requiere maquinaria. Incluso con ella se supera la carga útil de la Master.',
    'A bulk bag requires lifting equipment. It still exceeds the Master’s payload.'),
   detail:d.kg+' '+t('kgu')+' > '+V.payload+' '+t('kgu')})
 },
 close:closeSheets,pause,resume,batch:commitItems,edit:editList,preview
});
queueMicrotask(startList);
applyLang(true);if(sound&&narration.supported())narration.launch();
new ResizeObserver(paint).observe($('scene'));
function fail(){
 webglReady=false;webglFailed=true;expected=null;load.hidden=true;
 if(playing)finishShow();
 if(items.length)mode='top';update()
}
let gl=null;
try{gl=$('c').getContext('webgl2',{antialias:true,alpha:true,powerPreference:'high-performance'})}catch{}
if(!gl)fail();else{
 const onReady=()=>{
  webglReady=true;webglFailed=false;load.hidden=true;mode='model';paint();
  if(previewList.length)view.stageDraft?.(previewList);
  if(expected?.length){const batch=expected;expected=null;playBatch(batch)}
  else {update();if(items.length&&!playing)view.review?.()}
 };
 const timer=setTimeout(()=>{if(!webglReady&&!webglFailed&&!planning)load.hidden=false},1500);
 $('c').addEventListener('webglcontextlost',e=>{e.preventDefault();if(driving)view.endDrive?.();fail()});
 import('./scene.js?v=46').then(m=>m.start(view,{V:()=>V,dims,items:()=>items,outside:()=>leftover,trip:()=>curTrip,t,sel:()=>selId,pick:openItem,
  canCelebrate:()=>!blocked()&&items.length>0,onCarry:renderCarry,onGesture:renderCarry,onReview,
  onNoRoute:()=>setTimeout(motionError,0),okDoor:it=>!!entry(it)&&it.in,onReady:()=>{clearTimeout(timer);onReady()},fail,
  onAngle:k=>{angle=k;paint()},phase:key=>{$('demoText').textContent=t(key)},onItemError:()=>{fail();toast(t('itemMissing'))}
 })).catch(e=>{console.error(e);fail()})
}
