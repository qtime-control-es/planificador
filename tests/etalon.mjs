// Эталон: реальные наборы и оценка опытного грузчика (Renault Master L3H2).
// [название, состав, exp, уверенность, почему]
// exp: 'all' — должно влезть всё; число — сколько уложил бы грузчик в первый рейс.
// уверенность: 1 — уверенно, 2 — впритык (проверить в 3D), 3 — решение владельца.
import fs from 'fs';
import {order19,cargo19,stock19} from '../catalogunits19.js';
import {properties} from '../rules11.js';
const all=JSON.parse(JSON.parse(fs.readFileSync(new URL('./data/cap_all.json',import.meta.url)))[0]);
import {VEHICLES} from '../vehicles.js';
// Машина из записанного входа + текущие настройки из vehicles.js (ниша и т.п.).
export const V={...all.V,niche:VEHICLES[all.V.id]?.niche};
// Свойства (повороты, нагрузка сверху) пересчитываются по текущим правилам.
const home=Object.fromEntries(all.added.map(t=>[t.def,{...t,...properties({...t,allowed:undefined,topKg:undefined,form:undefined,wallOnly:undefined,interlock:undefined,askOrientations:undefined,fragile:undefined})}]));
export const SETS=[
 // ——— быт ———
 ['Студент: комната',{mattress:1,boxM:6,suitcase:2,bike:1,chair:1,microwave:1,tv:1},'all',1,'24 % объёма, всё на пол'],
 ['Студент: только коробки и чемоданы',{boxS:15,suitcase:3,chair:1,tv:1,microwave:1},'all',1,'11 % объёма'],
 ['Спальня (готовый список)',{bed:1,mattress:1,dresser:1,boxS:3},'all',1,'кровать и матрас на ребро к стенке'],
 ['Квартира (готовый список)',{sofa:1,dresser:1,chair:2,suitcase:2,boxM:4},'all',1,'диван у стенки, коробки сверху'],
 ['Кухня (готовый список)',{table:1,washer:1,chair:2,microwave:1,boxM:2},'all',1,'16 % объёма'],
 ['Офис (готовый список)',{table:1,armchair:1,chair:2,boxM:4},'all',1,'20 % объёма'],
 ['Однушка полностью',{sofa:1,bed:1,mattress:1,wardrobe:1,fridge:1,washer:1,table:1,chair:4,tv:1,microwave:1,boxM:10},'all',2,'шкаф на бок + диван на спинку у переборки, матрас и кровать сверху; холодильник и стиралка между арками; стол на торец'],
 ['Однушка без шкафа, много коробок',{sofa:1,bed:1,mattress:1,fridge:1,washer:1,table:1,chair:2,tv:1,boxM:20},'all',1,'64 %, коробки стенкой до потолка'],
 ['Двушка полностью',{sofa:1,armchair:2,bed:2,mattress:2,wardrobe:2,dresser:1,fridge:1,washer:1,table:1,chair:4,tv:1,microwave:1,boxM:20},20,2,'118 % — два рейса; в первый крупное + коробки в щели'],
 ['Гостиная',{sofa:1,armchair:2,table:1,chair:4,tv:1,rug:1,boxM:6},'all',1,'45 % объёма'],
 ['Четыре длинных по 2 м + коробки',{sofa:1,bed:1,mattress:1,wardrobe:1,washer:1,boxM:6},10,3,'31 % объёма, но диван, шкаф, кровать и матрас по 2 м: вдоль борта рядом 215 см > 170, сзади остаётся 154 см — диван не встаёт'],
 ['Спальни на двоих',{bed:2,mattress:2,dresser:2,boxM:6},'all',1,'кровати и матрасы на ребро вдоль бортов'],
 ['Кухня и техника',{fridge:1,washer:1,table:1,chair:4,microwave:1,boxM:8},'all',1,'техника стоя у переборки'],
 ['Тяжёлая техника ×2',{fridge:2,washer:2,microwave:2,boxM:6},'all',1,'406 кг, стоя над осями'],
 ['Офис на 4 места',{table:4,chair:8,armchair:1,boxM:10,boxL:4},'all',2,'столы на ребро вдоль бортов, стулья и коробки между'],
 ['Дача: летняя мебель',{table:1,chair:6,armchair:2,bike:2,rug:1,boxL:6},'all',1,'54 %, велосипеды поперёк у переборки'],
 ['Три дивана',{sofa:3,boxM:6},'all',1,'два на спинке рядом (170 см), третий сверху'],
 ['Четыре шкафа (2 м, целиком)',{wardrobe:4},3,2,'стоя не входят (200 > 189); два на боку рядом + третий сверху плашмя; 4-й — разобрать или 2-й рейс'],
 ['Четыре велосипеда и чемоданы',{bike:4,suitcase:4,boxM:4},'all',1,'три поперёк у переборки, четвёртый вдоль'],
 ['Хрупкое: 3 телевизора',{tv:3,microwave:2,boxM:10,boxS:6},'all',1,'15 %, телевизоры на ребро к бортам'],
 ['Длинное: ковры, кровать, диван',{rug:3,bed:1,mattress:1,sofa:1,bike:1},'all',1,'всё длинное вдоль бортов'],
 ['40 коробок M',{boxM:40},'all',1,'600 кг, 26 % объёма'],
 ['90 коробок M (перегруз)',{boxM:90},80,1,'1350 кг > 1200 — два рейса (80 + 10)'],
 ['Вся мебель без коробок',{sofa:1,armchair:2,dresser:1,wardrobe:1,table:1,bed:1,mattress:1,chair:4},'all',2,'68 %, кресла — самое трудное место'],
 ['Всё из каталога по одной',{armchair:1,tv:1,dresser:1,suitcase:1,microwave:1,sofa:1,wardrobe:1,bed:1,mattress:1,fridge:1,washer:1,table:1,chair:1,boxS:1,boxM:1,boxL:1,bike:1,rug:1},17,2,'81 % — впритык, одна мелочь может остаться'],
 ['Всё из каталога по две',{armchair:2,tv:2,dresser:2,suitcase:2,microwave:2,sofa:2,wardrobe:2,bed:2,mattress:2,fridge:2,washer:2,table:2,chair:2,boxS:2,boxM:2,boxL:2,bike:2,rug:2},24,2,'162 % — два рейса'],
 // ——— стройка ———
 ['Ремонт ванной (готовый список)',{tilePack:8,mix25:2,water25:1,paint15:1},'all',1,'337 кг'],
 ['Перегородка из ГКЛ (готовый список)',{drywall:6,profile300:1,plaster17:1},'all',1,'листы плашмя на пол'],
 ['Стяжка пола (готовый список)',{cement25:2,sand25:6,water25:1},'all',1,'227 кг'],
 ['40 мешков цемента',{cement25:40},'all',1,'1000 кг, мешки над задней осью'],
 ['50 мешков цемента (перегруз)',{cement25:50},48,1,'1250 кг — два рейса (48 + 2)'],
 ['Гипсокартон 30 листов + профиль',{drywall:30,profile300:3,plaster17:2},'all',1,'808 кг, пачка листов плашмя'],
 ['Плитка 45 коробок (перегруз)',{tilePack:45},40,1,'1350 кг — два рейса (40 + 5)'],
 ['Доски и брус 3 м',{plank300:30,timber300:10},'all',1,'300 см < 373, всё на пол'],
 ['Профиль 4 м, 20 шт.',{profile400:20},'all',1,'под потолком, концом в нишу над кабиной (373 + 45 см)'],
 ['Инструмент и мешки',{mixer140:1,barrow:1,ladder300:1,cement25:10,sand25:10},'all',1,'580 кг'],
 ['Смешанная стройка',{drywall:10,cement25:10,profile300:4,paint15:2,ladder300:1,barrow:1,pvc110:6},'all',1,'13 % объёма, 627 кг'],
 ['Поддон блоков + цемент',{masonryPallet:1,cement25:5},'all',2,'1125 кг, только погрузчиком'],
 ['Биг-бэг песка 1,5 т',{bulkSand:1},0,1,'1500 кг > 1200 — не везём'],
];
export function build(counts){
 const out=[];let id=1;const units=[];
 for(const [k,n] of Object.entries(counts)){
  if(home[k]){for(let j=0;j<n;j++){out.push({...home[k],id:id++});units.push(1)}}
  else{const d={...stock19.get(k)};for(const p of order19([{d,n}])){out.push(cargo19(p,id++,'ru'));units.push(p.pack19||1)}}
 }
 return {added:out,units}
}
