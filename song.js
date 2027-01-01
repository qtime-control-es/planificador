// A short original rumba the robots "sing" while they carry: nylon-guitar
// strums on the Andalusian cadence (Am–G–F–E), hand claps and a robot voice
// humming "la-la" through vowel filters. Everything is synthesised here with
// Web Audio: no recording, no existing song.
let ctx=null,master=null,timer=0,next=0,step=0,on=false;
const BPM=118,S=60/BPM/2; // eighth notes
const CHORDS=[[57,60,64,69],[55,59,62,67],[53,57,60,65],[52,56,59,64]]; // Am G F E
// melody per bar (eighths, MIDI or 0 = rest), original
const TUNE=[
 [76,0,76,77,76,74,72,0],[74,0,74,76,74,72,71,0],
 [72,0,72,74,72,71,69,0],[71,72,71,69,68,0,0,0],
 [69,72,76,0,77,76,74,72],[71,74,77,0,76,74,72,71],
 [69,72,74,72,71,69,68,69],[68,0,71,0,68,0,64,0]];
const hz=m=>440*2**((m-69)/12);
function init(){
 // iPhone: Web Audio is muted by the silent switch unless the page asks for playback
 try{if(navigator.audioSession)navigator.audioSession.type='playback'}catch{}
 if(ctx)return true;
 const A=globalThis.AudioContext||globalThis.webkitAudioContext;
 if(!A)return false;
 ctx=new A();master=ctx.createGain();master.gain.value=.0;master.connect(ctx.destination);
 return true
}
function pluck(f,t,vol=.12,dur=.9){
 const o=ctx.createOscillator(),g=ctx.createGain(),lp=ctx.createBiquadFilter();
 o.type='triangle';o.frequency.value=f;
 lp.type='lowpass';lp.frequency.setValueAtTime(f*8,t);lp.frequency.exponentialRampToValueAtTime(f*1.5,t+dur);
 g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(vol,t+.004);g.gain.exponentialRampToValueAtTime(.0008,t+dur);
 o.connect(lp);lp.connect(g);g.connect(master);o.start(t);o.stop(t+dur+.05)
}
function strum(chord,t,down=true,vol=.07){
 const notes=down?chord:[...chord].reverse();
 notes.forEach((m,k)=>pluck(hz(m),t+k*.012,vol,.7))
}
let noise=null;
function clap(t,vol=.18){
 if(!noise){
  noise=ctx.createBuffer(1,ctx.sampleRate*.2,ctx.sampleRate);
  const d=noise.getChannelData(0);for(let k=0;k<d.length;k++)d[k]=Math.random()*2-1
 }
 for(const dt of [0,.011,.022]){
  const s=ctx.createBufferSource(),bp=ctx.createBiquadFilter(),g=ctx.createGain();
  s.buffer=noise;bp.type='bandpass';bp.frequency.value=1400;bp.Q.value=1.2;
  g.gain.setValueAtTime(vol,t+dt);g.gain.exponentialRampToValueAtTime(.001,t+dt+.09);
  s.connect(bp);bp.connect(g);g.connect(master);s.start(t+dt);s.stop(t+dt+.12)
 }
}
function bass(m,t){pluck(hz(m-12),t,.16,.5)}
// robot voice: a buzzy tone through two formant filters ("la" = a)
function sing(m,t,dur){
 const o=ctx.createOscillator(),g=ctx.createGain(),vib=ctx.createOscillator(),vg=ctx.createGain();
 o.type='sawtooth';o.frequency.value=hz(m);
 vib.frequency.value=5.5;vg.gain.value=hz(m)*.012;vib.connect(vg);vg.connect(o.frequency);
 const out=ctx.createGain();out.gain.value=1;
 for(const [f,q,a] of [[800,6,1],[1250,8,.6],[2600,10,.25]]){
  const bp=ctx.createBiquadFilter();bp.type='bandpass';bp.frequency.value=f;bp.Q.value=q;
  const bg=ctx.createGain();bg.gain.value=a;o.connect(bp);bp.connect(bg);bg.connect(out)
 }
 g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.22,t+.03);
 g.gain.setValueAtTime(.2,t+dur*.7);g.gain.linearRampToValueAtTime(0,t+dur);
 out.connect(g);g.connect(master);
 o.start(t);vib.start(t);o.stop(t+dur+.05);vib.stop(t+dur+.05)
}
function schedule(until=ctx.currentTime+.25){
 while(next<until){
  const bar=Math.floor(step/8)%8,e=step%8,chord=CHORDS[bar%4],t=next;
  // rumba strum: D . D U . U D U
  if([0,2,5,7].includes(e))strum(chord,t,true,e===0?.08:.06);
  if([3,6].includes(e))strum(chord,t,false,.045);
  if(e===0||e===4)bass(chord[0],t);
  if(e===2||e===6)clap(t);
  const m=TUNE[bar][e];
  if(m){let len=1;while(e+len<8&&!TUNE[bar][e+len])len++;sing(m,t,Math.min(len,2)*S*.95)}
  next+=S;step++
 }
}
export function startSong(){
 if(on||!init())return;
 on=true;if(ctx.state!=='running')ctx.resume?.();
 master.gain.cancelScheduledValues(ctx.currentTime);
 master.gain.setTargetAtTime(.6,ctx.currentTime,.4);
 next=ctx.currentTime+.08;step=0;
 timer=setInterval(schedule,60);schedule()
}
export function stopSong(){
 if(!on)return;on=false;
 clearInterval(timer);
 master.gain.setTargetAtTime(0,ctx.currentTime,.25)
}
// quieter while the narrator speaks
export function duckSong(down){
 if(on&&ctx)master.gain.setTargetAtTime(down?.2:.6,ctx.currentTime,.2)
}
// iPhone starts audio only from a tap: wake the context on the first one
// iPhone: audio unlocks only inside a real tap (touchend / click), and a tiny
// silent buffer has to be played from it. Keep trying until it runs.
function unlock(){
 if(!init())return;
 try{const b=ctx.createBuffer(1,1,22050),s=ctx.createBufferSource();s.buffer=b;s.connect(ctx.destination);s.start(0)}catch{}
 ctx.resume?.().then?.(()=>{if(ctx.state==='running')for(const e of ['touchend','click','keydown'])removeEventListener(e,unlock,true)})
}
for(const e of ['touchend','click','keydown'])addEventListener(e,unlock,true);
// for listening tests: render some seconds into an OfflineAudioContext
export async function renderDemo(offline,seconds){
 ctx=offline;master=ctx.createGain();master.gain.value=.5;master.connect(ctx.destination);noise=null;
 next=.05;step=0;schedule(seconds-1);
 return ctx.startRendering()
}
