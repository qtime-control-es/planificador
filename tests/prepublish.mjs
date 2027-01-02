// v28 (аудит, п. 8): всё перед публикацией. node tests/prepublish.mjs
// 1) контрольные наборы владельца (regress28, с физической проверкой плана);
// 2) эталон из 39 наборов: ни один не хуже записанного в baseline28.json;
// 3) случайные наборы (fuzz 30, seed 7): неудачных не больше, чем в baseline
//    (два записанных доказанно не помещаются по правилам карточек).
// Код выхода 1 — публиковать нельзя.
import {spawnSync} from 'child_process';
import fs from 'fs';
const here=new URL('.',import.meta.url).pathname;
const base=JSON.parse(fs.readFileSync(here+'baseline28.json','utf8'));
const run=(f,...a)=>{const r=spawnSync(process.execPath,[here+f,...a],{encoding:'utf8',maxBuffer:64<<20});return {code:r.status,out:(r.stdout||'')+(r.stderr||'')}};
const fails=[];
const t0=Date.now();
const r1=run('regress28.mjs');process.stdout.write(r1.out.split('\n').filter(l=>/^(OK|BAD|ALL|FAILED| {4})/.test(l)).join('\n')+'\n');
if(r1.code!==0)fails.push('контрольные наборы');
const rl=run('link28.mjs');process.stdout.write(rl.out);if(rl.code!==0)fails.push('ссылки');
const r2=run('etalon-run.mjs');let better=0;
for(const l of r2.out.split('\n')){
 const m=l.match(/^(\d+) (.+?)\s+exp (\S+) now (\d+)/);if(!m)continue;
 const name=m[2].trim(),t1=+m[4],trips=+m[1],b=base.etalon[name];
 if(!b){console.log('новый набор эталона',name,t1);continue}
 const floor=b.min??b.t1;
 if(t1<floor||t1===b.t1&&trips>b.trips){fails.push('эталон: '+name);console.log('ХУЖЕ ',name,b.t1,'→',t1,'рейсов',b.trips,'→',trips)}
 else if(t1>b.t1||trips<b.trips){better++;console.log('ЛУЧШЕ',name,b.t1,'→',t1)}
}
console.log('эталон:',Object.keys(base.etalon).length,'наборов, лучше',better,', хуже',fails.filter(f=>f.startsWith('эталон')).length);
const r3=run('fuzz.mjs',String(base.fuzz.n),String(base.fuzz.seed));
const bad=r3.out.split('\n').filter(l=>l.startsWith('BAD')).map(l=>l.match(/(\{.*?\})/)[1]);
const fresh=bad.filter(s=>!base.fuzz.bad.includes(s));
console.log('случайные:',bad.length,'неудачных из',base.fuzz.n,fresh.length?'— НОВЫЕ: '+fresh.join(' '):'(только записанные, не помещаются по правилам)');
if(fresh.length)fails.push('случайные наборы');
console.log(fails.length?'НЕ ПУБЛИКОВАТЬ: '+fails.join('; '):'МОЖНО ПУБЛИКОВАТЬ',`(${Math.round((Date.now()-t0)/1000)} с)`);
process.exitCode=fails.length?1:0
