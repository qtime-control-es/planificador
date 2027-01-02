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
  // v28: 2295 − (1379 + 768) = 148 kg (водитель, топливо, оснастка) считается один раз и
  // делится по осям от ряда сидений (crewX, м). Точнее — взвесить машину по осям на весах.
  crewX:1.235,
  size:{L:6198,W:2070,H:2475,wb:4332}, // габариты, мм (COC)
  // 3D: модель, длина машины, где в сцене перегородка, пол и оси (м)
  model:'m/van_qtime.glb?v=27',modelGzip:'m/van_qtime_gz.glb?v=27',length:6.198,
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
 ,
 trafic:{
  id:'trafic',name:'Renault Trafic L2H1',
  // Внутри: замер по 3D-модели из гаража QTime (совпадает с брошюрой Renault: длина пола 293,7,
  // между арками 126,8). Высота по модели 131 см (в брошюре 138,7 — без потолочных рёбер). Уточнить рулеткой.
  hold:{L:290,W:161,H:131,arches:126.8},
  // Арки по модели: над полом 31 см, от перегородки 178–262 см
  arch:{u0:178,u1:262,h:31},
  taper:[[100,4],[115,8],[124,12]],
  rearPost:{depth:10,inset:12},
  // Перегородка кабины наклонена: выше 70 см от пола она на 19 см ближе к дверям, выше 100 см — на 28 см
  bulk:[[70,19],[100,28]],
  // Проёмы — брошюра Renault: задние 136,8 (139,1 у пола) × 129,5, сдвижная 90,7 × 128,4
  doorRear:{w:136.8,h:129.5},
  doorSide:{w:90.7,h:128.4,u0:10,u1:101,side:'right'},
  // Полная масса 3040 (брошюра). Пустая по брошюре 1760; для расчёта взято 1940 (с водителем и топливом, как у Master).
  // Грузоподъёмность 1100. Уточнить по техпаспорту нашей машины.
  mass:{gvw:3040,kerb:1940},
  payload:1100,
  axle:{emptyF:1133,emptyR:627,maxF:1585,maxR:1650},
  size:{L:5399,W:1956,H:1971,wb:3498},
  // 3D: модель в единицах гаража (1 = 6,225 м), сдвинута так, чтобы порог задних дверей
  // совпал с Master (роботы ходят по тем же точкам)
  model:'m/trafic_qtime.glb?v=27',modelGzip:'m/trafic_qtime_gz.glb?v=27',length:6.225,offset:-.499,
  // passenger seat for a pet (model frame, metres; measured on the seat cushions)
  seat:{x:.896,y:.934,z:.417},
  crewX:.397, // ряд сидений в координатах сцены: 1940 − (1133 + 627) = 180 кг на оси один раз
  scene:{x0:-.03,y0:.559,xf:1.268,xr:-2.231},
  doors:{
   hinge:[
    {parts:['dver_zad_lev'],p:[-.4205,.2,-.129],ang:-Math.PI,t:[0,.55]},
    {parts:['dver_zad_prav'],p:[-.4205,.2,.129],ang:Math.PI,t:[.05,.6]},
    // Двери кабины: петля у переднего края, 55° (гараж QTime, car.js)
    {parts:['dver_kabiny_lev'],p:[.2442,.2,-.1545],ang:-55*Math.PI/180,t:[.1,.5]},
    {parts:['dver_kabiny_prav'],p:[.2442,.2,.1545],ang:55*Math.PI/180,t:[.15,.55]}],
   slide:{parts:['dver_sdvizhnaya_prav'],p:[0,.2,.146],out:[0,.1725],to:[-.1888,.1725],t:[.25,.4,.38,.85]}
  },
  note:{
   es:'Medidas por dentro: largo 290 · ancho 161 (126,8 entre las ruedas) · alto 131 cm (modelo 3D del garaje QTime, comprobado con el folleto de Renault). Puertas: traseras 136,8×129,5, lateral 90,7×128,4 cm. Carga máxima 1100 kg (3040 kg en total). Arriba la mampara de la cabina se inclina: más de 70 cm del suelo hay 19 cm menos de largo. La simulación es orientativa.',
   en:'Inside size: length 290 · width 161 (126.8 between the wheels) · height 131 cm (QTime garage 3D model, checked against the Renault brochure). Doors: back 136.8×129.5, side 90.7×128.4 cm. Max load 1100 kg (3040 kg in total). The cab bulkhead leans back: above 70 cm from the floor there is 19 cm less length. This simulation is an estimate.',
   ru:'Размеры внутри: длина 290 · ширина 161 (126,8 между колёсами) · высота 131 см (3D-модель гаража QTime, сверено с брошюрой Renault). Двери: задние 136,8×129,5, сдвижная 90,7×128,4 см. Грузоподъёмность 1100 кг (всего 3040 кг). Перегородка кабины наклонена: выше 70 см от пола длина на 19 см меньше. Расчёт примерный.'},
  booking:'https://q-time.es/#inquiry',
  rings:[20,110,200,280]
 }
};
export const DEFAULT_VEHICLE='master';
