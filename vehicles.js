// Настройки машин. Чтобы добавить машину (например, Trafic), допишите сюда ещё один объект:
// планировщик берёт размеры отсека, проёмов, грузоподъёмность и 3D только отсюда.
// Единицы: отсек и проёмы в см, вес в кг, сцена в метрах.
export const VEHICLES={
 master:{
  id:'master',name:'Renault Master L3H2',
  // Внутренние размеры: q-time.es «Ver medidas interiores» (cargo.js) ← брошюра Renault NewMASTERJuly2020.pdf
  hold:{L:373.3,W:176.5,H:189.4,arches:138.0},
  // Колёсные арки: между ними 138 см (Renault). Длина/высота арки — замер по 3D-модели (примерно)
  arch:{u0:236,u1:338,h:34},
  // Visual clearance in the tapered upper section and at the rear pillars.
  // Approximate, in cm from the floor and the side walls of the model.
  taper:[[125,7],[151,13],[175,18]],
  rearPost:{depth:18,inset:9.25},
  // Ниша над кабиной (только Master): по 3D-модели 66 см вглубь, взято с запасом 20 см.
  // Проём от 161,4 см до потолка (28 см), ширина 130 см по центру. Уточнить замером рулеткой.
  niche:{depth:45,h:28,w:130},
  // Проёмы — брошюра Renault (FWD panel van): задняя дверь 1580 (на 169 мм от пола) × 1820, сдвижная 1270 × 1780
  doorRear:{w:158,h:182},
  doorSide:{w:127,h:178,u0:0,u1:127,side:'right'},
  // Техпаспорт и COC нашей машины: полная масса 3500; пустая 2295 (реально; по документу 2147);
  // грузоподъёмность для расчёта 1200 (3500 − 2295, с запасом); оси: макс. 1850 / 2100, пустая 1379 / 768 (COC)
  mass:{gvw:3500,kerb:2295},
  payload:1200,
  axle:{emptyF:1379,emptyR:768,maxF:1850,maxR:2100},
  size:{L:6198,W:2070,H:2475,wb:4332}, // габариты, мм (COC)
  // 3D: модель, длина машины, где в сцене перегородка, пол и оси (м)
  model:'m/van_qtime.glb?v=26',modelGzip:'m/van_qtime_gz.glb?v=26',length:6.198,
  arUsdz:'van_ar.usdz',arGlb:'van_ar.glb', // AR: пустая машина 1:1 (iPhone / Android)
  scene:{x0:.803,y0:.559,xf:2.235,xr:-2.08},
  // Двери в координатах модели (длина = 1): петли и углы открытия
  doors:{
   hinge:[
    {parts:['dver_zad_lev'],p:[-.497,.2,-.134],ang:-Math.PI,t:[0,.55]},
    {parts:['dver_zad_prav'],p:[-.497,.2,.134],ang:Math.PI,t:[.05,.6]},
    // Двери кабины: петля у переднего края, 68° (гараж QTime, car.js)
    {parts:['dver_kabiny_lev'],p:[.319,.2,-.192],ang:-68*Math.PI/180,t:[.1,.5]},
    {parts:['dver_kabiny_prav'],p:[.319,.2,.192],ang:68*Math.PI/180,t:[.15,.55]}],
   slide:{parts:['dver_sdvizhnaya_prav'],p:[.02,.2,.15],out:[.02,.185],to:[-.215,.185],t:[.25,.4,.38,.85]}
  },
  roofY:2.05, // всё, что выше (м), — крыша: для режима «Стекло»
  note:{
   es:'Medidas reales por dentro: largo 373,3 · ancho 176,5 (138 entre las ruedas) · alto 189,4 cm (folleto de Renault, como en q-time.es). Puertas: traseras 158×182, lateral 127×178 cm. Carga máxima 1200 kg (3500 kg en total; la furgoneta vacía pesa 2295 kg); máximo delante 1850 kg, detrás 2100 kg (documentación de la furgoneta). Se deja espacio para los pilares y la curvatura del techo. La simulación es orientativa.',
   en:'Real inside size: length 373.3 · width 176.5 (138 between the wheels) · height 189.4 cm (Renault brochure, as on q-time.es). Doors: back 158×182, side 127×178 cm. Max load 1200 kg (3500 kg in total; the empty van weighs 2295 kg); max front 1850 kg, back 2100 kg (van papers). The plan allows for rear pillars and roof taper. This simulation is an estimate.',
   ru:'Реальные размеры внутри: длина 373,3 · ширина 176,5 (138 между колёсами) · высота 189,4 см (брошюра Renault, как на q-time.es). Двери: задние 158×182, сдвижная 127×178 см. Грузоподъёмность 1200 кг (всего 3500 кг; пустая машина 2295 кг); макс. спереди 1850 кг, сзади 2100 кг (документы машины). В расчёте учтены отступы у задних стоек и сужение под крышей. Размеры обшивки приблизительные.'},
  booking:'https://q-time.es/#inquiry',
  rings:[20,120,215,345] // кольца крепления у бортов, см от перегородки (по фото аналога, примерно)
 }
 // trafic:{ id:'trafic', name:'Renault Trafic', hold:{...}, ... }  ← добавить позже
};
export const DEFAULT_VEHICLE='master';
