// Parse several independent quantities in one dictation. Do not commit guesses.
const numbers=[
 'ноль один два три четыре пять шесть семь восемь девять десять одиннадцать двенадцать тринадцать четырнадцать пятнадцать шестнадцать семнадцать восемнадцать девятнадцать двадцать',
 'zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen twenty',
 'cero uno dos tres cuatro cinco seis siete ocho nueve diez once doce trece catorce quince dieciseis diecisiete dieciocho diecinueve veinte veintiuno veintidos veintitres veinticuatro veinticinco veintiseis veintisiete veintiocho veintinueve'
];
const num=new Map(numbers.flatMap(s=>s.split(' ').map((w,i)=>[w,i])));
for(const w of ['одну','одна','одно','un','una','одного'])num.set(w,1);
for(const w of ['две','пара','пару','два','двух','pair','par'])num.set(w,2);
for(const s of ['тридцать сорок пятьдесят шестьдесят семьдесят восемьдесят девяносто','thirty forty fifty sixty seventy eighty ninety','treinta cuarenta cincuenta sesenta setenta ochenta noventa'])
 s.split(' ').forEach((w,i)=>num.set(w,30+i*10));
for(const w of ['сто','cien','ciento','hundred'])num.set(w,100);
for(const w of ['двести','doscientos','doscientas'])num.set(w,200);
export const MAX_ITEMS=200;
function numeric(w){
 return num.has(w)?num.get(w):/^\d+(?:[.,]\d+)?$/.test(w)?Number(w.replace(',','.')):null
}
// Keep a dimension attached to its noun, never to the next item's quantity.
function numberAt(words,i){
 let n=numeric(words[i]);
 if(n==null)return null;
 let end=i+1;
 if(/^\d/.test(words[i]))return {n,end};
 if(n<=2&&words[end]==='hundred'){n*=100;end++}
 if(n>=100){
  const j=end+(words[end]==='and'?1:0),rest=num.get(words[j]);
  if(rest>0&&rest<100){n+=rest;end=j+1}
 }
 if(n%100>=20&&n%10===0){
  const j=end+(words[end]==='y'?1:0),unit=num.get(words[j]);
  if(unit>0&&unit<10){n+=unit;end=j+1}
 }
 return {n,end}
}
const things=[
 ['rug',/^(ковер|ковр|коврик|rug[s]?$|carpet|alfombra)/],
 ['washer',/^(стирал|стирающ|lavadora|washing|washer)/],
 ['microwave',/^(микроволн|свч$|microonda|microwave)/],
 ['suitcase',/^(чемодан|suitcase|maleta)/],
 ['pallet',/^(европал|палл?ет|поддон|pallet|pales?$|palets?$|europal)/],
 ['tv',/^(телевизор|телик|тв$|tv[s]?$|television|televisor)/],
 ['armchair',/^(крес(л|е)|armchair|sillon|butaca)/],
 ['dresser',/^(комод|dresser|comoda|cajonera)/],
 ['sofa',/^(диван|sofas?$|couch|settee)/],
 ['wardrobe',/^(шкаф|гардероб|closet|wardrobe|armario)/],
 ['fridge',/^(холодильник|холодос|fridge|refriger|nevera|frigorif)/],
 ['mattress',/^(матра[сц]|mattress|colchon)/],
 ['bed',/^(кроват|beds?$|camas?$)/],
 ['table',/^(стол(ы|а|ов|ик[аи]?|ом)?$|tables?$|mesas?$)/],
 ['chair',/^(стул|стуль|chairs?$|sillas?$)/],
 ['bike',/^(велосипед|велик|bike|bici|bicycle)/],
 ['boxM',/^(короб|ящик|ящич|box(es)?$|cajas?$|carton)/]
];
const small=/^(малень|небольш|мелк|small|pequen|chic|s$)/;
const big=/^(больш|крупн|large|big$|grand|l$)/;
const unit=w=>/^(мм|mm|миллиметр[а-я]*|millimet(er|re)s?|milimetros?)$/.test(w) ? .1 :
 /^(см|cm|cms|сантиметр[а-я]*|centimet(er|re)s?|centimetros?)$/.test(w)?1:
 /^(м|m|метр[а-я]*|meters?|metres?|metros?)$/.test(w)?100:0;
