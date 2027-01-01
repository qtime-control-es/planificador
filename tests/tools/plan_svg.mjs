// Схема укладки: вид сверху и сбоку (SVG). Только для проверок.
import {dims} from '../../space11.js';
const pal=['#4e79a7','#f28e2b','#e15759','#76b7b2','#59a14f','#edc948','#b07aa1','#ff9da7','#9c755f','#bab0ac'];
export function planSvg(V,ordered,title=''){
 const {L,W,H}=V.hold,S=1.25,pad=14,top=40;
 const X=u=>pad+u*S;
 const inn=ordered.filter(i=>i.in&&(i.trip||1)===1),out=ordered.filter(i=>!i.in||(i.trip||1)!==1);
 const names=[...new Set(inn.map(i=>i.name))];
 const col=i=>pal[names.indexOf(i.name)%pal.length];
 let s='';
 // вид сверху: v вниз
 const Y1=v=>top+v*S;
 s+=`<text x="${pad}" y="${top-6}" font-size="12" fill="#555">Сверху (перегородка слева, двери справа)</text>`;
 s+=`<rect x="${X(0)}" y="${Y1(0)}" width="${L*S}" height="${W*S}" fill="#f6f8fb" stroke="#456"/>`;
 if(V.arch){const a=(W-V.hold.arches)/2;s+=`<rect x="${X(V.arch.u0)}" y="${Y1(0)}" width="${(V.arch.u1-V.arch.u0)*S}" height="${a*S}" fill="#ccc"/><rect x="${X(V.arch.u0)}" y="${Y1(W-a)}" width="${(V.arch.u1-V.arch.u0)*S}" height="${a*S}" fill="#ccc"/>`}
 for(const i of inn.slice().sort((a,b)=>a.w-b.w)){const d=dims(i);
  s+=`<rect x="${X(i.u)}" y="${Y1(i.v)}" width="${d.du*S}" height="${d.dv*S}" fill="${col(i)}" fill-opacity=".55" stroke="#222" stroke-width=".7"/>`}
 // вид сбоку: w вверх
 const top2=top+W*S+34,Y2=w=>top2+(H-w)*S;
 s+=`<text x="${pad}" y="${top2-6}" font-size="12" fill="#555">Сбоку</text>`;
 s+=`<rect x="${X(0)}" y="${Y2(H)}" width="${L*S}" height="${H*S}" fill="#f6f8fb" stroke="#456"/>`;
 for(const i of inn.slice().sort((a,b)=>b.v-a.v)){const d=dims(i);
  s+=`<rect x="${X(i.u)}" y="${Y2(i.w+d.dw)}" width="${d.du*S}" height="${d.dw*S}" fill="${col(i)}" fill-opacity=".45" stroke="#222" stroke-width=".7"/>`}
 let y=top2+H*S+22;
 const cnt=n=>inn.filter(i=>i.name===n).length;
 const leg=names.map((n,k)=>`<tspan fill="${pal[k%pal.length]}">■</tspan> ${n}${cnt(n)>1?' ×'+cnt(n):''}`);
 const lines=[];let cur='';for(const t of leg){if((cur+t).replace(/<[^>]+>/g,'').length>70){lines.push(cur);cur=''}cur+=t+'  '}if(cur)lines.push(cur);
 for(const l of lines){s+=`<text x="${pad}" y="${y}" font-size="12">${l}</text>`;y+=16}
 if(out.length){const on=[...new Set(out.map(i=>i.name))].map(n=>n+(out.filter(i=>i.name===n).length>1?' ×'+out.filter(i=>i.name===n).length:''));
  s+=`<text x="${pad}" y="${y+4}" font-size="12" fill="#a31515">Не влезло: ${on.join(', ')}</text>`;y+=20}
 const w=L*S+2*pad,h=y+8;
 return {svg:`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" font-family="-apple-system,Helvetica,Arial"><rect width="${w}" height="${h}" fill="#fff"/><text x="${pad}" y="20" font-size="15" font-weight="700">${title}</text>${s}</svg>`,w,h}
}
