// v28 (аудит, п. 7): ссылка на план хранит одинаковые вещи группой с количеством.
import {input18,group18,ungroup18} from '../manifest18.js';
import {save19} from '../catalogunits19.js';
import {build} from './etalon.mjs';
const b64=s=>Buffer.from(s,'utf8').toString('base64').replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
const L=st=>('https://plan.q-time.es/#plan='+b64(JSON.stringify(st))).length;
let bad=0;
for(const [name,set,max,fix] of [['180 коробок 40×34×34',{boxM:180},300,i=>({...i,L:40,W:34,H:34,kg:3})],['3 дивана, стиралка, 10 коробок, матрас, ковёр',{sofa:3,washer:1,boxM:10,mattress:1,rug:1},500,i=>i],['100 коробок 40³',{boxM:100},300,i=>({...i,L:40,W:40,H:40,kg:3})]]){
 const rows=build(set).added.map(fix).map(i=>save19(i,input18));
 const old={v:'master',pet:'',geometry:18,i:rows,approved:[],denied:[]},st={v:'master',pet:'',geometry:18,...group18(rows),approved:[],denied:[]};
 const back=JSON.stringify(ungroup18(JSON.parse(JSON.stringify(st))).i)===JSON.stringify(rows);
 const ok=back&&L(st)<=max;if(!ok)bad++;
 console.log(ok?'OK ':'BAD',name.padEnd(46),'было',L(old),'стало',L(st),'символов',back?'':'— НЕ ВОССТАНАВЛИВАЕТСЯ')
}
// старая ссылка без количества открывается как раньше; мусор в количестве не раздувает список
const legacy=ungroup18({i:[[1],[2]]}),junk=ungroup18({i:[[1]],c:[1e9]});
if(legacy.i.length!==2||junk.i.length!==0){bad++;console.log('BAD старые/испорченные ссылки')}else console.log('OK  старые ссылки и испорченное количество');
process.exitCode=bad?1:0
