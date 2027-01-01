// The scene expires even while a question is open. Skipping a scene
// releases only the animation gate, never a placement or a permission.
const phrases={
 ru:['Мы не ожидали столько вещей!','Ого, сколько вещей!','Так, дай подумать…','Сначала измерим…','Сюда… нет, лучше туда…','Придумал!','Секунду…','Пропустить','Диван сюда… нет, лучше туда…'],
 es:['¡No esperábamos tantas cosas!','¡Uf, cuántas cosas!','Déjame pensar…','Vamos a medir…','Aquí… no, mejor allí…','¡Lo tengo!','Un momento…','Saltar','El sofá aquí… no, mejor allí…'],
 en:["We didn't expect so many things!","Wow, that's a lot!",'Let me think…','Let’s measure…','Here… no, there…','Got it!','One moment…','Skip','Sofa here… no, there…']
};
// recorded clips m/voice/<cue>-<lang>.mp4, same order as the phrases
const CUES=['think-many','think-wow','think-hmm','think-measure','think-here','think-got','think-sec',null,'think-sofa'];
export function phrasesFor(lang,list,short,rand=Math.random){
 const p=phrases[lang]||phrases.es;
 const mixed=[p[2],p[3],p[list.some(i=>i.def==='sofa')?8:4]];
 for(let n=2;n>0;n--){const i=Math.floor(rand()*(n+1));[mixed[n],mixed[i]]=[mixed[i],mixed[n]]}
 return {lines:short?[p[6]]:[list.length>15?p[0]:list.length===1?p[3]:p[1],...mixed],finish:p[5],skip:p[7]}
}
export function skit(view,lang,list,short,motion){
 const shell=document.getElementById('view'),copy=phrasesFor(lang,list,short);
 const bubble=document.createElement('div'),skip=document.createElement('button');
 bubble.className='crewSpeech';bubble.setAttribute('role','status');bubble.setAttribute('aria-live','polite');
 skip.className='skipScene';skip.textContent=copy.skip;skip.type='button';
 shell.append(bubble,skip);
 const start=performance.now(),duration=short?2.55:5.35,max=short?2.98:14.85;
 let raf=0,skipped=!motion,phase='think',phaseAt=start,last='',closed=false;
 let wait=null;
 function end(preserve=true){
  skipped=true;cancelAnimationFrame(raf);
  skip.remove();bubble.remove();
  if(!closed){view.endThink?.(preserve);closed=true}
  wait?.()
 }
 skip.onclick=()=>end(true);
 function paint(){
  if(skipped)return;
  const now=performance.now(),elapsed=(now-start)/1000,t=(now-phaseAt)/1000;
  if(elapsed>=max){end();return}
  const line=phase==='finish'?copy.finish:copy.lines[Math.floor(elapsed/2.36)%copy.lines.length];
  if(line!==last){bubble.textContent=last=line;if(line)dispatchEvent(new CustomEvent('crewline',{detail:{line,cue:CUES[(phrases[lang]||phrases.es).indexOf(line)]||null}}))}
  bubble.hidden=skip.hidden=phase==='ask';
  view.think?.({phase,t,duration,short});
  if(wait)wait();
  if(!skipped)raf=requestAnimationFrame(paint)
 }
 if(!skipped)paint();else end(false);
 function until(at){
  if(skipped||performance.now()>=at)return Promise.resolve();
  return new Promise(resolve=>{wait=()=>{if(skipped||performance.now()>=at){wait=null;resolve()}}})
 }
 return {
  ask(on){phase=on?'ask':'think';phaseAt=performance.now();if(!skipped){skip.hidden=bubble.hidden=on;view.think?.({phase,t:0,duration,short})}},
  async finish(ok=true){
   await until(start+(duration-.72)*1000);
   if(skipped)return;
   if(ok){phase='finish';phaseAt=performance.now();await until(phaseAt+720)}
   else await until(start+duration*1000);
   end()
  },end
 }
}
