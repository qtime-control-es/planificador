// Catalogue units are individual pieces or the labelled retail packs.
// Measurements are in cm, weights in kg. Visible groups and solver kinds
// differ where equipment is required or a tool travels lengthwise.
const label=(ru,es,en)=>({ru,es,en});
export const GROUP19={
 sack:label('Мешки','Sacos','Bags'),
 sheet:label('Листы и плиты','Placas y tableros','Sheets and panels'),
 long:label('Длинномерные материалы','Materiales largos','Long materials'),
 block:label('Штучные материалы','Piezas y palés','Pieces and pallets'),
 liquid:label('Жидкости','Líquidos','Liquids'),
 tool:label('Инструмент','Herramientas','Tools')
};

function entry(id,group,dimensions,n,v,extra={}){
 const [L,W,H,kg]=dimensions;
 const kind=extra.kind||group;
 const allowed=extra.allowed||(['long','sheet'].includes(kind)?[0,2]:[0,1]);
 const up=allowed.every(o=>o===0||o===1);
 // An unrecognised ID otherwise receives the default top load of zero.
 // Final limits, layer counts and support checks belong to the solver.
 // Long pieces lie in bundles: planks, beams and pipes carry a few of their own.
 const topKg=kind==='long'?Math.max(5*kg,100):kind==='sack'?5*kg:kind==='sheet'?200:
  kind==='block'?Math.max(0,Math.floor(80/H)-1)*kg:0;
 return {id,m:id,group,kind,L,W,H,kg,n,v,allowed,up,topKg,...extra}
}

