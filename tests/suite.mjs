import fs from 'fs';
const {calculate}=await import('../solver18.js');
const all=JSON.parse(JSON.parse(fs.readFileSync(new URL('./data/cap_all.json',import.meta.url)))[0]);
const s1=JSON.parse(JSON.parse(fs.readFileSync(new URL('./data/cap_s1.json',import.meta.url)))[0]);
const s3=JSON.parse(JSON.parse(fs.readFileSync(new URL('./data/cap_s3.json',import.meta.url)))[0]);
const types=all.added;const V=all.V;const cap=V.hold.L*V.hold.W*V.hold.H;
let x=12345;const rnd=n=>{x=(Math.imul(1103515245,x)+12345)>>>0;return x%n};
const s2=JSON.parse(JSON.parse(fs.readFileSync(new URL('./data/set_s2.json',import.meta.url)))[0]);const sets=[['s1',s1.added],['s2',s2.added],['s3',s3.added],['all18',types]];
const byName=n=>types.find(t=>t.name===n);
sets.push(['bed+2box+bike',[byName('Кровать'),byName('Коробка M'),byName('Коробка M'),byName('Велосипед')]]);
sets.push(['bed+sofa+fridge+10boxM',[byName('Кровать'),byName('Диван'),byName('Холодильник'),...Array(10).fill(byName('Коробка M'))]]);
for(let k=0;k<22;k++){const n=4+rnd(11);const a=[];for(let j=0;j<n;j++)a.push(types[rnd(types.length)]);sets.push(['r'+k,a])}
let tot=0,full=0,lsum=0,msMax=0;const lines=[];
for(const [name,items] of sets){
 const added=items.map((it,j)=>({...it,id:j+1}));
 const vol=added.reduce((s,i)=>s+i.L*i.W*i.H,0)/cap*100;
 const t0=Date.now();const r=calculate({fixed:[],added,V,options:{language:'ru',denied:[],approved:[],askLimit:3,maxTrials:2000}});const ms=Date.now()-t0;
 const inn=r.ordered.filter(i=>i.in&&(i.trip||1)===1);const ids=new Set(inn.map(i=>i.parentId??i.id));const n=added.filter(i=>ids.has(i.id)).length;
 tot++;if(n===added.length)full++;lsum+=n/added.length;msMax=Math.max(msMax,ms);
 lines.push(`${name.padEnd(24)} vol~${vol.toFixed(0).padStart(3)}% items ${String(added.length).padStart(2)} in ${String(n).padStart(2)} ms ${ms}${n<added.length?' OUT:'+added.filter(i=>!ids.has(i.id)).map(i=>i.name).join(','):''}`);
}
if(process.argv[2]==='v')console.log(lines.join('\n'));
console.log(`FULL ${full}/${tot}  avgLoaded ${(100*lsum/tot).toFixed(1)}%  maxMs ${msMax}`);
