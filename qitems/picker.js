import {cargo,cabin,categories} from './catalog.js?v=39';
export const sectionOf=d=>d.section||(d.group?'build':'home');
export function chooseGroup({host,lang,section,filter,setPet,getPet,canChange}){
 const tr=(ru,es,en)=>({ru,es,en})[lang];
 const label=tr('Раздел','Categoría','Category');
 const select=document.createElement('select');select.setAttribute('aria-label',label);
 select.style.cssText='display:block;height:43px;width:100%;font:inherit;border:1px solid #bacad5;color:var(--ink,#17314a);background:var(--soft,#f6f9fb);border-radius:12px;padding:6px 10px;margin:6px 0';
 const gs=[...new Set(cargo.filter(i=>i.section===section).map(i=>i.group))];
 select.add(new Option(tr('Все разделы','Todas las categorías','All categories'),''));
 if(section==='home')gs.unshift('cabin');
 for(const key of gs)select.add(new Option(categories[key][lang],key));
 host.append(select);
 const wrap=document.createElement('div');host.append(wrap);
 function pets(){
  wrap.replaceChildren();
  const title=document.createElement('small');
  title.style.cssText='display:block;color:var(--quiet);font-size:.84rem;line-height:1.25;margin:6px 0';
  title.textContent=canChange()?tr('Кабина · питомец едет в переноске в кабине, в кузов не считается.','Cabina · la mascota viaja en su transportín en la cabina, no ocupa la zona de carga.','Cab · the pet travels in its carrier in the cab, not in the cargo area.'):tr('Кабина · питомца можно выбрать, когда расчёт закончится.','Cabina · podrás elegir la mascota cuando termine el cálculo.','Cab · you can choose a pet once the calculation is done.');
  wrap.append(title);
  const row=document.createElement('div');row.style.cssText='display:flex;gap:6px;align-items:stretch';
  const labels=[tr('Без питомца','Sin mascota','No pet'),tr('Кошка','Gato','Cat'),tr('Собака','Perro','Dog')];
  [null,...cabin].forEach((d,j)=>{
   const id=d?.id||'',btn=document.createElement('button');btn.type='button';
   btn.disabled=!canChange();btn.title=d?.n[lang]||labels[0];
   const selected=getPet()===id;
   btn.setAttribute('aria-pressed',String(selected));
   btn.style.cssText='display:flex;flex:1;align-items:center;justify-content:center;flex-direction:column;min-height:45px;padding:5px 2px;border-radius:10px;border:1.4px solid '+(selected?'#008677':'#b6c6d1')+';background:'+(selected?'#dff4ee':'#fff')+';color:#183348;font-size:.84rem';
   if(d){const img=new Image();img.src='m/ic/'+id+'.webp';img.alt='';img.width=42;img.height=42;btn.append(img)}
   btn.append(document.createTextNode(labels[j]+(d?' · '+d.kg+' '+tr('кг','kg','kg'):'')));
   btn.onclick=()=>{if(canChange()){setPet(id);pets();filter()}};
   row.append(btn)
  });
  wrap.append(row)
 }
 pets();
 return {select,showPets(on){wrap.hidden=!on}}
}
