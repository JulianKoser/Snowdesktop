// MARK: Component inspector for the shared, versioned website design.
import {properties, scopes, targets, viewports, validSelector} from './design-rules.js';
let active=0;
function previewPath(scope){
  if(scope.startsWith('tab-'))return '/#'+scope.slice(4);
  return ({community:'/forum',forum:'/forum/classic',museum:'/museum',account:'/account',ipod:'/functions/ipod',snowos:'/snowos',updates:'/updates',project:'/code-site'})[scope]||'/';
}
export function renderDesign(ctx){
  const {config,heading,group,el,select,check,field,button,history,render,status,preview}=ctx;
  const panel=heading('Designstudio','Gestalte einzelne Elemente, ganze Seiten oder die gesamte Website. Spätere Regeln haben bei gleicher Priorität Vorrang.');
  const rules=config.designRules;
  const options={...scopes};
  if(!config.code.enabled)delete options.project;
  for(const tab of config.tabs){
    if(!['community','ipod','museum','apple-museum'].includes(tab.id))options['tab-'+tab.id]='Tab · '+tab.title;
  }
  const base=group(panel,'Grunddesign');
  select(base,'Oberfläche',config.appearance.theme,[['classic','Aqua · Retro'],['modern','Glas · Modern']],v=>{config.appearance.theme=v;render()});
  const list=group(panel,'Designregeln');
  function append(rule){
    if(rules.length>=100)return status('Maximal 100 Designregeln sind möglich.',true);
    history();active=rules.push(rule)-1;render();
  }
  if(rules.length){
    active=Math.min(Math.max(active,0),rules.length-1);
    const choose=el('select');choose.setAttribute('aria-label','Regel bearbeiten');
    const refreshNames=()=>{choose.replaceChildren(...rules.map((r,i)=>new Option((i+1)+'. '+(r.name||targets[r.target][0])+' · '+(options[r.scope]||r.scope)+(r.enabled?'':' (aus)'),i)));choose.value=String(active)};
    refreshNames();choose.onchange=()=>{active=Number(choose.value);render()};list.append(choose);
    const tools=el('div',undefined,'studio-actions');list.append(tools);
    button(tools,'Duplizieren',()=>append(structuredClone(rules[active])));
    for(const [label,delta] of [['Nach oben',-1],['Nach unten',1]]){
      button(tools,label,()=>{history();[rules[active],rules[active+delta]]=[rules[active+delta],rules[active]];active+=delta;render()}).disabled=!rules[active+delta];
    }
    button(tools,'Entfernen',()=>{history();rules.splice(active,1);render()},'danger');
    const rule=rules[active], form=group(panel,'Regel bearbeiten');
    field(form,'Name',rule.name,v=>{rule.name=v;refreshNames()}).maxLength=70;
    check(form,'Regel anwenden',rule.enabled,v=>{rule.enabled=v;render()});
    const grid=el('div',undefined,'studio-grid');form.append(grid);
    const slot=()=>{const cell=el('div');grid.append(cell);return cell};
    select(slot(),'Geltungsbereich',rule.scope,Object.entries(options),v=>{rule.scope=v;render()});
    select(slot(),'Element',rule.target,Object.entries(targets).map(([k,[name]])=>[k,name]),v=>{rule.target=v;rule.selector=v==='custom'?(rule.selector||'.card'):'';render()});
    select(slot(),'Bildschirmgröße',rule.viewport,Object.entries(viewports),v=>{rule.viewport=v;render()});
    if(rule.target==='custom'){
      const label=el('label','CSS-Selektor'),input=el('input');label.append(input);form.append(label);
      input.value=rule.selector;input.maxLength=160;input.placeholder='.sidebar button';
      input.onchange=()=>{if(!validSelector(input.value)){input.setCustomValidity('Beispiel: .sidebar button');input.reportValidity();return}history();rule.selector=input.value;input.setCustomValidity('')};
      input.oninput=()=>input.setCustomValidity('');
    }
    const controls=group(panel,'Eigenschaften');
    const swatch=el('div',undefined,'studio-sample'), sample=el('span',rule.name||'Aa · SnowDesktop');swatch.append(sample);
    const live=()=>{sample.removeAttribute('style');for(const [key,value] of Object.entries(rule.styles))sample.style.setProperty(key,value+(properties[key].unit||''))};
    live();controls.append(el('p','Stilprobe','help'),swatch);
    for(const [key,value] of Object.entries(rule.styles)){
      const spec=properties[key],row=el('div',undefined,'studio-property'),cell=el('div');row.append(cell);controls.append(row);
      const update=v=>{rule.styles[key]=v;live()};
      if(spec.type==='select')select(cell,spec.label,value,Object.entries(spec.values),update);
      else{
        const input=field(cell,spec.label+(spec.unit?' (px)':''),value,update,spec.type);
        if(spec.type==='number'){input.min=spec.min;input.max=spec.max;input.step=spec.step||1}
      }
      button(row,'Entfernen',()=>{history();delete rule.styles[key];render()}).setAttribute('aria-label',spec.label+' entfernen');
    }
    const missing=Object.entries(properties).filter(([key])=>!Object.hasOwn(rule.styles,key));
    if(missing.length){
      const picker=el('select');picker.setAttribute('aria-label','Neue Eigenschaft');picker.append(...missing.map(([k,v])=>new Option(v.label,k)));
      const actions=el('div',undefined,'studio-actions');actions.append(picker);controls.append(actions);
      button(actions,'Eigenschaft hinzufügen',()=>{history();rule.styles[picker.value]=properties[picker.value].initial;render()});
    }
    if(rule.scope!=='account'){
      button(controls,'Element auf der Seite auswählen',()=>{
        const tab=config.tabs.find(t=>'tab-'+t.id===rule.scope);
        const route=tab?.kind==='html'?'/functions/'+encodeURIComponent(tab.id):previewPath(rule.scope);
        preview(route,false,rule.viewport,selector=>{history();rule.target='custom';rule.selector=selector;render()});
      });
    }
    button(controls,'Seite als Entwurf ansehen',()=>preview(previewPath(rule.scope),rule.scope==='account',rule.viewport),'primary');
  }else list.append(el('p','Wähle zuerst eine Regel für die Fläche, Schrift oder Komponente, die du ändern möchtest.','help'));
  button(list,'Neue Regel',()=>append({name:'Neue Designregel',scope:'all',target:'heading',viewport:'all',selector:'',enabled:true,styles:{color:'#284b70'}}),'primary');
}
