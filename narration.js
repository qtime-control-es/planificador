// A greeting is attempted on launch. Microphone input always requires its own tap.
const words={
 ru:{
  label:'Голос подсказок',sample:'Послушать',stop:'Остановить',
  warm:'Мягкий',low:'Пониже',normal:'Обычный',device:'Голоса устройства',
  welcome:'Привет! Давай посмотрим, какая машина тебе подойдёт. Расскажи, что нужно перевезти.',
  preview:'Здравствуйте! Я помогу подобрать фургон для ваших вещей.',
  check:'Давай ещё раз проверим список. Я отметил на экране, что нужно уточнить.',
  multi:'Для этих вещей нужно несколько рейсов на Рено Мастер.',
  one:'Все вещи помещаются за один рейс.',
  unavailable:'Русская озвучка сейчас недоступна. Подсказки остаются на экране.'
 },
 es:{
  label:'Voz de la guía',sample:'Escuchar',stop:'Detener',
  warm:'Suave',low:'Más grave',normal:'Normal',device:'Voces del dispositivo',
  welcome:'¡Hola! ¿Qué quieres llevar? Elige todo lo que vas a cargar.',
  preview:'¡Hola! Te ayudo a elegir una furgoneta para tus cosas.',
  check:'Revisa la lista y las medidas antes de cargar.',
  multi:'Harán falta varios viajes en la Renault Master.',
  one:'Cabe todo en un viaje.',
  unavailable:'No hay voz en español disponible. Puedes leer las indicaciones en pantalla.'
 },
 en:{
  label:'Guide voice',sample:'Listen',stop:'Stop',
  warm:'Gentle',low:'Lower',normal:'Regular',device:'Device voices',
  welcome:'Hello! What are you moving? Choose everything you’ll load.',
  preview:'Hello! I can help you find a van for your things.',
  check:'Please check your list and the size of each item before loading.',
  multi:'You will need several trips in a Renault Master.',
  one:'Everything fits in one trip.',
  unavailable:'English audio is unavailable. You can still read the tips on screen.'
 }
};
const locales={ru:'ru-RU',en:'en-GB',es:'es-ES'};
export function guidance(lang,r){
 const w=words[lang];
 if(!r)return w.welcome;
 if(!r.valid)return w.check;
 const van=r.mini?'Trafic':'Master';
 const first=r.trips>1?w.multi:w.one;
 if(lang==='ru'){
  const pick=r.mini?'Тебе подойдёт Рено Трафик.':'Предлагаю взять Рено Мастер.';
  return (r.trips>1?w.multi:pick+' Всё поместится за один рейс.')+' Аренда стоит '+r.rate+' евро в сутки.'
 }
 if(lang==='es')return first+(r.trips>1?'':' Te recomiendo la Renault '+van+'.')+' El alquiler cuesta '+r.rate+' euros al día.';
 return first+(r.trips>1?'':' A Renault '+van+' will work.')+' Rental costs '+r.rate+' euros per day.'
}
export function speechText(raw,lang){
 let text=String(raw??'').normalize('NFC').replace(/\bL\dH\d\b/gi,' ')
  .replace(/[«»“”„"‘’`<>🚚✅🟢⚠️🔇🔊🎤]/gu,' ')
  .replace(/[·—–:;|→]+/g,', ').replace(/[\\/]/g,' ')
  .replace(/€/g,lang==='ru'?' евро ':' euros ');
 if(lang==='ru'){
  text=text.replace(/Renault/gi,'Рено').replace(/Master/gi,'Мастер').replace(/Trafic/gi,'Трафик')
   .replace(/Коробка\s+S\b/gi,'Маленькая коробка').replace(/Коробка\s+M\b/gi,'Средняя коробка')
   .replace(/Коробка\s+L\b/gi,'Большая коробка')
   .replace(/(\d)\s*кг(?=\s|[.,!?]|$)/gi,'$1 килограммов')
   .replace(/(\d)\s*см(?=\s|[.,!?]|$)/gi,'$1 сантиметров')
   .replace(/(\d)\s*[×xх]\s*(?=\d)/gi,'$1 на ')
   .replace(/[^а-яёА-ЯЁ\d\s,.!?-]/gu,' ');
 }
 return text.replace(/\s+/g,' ').replace(/\s+([,.!?])/g,'$1').replace(/[,]+/g,',').trim()
}
const normalize=tag=>String(tag||'').replace(/_/g,'-').toLowerCase();
export function availableVoices(list,lang){
 const score=v=>{
  const name=(v.name||'')+' '+(v.voiceURI||'');
  let p=normalize(v.lang)===normalize(locales[lang])?12:0;
  if(/premium|enhanced|natural|neural|улучш|премиум|mejorada/i.test(name))p+=30;
  if(/compact|novelty|espeak|eloquence|robot|компакт/i.test(name))p-=12;
  if(/milena|милена|yelena|elena|елена|irina|ирина|katerina|катерина|siri|m[oó]nica|serena|samantha/i.test(name))p+=3;
  return p+(v.localService?5:0)
 };
 return list.filter(v=>normalize(v.lang).split('-')[0]===lang).sort((a,b)=>score(b)-score(a))
}
// Fixed recordings are matched only to the prices and vehicles they actually
// name. A tariff change must never leave a previous spoken price in the UI.
const clips=new Map([
 [guidance('ru',null),'hello'],
 ['Давай ещё раз проверим список.','review'],
 [guidance('ru',{valid:true,mini:true,trips:1,rate:70}),'trafic'],
 [guidance('ru',{valid:true,mini:false,trips:1,rate:90}),'master'],
 [guidance('ru',{valid:true,mini:false,trips:2,rate:90}),'multi'],
 [guidance('ru',{valid:false}),'check'],
 // the crew's lines while they think (skit11)
 ['Мы не ожидали столько вещей!','sk0'],['Ого, сколько вещей!','sk1'],['Так, дай подумать…','sk2'],
 ['Сначала измерим…','sk3'],['Сюда… нет, лучше туда…','sk4'],['Придумал!','sk5'],['Секунду…','sk6'],
 ['Диван сюда… нет, лучше туда…','sk8']
]);
const fixedTips={
 tooTall:'tootall',check:'check',review:'review',tipSofa:'sofa',tipFridge:'fridge',tipWasher:'washer',
 tipMattress:'mattress',tipHeavy:'heavy',tipStrap:'strap',stepLast:'strap',
 strapOn:'fasten',strapOff:'unfasten',dOk:'stable',movedCount:'moved'
};
// The page and the early audio module must make the same language choice.
export function initialLanguage(){
 const supported=value=>{
  const code=String(value||'').slice(0,2).toLowerCase();
  return Object.hasOwn(locales,code)?code:null
 };
 const query=supported(new URLSearchParams(location.search).get('lang'));
 if(query)return query;
 let stored;try{stored=supported(localStorage.getItem('qt_lang'))}catch{}
 return stored||(navigator.languages||[navigator.language]).map(supported).find(Boolean)||'es'
}
let early=null;
export function createNarrator(settings){
 if(early&&early.picker===settings.$('voiceChoice')){
  const {instance,config}=early;early=null;
  Object.assign(config,settings);
  return instance
 }
 return narrator(settings)
}
function narrator(config){
 const {$}=config,language=()=>config.language();
 const synth=window.speechSynthesis;
 const panel=$('narration'),picker=$('voiceChoice'),sample=$('voiceSample'),status=$('voiceStatus');
 // The v6 settings referred exclusively to device speech.
 const key=()=>language()==='ru'?'qt_narrator_ru_7':'qt_narrator_'+language();
 const hasRobot=()=>language()==='ru'&&typeof window.Audio==='function';
 const supported=()=>hasRobot()||!!synth;
 const robot=()=>hasRobot()&&picker.value==='robot';
 let active=null,recording=null,sampling=false,pending=null,timer,serial=0,voices=[],playing=false;
 const strings=()=>words[language()];
 // Reuse the element that received a real tap. WebKit grants playback per element.
 let audio=null,source='',waiting=false,defer=false,launched=false;
 function resumeGreeting(e){
  if(!waiting||document.hidden||e.isTrusted===false)return;
  if(e.type==='pointerdown'&&e.pointerType!=='mouse'||e.button>0)return;
  if(e.type==='keydown'&&(e.repeat||e.altKey||e.ctrlKey||e.metaKey||
    ['Escape','Shift','Control','Alt','Meta','CapsLock'].includes(e.key)))return;
  // Reply, submission, voice and language controls must take precedence.
  // Ordinary taps, including a camera drag or a tap into the text field,
  // can unlock the welcome without any additional button or synthetic click.
  if(e.target?.closest?.('#mic,#voiceSearch,#gVoice,#gRec,#gSpeak,#bSound,#gHear,#voiceSample,select,[data-l],a,button[type=submit]'))return;
  if(e.key==='Enter'&&e.target?.closest?.('.gReply'))return;
  greet()
 }
 for(const name of ['touchend','pointerup','pointerdown','click','keydown']){
  document.addEventListener(name,resumeGreeting,{capture:true,passive:true})
 }
 function greet(){
  if(!supported())return;
  if(document.hidden){defer=true;return}
  speak(strings().welcome,false,'greet')
 }
 function launch(){
  if(launched)return;
  launched=true;greet()
 }
 function sampleState(on){
  sampling=on;sample.textContent=on?strings().stop:strings().sample;
  sample.setAttribute('aria-pressed',String(on))
 }
 function state(on,preview=false){
  sampleState(on&&preview);
  playing=on&&!preview;config.onPlaying?.(playing)
 }
 function stop(){
  serial++;clearTimeout(timer);pending=null;defer=false;waiting=false;
  if(recording){
   const a=recording;recording=null;
   a.onended=a.onerror=null;a.pause();
   source='';a.removeAttribute('src');a.load()
  }
  if(active){active.onend=active.onerror=null;active=null;try{synth.cancel()}catch{}}
  state(false)
 }
 function unavailable(){
  if(!robot())config.disable?.();
  const message=robot()?'Не удалось включить запись. Подсказка есть на экране.':strings().unavailable;
  if($('shMore').classList.contains('open'))status.textContent=message;
  else config.notify?.(message)
 }
 function list(){
  try{return availableVoices(synth?.getVoices()||[],language())}catch{return []}
 }
 function options(){
  const w=strings();
  $('voiceTitle').textContent=w.label;
  panel.hidden=!supported();
  if(!supported())return;
  sampleState(sampling);status.textContent='';
  voices=list();
  const fallback=hasRobot()?'robot':'warm';
  let saved=fallback;try{saved=localStorage.getItem(key())||fallback}catch{}
  picker.replaceChildren();
  if(hasRobot())picker.add(new Option('Робот QTime','robot'));
  if(synth&&(!hasRobot()||voices.length)){
   for(const id of ['warm','low','normal'])picker.add(new Option(w[id],id));
  }
  if(voices.length>1){
   const group=document.createElement('optgroup');group.label=w.device;
   for(const v of voices)group.append(new Option(v.name,'voice:'+(v.voiceURI||v.name)));
   picker.append(group)
  }
  picker.value=saved;if(!picker.value)picker.value=fallback
 }
 function playClip(name,preview,opening){
  // Fetch one track and ignore callbacks from superseded play requests.
  const id=serial;
  try{
   const a=recording=(audio??=new window.Audio());
   const finish=failed=>{
    if(id!==serial||recording!==a)return;
    a.onerror=a.onended=null;recording=null;state(false);
    if(failed&&opening&&failed.name==='NotAllowedError')waiting=true;
    else if(failed)unavailable()
   };
   a.onended=()=>finish(false);a.onerror=()=>finish(true);
   a.preload=opening?'auto':'none';
   const path='m/voice-'+name+'.mp4?v=21';
   // Keep buffered welcome audio after a policy denial. Never reset src
   // or reload the element between an autoplay denial and a real touch.
   if(source!==path||a.error){a.src=path;source=path}
   state(true,preview);
   a.play()?.catch(error=>finish(error||true))
   }catch(err){if(id===serial){stop();if(opening&&err.name==='NotAllowedError')waiting=true;else unavailable()}}
 }
 function speak(raw,preview=false,cue=null){
  const lang=language(),text=speechText(raw,lang),{translate}=config;
  if(!text||(!cue&&!preview&&translate&&raw===translate('tipEmpty')))return;
  stop();status.textContent='';
  const selectedRobot=robot();
  if(selectedRobot){
   let clip=preview?'hello':clips.get(raw);
   if(cue&&Object.hasOwn(fixedTips,cue))clip=fixedTips[cue];
   if(!clip&&translate){
    const key=['tipSofa','tipFridge','tipWasher','tipMattress','tipHeavy','tipStrap','stepLast'].find(k=>translate(k)===raw);
    if(key)clip=fixedTips[key]
   }
   // Match the result screens to the robot's own recordings.
   if(!clip&&lang==='ru'){
    const van=/Trafic/.test(document.getElementById('vehicleTitle')?.textContent||'')?'trafic':'master';
    if(/^Привет/.test(text))clip='hello';
    else if(/^Подбираем место/.test(text))clip='plan';
    else if(/^Всё влезло/.test(text))clip='fit'+van;
    else if(/^Готово! Машина уехала/.test(text))clip='gone';
    else if(/^Всё загрузили/.test(text))clip='leave';
    else if(/^Не влезло/.test(text))clip='outside';
    else if(/^Перегруз на/.test(text))clip='overload';
    else if(/^Перегруз оси/.test(text))clip='axle';
    else if(/^Всё за один рейс/.test(text))clip='trips';
    else if(/ — не /.test(text))clip='toobig';
    else if(/^Всё влезает/.test(text))clip=/Trafic/.test(document.getElementById('vehicleTitle')?.textContent||'')?'trafic':'master';
    else if(/Не влезло|не влезает|Перегруз|рейс/.test(text))clip='check'
   }
   if(clip){playClip(clip,preview,cue==='greet');return}
   // owner: only the robots' own voice, never the device voice
   return
  }
  if(!synth){unavailable();return}
  const id=serial;
  function start(){
   if(id!==serial||lang!==language())return;
   clearTimeout(timer);pending=null;
   const style=picker.value;
   const v=voices.find(x=>'voice:'+(x.voiceURI||x.name)===style)||voices[0];
   if(!v){state(false);if(cue!=='greet')unavailable();return}
   try{
    const u=active=new SpeechSynthesisUtterance(text);
    u.voice=v;u.lang=(v.lang||locales[lang]).replace(/_/g,'-');
    u.rate=style==='normal'?1:style==='warm' ? .91 : .94;
    u.pitch=style==='robot' ? .8 : style==='low' ? .82 : style==='warm' ? .96 : 1;
    u.onend=()=>{if(active===u){active=null;state(false)}};
    u.onerror=e=>{
     if(active!==u)return;
     active=null;state(false);
     if(cue==='greet'&&e.error==='not-allowed')waiting=true;
     else if(!['interrupted','canceled'].includes(e.error)&&!selectedRobot)unavailable()
    };
    state(true,preview);synth.speak(u)
   }catch{active=null;state(false);if(!selectedRobot)unavailable()}
  }
  if(!voices.length)options();
  if(voices.length)start();
  else{
   state(true,preview);pending=start;
   timer=setTimeout(()=>{options();start()},1100)
  }
 }
 // iPhone speaks from timers only after the page has spoken once inside a tap.
const unlockSpeech=()=>{
 for(const e of ['touchend','click'])removeEventListener(e,unlockSpeech,true);
 try{if(synth&&!synth.speaking){const u=new SpeechSynthesisUtterance(' ');u.volume=0;synth.speak(u)}}catch{}
};
for(const e of ['touchend','click'])addEventListener(e,unlockSpeech,true);
picker.onchange=()=>{stop();status.textContent='';try{localStorage.setItem(key(),picker.value)}catch{}};
 sample.onclick=()=>sampling?stop():speak(strings().preview,true);
 synth?.addEventListener?.('voiceschanged',()=>{options();if(voices.length)pending?.()});
 document.addEventListener('visibilitychange',()=>{
  if(document.hidden){if(!waiting&&!defer)stop()}
  else if(defer)greet()
 });
 return {stop,speak,greet,launch,options,supported,robot,playing:()=>playing,stopSample:()=>{if(sampling)stop()}}
}

// This module can finish before the planner's other dependencies. Begin the
// welcome as soon as the parsed page has its controls, then hand the same
// player, listeners and launch state to the planner when it is ready.
if(typeof document!=='undefined'&&document.querySelector?.('script[type=module][data-greet]')){
 const $=id=>document.getElementById(id),lang=initialLanguage();
 const config={$,language:()=>lang};
 const instance=narrator(config);
 early={picker:$('voiceChoice'),config,instance};
 instance.options();instance.launch()
}