const weight=w=>/^(кг|kg|kgs|килограм[а-я]*|kilos?|kilogramos?|kilograms?)$/.test(w);
const height=w=>/^(высот[а-я]*|высок[а-я]*|height|tall|high|altura|alto|alta)$/.test(w);
const width=w=>/^(ширин[а-я]*|широк[а-я]*|width|wide|ancho|ancha|anchura)$/.test(w);
const length=w=>/^(длин[а-я]*|глубин[а-я]*|length|long|deep|depth|largo|larga|fondo)$/.test(w);
const separator=w=>/^[,.;!?]$/.test(w);
const typeOf=w=>things.find(([,re])=>re.test(w))?.[0];
const axis=w=>height(w)?'H':width(w)?'W':length(w)?'L':'';
const fitCm=n=>Math.ceil(n-1e-6);
export function parseRequest(text){
 const words=String(text).toLowerCase().replaceAll('ё','е').normalize('NFD').replace(/\p{M}/gu,'')
  .match(/[a-zа-я]+|\d+(?:[.,]\d+)?|[×,.;!?]/gu)||[];
 let amount=1,modifier='',limited=false,last=null,measurement='',prior={},unparsed=false;
 const counts={},entries=[];let subtract=false;
 function newPart(){amount=1;modifier='';last=null;measurement='';prior={}}
 function assign(k,value){
  if(!Number.isFinite(value)||value<1||value>(k==='kg'?5000:999)){unparsed=true;return}
  (last?.spec??prior)[k]=value
 }
 for(let i=0;i<words.length;i++){
  const w=words[i],next=words[i+1]||'';
  if(separator(w)||/^(и|and|y)$/.test(w)){
   // Dictation can insert a comma between an object and its measurements.
   const n=numberAt(words,i+1),suffix=n?words[n.end]:'';
   if(last&&(axis(next)||/^(вес|весом|weight|peso|метр)$/.test(next)||
    n&&(unit(suffix)||weight(suffix)||/^(на|x|х|×|by|por)$/.test(suffix)||
        last.id==='fridge'&&n.n>=100&&(!suffix||separator(suffix)))))continue;
   newPart();continue
  }
  if(/^(убер[иу][а-я]*|убрать|удали[а-я]*|минус|remove|subtract|quita|quitar|elimina|menos)$/.test(w)){subtract=true;newPart();continue}
  if(/^(добав[а-я]*|полож[а-я]*|плюс|add|plus|anade|agrega|mas)$/.test(w)){subtract=false;newPart();continue}
  if(/^(хрупк|fragil|delicate|glass$)/.test(w)){(last?.spec??prior).fragile=true;continue}
  if(axis(w)){measurement=axis(w);continue}
  if(unit(w)===100&&last&&/^(метр|meter|metre|metro)$/.test(w)){
   const tail=numberAt(words,i+1);
   if(tail&&tail.n<100&&!typeOf(words[tail.end])){
    const k=measurement||'H';assign(k,100+tail.n);
    i=tail.end-1+(unit(words[tail.end])===1?1:0);measurement='';continue
   }
  }
  const number=numberAt(words,i);
  if(number){
   let {n,end}=number;
   if(/^(на|x|х|×|by|por)$/.test(words[end])){
    const b=numberAt(words,end+1);
    if(b&&/^(на|x|х|×|by|por)$/.test(words[b.end])){
     const c=numberAt(words,b.end+1);
     if(c){
      const scale=unit(words[c.end])||1;
      for(const [k,v] of [['L',n],['W',b.n],['H',c.n]])assign(k,fitCm(v*scale));
      i=c.end-1+(unit(words[c.end])?1:0);measurement='';continue
     }
    }
   }
   const suffix=words[end],scale=unit(suffix);
   if(weight(suffix)){assign('kg',Math.ceil(n));i=end;continue}
   const bareHeight=last?.id==='fridge'&&(n>=100||n>1&&n<3&&!Number.isInteger(n))&&!typeOf(suffix)&&!small.test(suffix)&&!big.test(suffix);
   if(scale||measurement||bareHeight){
    let cm=n*(scale||((bareHeight||measurement)&&n<3&&!Number.isInteger(n)?100:1));
    if(scale)end++;
    if(scale===100&&n>=1&&n<=9&&Number.isInteger(n)){
     const extra=numberAt(words,end);
     if(extra&&extra.n<100&&(unit(words[extra.end])===1||!words[extra.end]||separator(words[extra.end]))){
      cm+=extra.n;end=extra.end+(unit(words[extra.end])===1?1:0)
     }
    }
    const after=axis(words[end])||(['de','in','в'].includes(words[end])&&axis(words[end+1]));
    const k=measurement||after||'H';
    assign(k,fitCm(cm));i=end-1;
    if(after)i+=axis(words[end])?1:2;
    measurement='';continue
   }
   if(last&&(!suffix||separator(suffix)||/^(шт|штук[а-я]*|pieces|uds|и|and|y)$/.test(suffix))&&Number.isInteger(n)&&n>0){
    if(n>MAX_ITEMS)limited=true;
    counts[last.id]+=Math.min(MAX_ITEMS,n)-last.n;
    last.n=Math.min(MAX_ITEMS,n)
   }else if(Number.isInteger(n)&&n>=0)amount=n;else unparsed=true;
   i=end-1;continue
  }
  if(small.test(w)||big.test(w)){modifier=w;continue}
  if(w==='chest'&&next==='of'&&words[i+2]==='drawers'){words[i+2]='dresser';continue}
  let id=typeOf(w);
  if(!id)continue;
  if(id==='boxM'){
   const after=small.test(next)||big.test(next);
   const mod=after?next:modifier;
   if(after)i++;
   if(small.test(mod))id='boxS';if(big.test(mod))id='boxL'
  }
  const quantity=Math.min(MAX_ITEMS,amount);
  if(amount>0){
   last={id,n:quantity,spec:prior,remove:subtract};entries.push(last);
   const total=(counts[id]||0)+amount;
   counts[id]=Math.min(total,MAX_ITEMS);
   if(total>MAX_ITEMS)limited=true
  }else last=null;
  prior={};measurement='';amount=1;modifier=''
 }
 if(entries.reduce((sum,r)=>sum+(r.remove?-r.n:r.n),0)>MAX_ITEMS)limited=true;
 const command=words.filter(w=>!separator(w)&&!['пожалуйста','please','даваи','можно'].includes(w)).join(' ');
 const load=!entries.length&&/^(да|готово|грузи|грузите|грузить|загрузи|погрузи|погрузить|загрузить|начинаи|load|yes|ready|cargar|carga|si|listo)$/.test(command);
 return {counts,entries,limited,unparsed,load}
}
export function parseList(text){
 const {counts,limited}=parseRequest(text);
 return {counts,limited}
}
export const sets=[
 {key:'flat',image:'sofa',counts:{sofa:1,dresser:1,chair:2,suitcase:2,boxM:4}},
 {key:'bedroom',image:'bed',counts:{bed:1,mattress:1,dresser:1,boxS:3}},
 {key:'kitchen',image:'washer',counts:{table:1,washer:1,chair:2,microwave:1,boxM:2}},
 {key:'office',image:'table',counts:{table:1,armchair:1,chair:2,boxM:4}}
];