export const BUILD19=[
 entry('cement25','sack',[60,40,12,25],
  label('Цемент в мешке','Saco de cemento','Bag of cement'),
  ['цемент','цемент в мешках','мешков цемента','мешка цемента','cemento','cement','bags of cement','мешок цемента','цемента','цементный','cemento gris','sacos de cemento','cement bag','cement sacks']),
 entry('mix25','sack',[60,40,12,25],
  label('Смесь, штукатурка или клей для плитки','Mortero, revoco o cemento cola','Mortar, plaster or tile adhesive'),
  ['штукатурки','плиточный клей','сухая смесь','мешок смеси','смеси','pegamento para azulejos','adhesivo','enlucido','mezcla','saco de mortero','tile glue','render','dry mix']),
 entry('plaster17','sack',[55,38,10,17],
  label('Гипс в мешке','Saco de yeso','Bag of gypsum'),
  ['мешок гипса','гипса','алебастр','escayola','yeso en polvo','gypsum plaster','plaster bag']),
 entry('sand25','sack',[55,35,12,25],
  label('Песок или щебень','Saco de arena o grava','Bag of sand or gravel'),
  ['мешок песка','мешок щебня','гравий','песка','щебня','áridos','gravilla','saco de grava','crushed stone','gravel bag','sand bag']),
 // A 1 m³ nominal load is represented by a cubic envelope.
 entry('bulkSand','sack',[100,100,100,1500],
  label('Биг-бэг песка · 1 м³','Big bag de arena · 1 m³','Bulk bag of sand · 1 m³'),
  ['бигбэг','биг бэг','биг бег','биг-бег','куб песка','saca de arena','saca de 1 m3','big bag','bulk sand','1 м3','1 m3'],
  {kind:'pallet',requiresLift:true,floorOnly:true}),

 entry('drywall','sheet',[250,120,1.25,25],
  label('Гипсокартон · 12,5 мм','Pladur · 12,5 mm','Drywall · 12.5 mm'),
  ['гкл','гипсокартон','гипсокартона','листов гипсокартона','листа гипсокартона','drywall','drywall sheets','pladur','placas de pladur','лист гипсокартона','гипсокартон обычный','placa de yeso','cartón yeso','yeso laminado','plasterboard','gypsum board','sheetrock']),
 entry('drywallWet','sheet',[250,120,1.25,27],
  label('Влагостойкий гипсокартон · 12,5 мм','Pladur hidrófugo · 12,5 mm','Moisture-resistant drywall · 12.5 mm'),
  ['гклв','гипсокартон влагостойкий','зелёный гипсокартон','placa de yeso hidrófuga','pladur verde','antihumedad','water resistant','green board','moisture resistant','plasterboard']),
 entry('plywood','sheet',[244,122,1.8,30],
  label('Фанера · 18 мм','Contrachapado · 18 mm','Plywood · 18 mm'),
  ['лист фанеры','фанеры','tablero contrachapado','madera contrachapada','plywood sheet']),
 entry('osb','sheet',[250,125,1.5,27],
  label('Плита OSB · 15 мм','Tablero OSB · 15 mm','OSB board · 15 mm'),
  ['осб','осп','осб плита','лист осб','osb tablero','oriented strand board','osb sheet']),
 entry('insulation','sheet',[120,60,10,8],
  label('Утеплитель · пачка плит','Paquete de paneles aislantes','Insulation board pack'),
  ['теплоизоляция','утеплителя','плиты утеплителя','aislamiento','placas aislantes','insulation panels','insulating boards']),

 entry('profile300','long',[300,6,5,8],
  label('Профиль для ГКЛ · 3 м, 10 шт.','Perfil de pladur · 3 m, 10 uds.','Drywall track · 3 m, 10 pcs'),
  ['профиль для гипсокартона','профиль 3 м','профилей 3 м','профиль 3м','профиль 300 см','профиль 300','пачки профилей','пачек профилей','profiles 3 m','perfiles 3 m','профили','профилей','пачка профилей','perfiles','perfil 3 m','perfil 300','montante','canal','profiles','profile 3 m','metal stud','drywall profile']),
 // Single 4 m length, scaled from the 8 kg pack of ten 3 m lengths.
 entry('profile400','long',[400,6,5,1.1],
  label('Профиль для ГКЛ · 4 м','Perfil de pladur · 4 m','Drywall track · 4 m'),
  ['профиль для гипсокартона','профиль 4 м','профилей 4 м','профиль 400 см','profiles 4 m','perfiles 4 m','профиль 4м','профиль 400','профили','профилей','perfiles','perfil 4 m','perfil 400','montante','canal','profiles','profile 4 m','metal stud','drywall profile']),
 entry('pvc110','long',[300,11,11,5],
  label('Труба ПВХ Ø110 · 3 м','Tubo de PVC Ø110 · 3 m','PVC pipe Ø110 · 3 m'),
  ['трубы','труб','канализация','ПВХ 110','труба 110','tubería','tubo PVC','desagüe','plastic pipe','drain pipe']),
 entry('plank300','long',[300,15,2.5,6],
  label('Доска · 3 м','Tabla de madera · 3 m','Wooden plank · 3 m'),
  ['доски','досок','пиломатериал','tablón','tablas','timber board','wood board','boards','planks']),
 entry('timber300','long',[300,10,10,15],
  label('Брус · 3 м','Viga de madera · 3 m','Timber beam · 3 m'),
  ['брусья','бруса','пиломатериал','listón','vigas','wood beam','lumber','beams']),
 entry('trim240','long',[240,10,10,6],
  label('Уголок или плинтус · пачка','Cantoneras o rodapiés · lote','Angle trim or skirting · pack'),
  ['уголки','уголков','плинтуса','плинтусов','zócalo','ángulo','esquinera','rodapié','baseboard','skirting board','corner trim']),

 entry('brick','block',[24,11.5,7,2.5],
  label('Кирпич','Ladrillo','Brick'),
  ['кирпичи','кирпича','кирпичей','ladrillos','bricks']),
 entry('block','block',[40,20,20,15],
  label('Бетонный блок','Bloque de hormigón','Concrete block'),
  ['блоки','блоков','блок бетонный','бетонные блоки','bloques','bloque de cemento','breeze block','cinder block','blocks']),
 entry('tilePack','block',[61,61,8,30],
  label('Плитка · 1,4 м² в коробке','Baldosas · 1,4 m² por caja','Tiles · 1.4 m² per box'),
  ['плитка','кафель','плитки','плитку','baldosas','tiles','коробка плитки','керамогранит','azulejo','baldosa','gres','porcelánico','cerámica','ceramic tile','tile box','floor tiles'],
  {m2PerBox:1.4}),
 entry('masonryPallet','block',[120,80,100,1000],
  label('Поддон кирпича или блоков','Palé de ladrillos o bloques','Pallet of bricks or blocks'),
  ['палета','паллета','поддон блоков','поддон с кирпичом','palet de ladrillos','palet de bloques','palé de bloques','brick pallet','block pallet'],
  {kind:'pallet',requiresLift:true,floorOnly:true}),

 entry('paint15','liquid',[33,33,37,20],
  label('Краска · ведро 15 л','Cubo de pintura · 15 l','Paint bucket · 15 L'),
  ['ведро краски','краски','вёдра','bote de pintura','pinturas','paint pail','paint can']),
 entry('water25','liquid',[30,25,40,27],
  label('Грунтовка или вода · 25 л','Imprimación o agua · 25 l','Primer or water · 25 L'),
  ['канистра','грунт','канистра воды','канистры','грунтовки','garrafa','bidón','selladora','jerrycan','water container','water can']),

 entry('barrow','tool',[140,60,60,15],
  label('Строительная тачка','Carretilla de obra','Wheelbarrow'),
  ['садовая тачка','тачки','carretilla de mano','carretilla de jardín','wheel barrow','garden cart'],
  {kind:'ordinary',allowed:[0,2],floorOnly:true}),
 entry('mixer140','tool',[120,70,130,55],
  label('Бетономешалка · 140 л','Hormigonera · 140 l','Concrete mixer · 140 L'),
  ['бетономешалки','бетоносмеситель','мешалка','mezcladora de cemento','cement mixer'],
  {kind:'ordinary',allowed:[0,1],floorOnly:true,needsStrap:true}),
 entry('ladder300','tool',[300,45,12,10],
  label('Складная лестница · 3 м','Escalera plegable · 3 m','Folding ladder · 3 m'),
  ['стремянка','лестницы','лестница складная','escalera de tijera','stepladder','step ladder'],
  {kind:'long'})
];

// Counts are catalogue units. These example lists are editable before loading.
export const PRESETS19=[
 {id:'bathroom',image:'tilePack',n:label('Ремонт ванной','Reforma del baño','Bathroom renovation'),
  items:{tilePack:8,mix25:2,water25:1,paint15:1}},
 {id:'partition',image:'drywall',n:label('Перегородка из гипсокартона','Tabique de pladur','Drywall partition'),
  items:{drywall:6,profile300:1,plaster17:1}},
 {id:'screed',image:'cement25',n:label('Стяжка пола','Recrecido de suelo','Floor screed'),
  items:{cement25:2,sand25:6,water25:1}}
];

// 713 more things and two pets for the cab (package QTime_715, 3D models made by a program, sizes are estimates)
import {cargo,categories} from './qitems/catalog.js?v=39';
Object.assign(GROUP19,categories);BUILD19.push(...cargo);
