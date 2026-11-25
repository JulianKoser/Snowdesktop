// MARK: Shared design rules. An empty ruleset preserves the original Aqua styling.
export const targets = {
  page: ['Seitenfläche', 'body'],
  background: ['Hintergrund', 'body, .wallpaper'],
  window: ['Fenster', '.window, .aqua-window, .museum-window, .account-window, .device, .safari'],
  toolbar: ['Titelleisten & Navigation', 'header, nav, .toolbar, .titlebar, .aqua-toolbar, .tabnav'],
  panel: ['Inhaltsflächen', 'main, .content, .feed-panel, .model-panel, .account-content, .studio'],
  sidebar: ['Seitenleisten', 'aside, .sidebar, .directory'],
  card: ['Karten', 'article, .post, .post-card, .record, .account-panel, .section-card, .block'],
  heading: ['Überschriften', 'h1, h2, h3, h4'],
  text: ['Fließtext', 'p, li, dd, .description, .post-body'],
  link: ['Links', 'a'],
  button: ['Schaltflächen', 'button, .aqua, .classic-btn'],
  input: ['Eingabefelder', 'input:not([type=checkbox]):not([type=radio]):not([type=range]), select, textarea'],
  dock: ['Dock', '.dock'],
  footer: ['Fußzeilen', 'footer, .footer, .sidebar-footer'],
  stage: ['Modellbühne & iPod-Display', '.stage, .display'],
  custom: ['Eigener CSS-Selektor', '']
};
const color = (label, initial) => ({label, type:'color', initial});
const size = (label, max, initial, min=0) => ({label, type:'number', min, max, initial, unit:'px'});
const choice = (label, values) => ({label, type:'select', values, initial:Object.keys(values)[0]});
export const properties = {
  'color':color('Textfarbe','#223953'), 'background-color':color('Flächenfarbe','#edf7ff'),
  'border-color':color('Rahmenfarbe','#8fb5d0'), 'accent-color':color('Akzentfarbe','#4086be'),
  'font-family':choice('Schrift',{'system-ui':'Systemschrift','Arial, sans-serif':'Arial','Georgia, serif':'Georgia','Verdana, sans-serif':'Verdana','ui-monospace, monospace':'Monospace'}),
  'font-size':size('Schriftgröße',96,16,8), 'line-height':{label:'Zeilenhöhe',type:'number',min:1,max:3,step:0.05,initial:1.5,unit:''},
  'font-weight':choice('Schriftstärke',{'400':'Normal','500':'Medium','600':'Halbfett','700':'Fett','800':'Extrafett'}),
  'text-align':choice('Textausrichtung',{start:'Anfang',center:'Zentriert',end:'Ende',justify:'Blocksatz'}),
  'padding':size('Innenabstand',160,16), 'margin':size('Außenabstand',120,8), 'gap':size('Elementabstand',96,12),
  'border-radius':size('Eckenradius',100,12), 'border-width':size('Rahmenstärke',16,1),
  'border-style':choice('Rahmenstil',{solid:'Durchgezogen',dashed:'Gestrichelt',dotted:'Gepunktet',none:'Kein Rahmen'}),
  'box-shadow':choice('Schatten',{none:'Keiner','0 2px 8px #132d4426':'Dezent','0 8px 24px #132d4440':'Weich','0 16px 48px #132d4460':'Tief'}),
  'max-width':size('Maximale Breite',2560,980,40), 'min-height':size('Mindesthöhe',1200,44),
  'display':choice('Layout',{block:'Block',flex:'Flexbox',grid:'Raster','inline-flex':'Inline-Flexbox'}),
  'flex-direction':choice('Flex-Richtung',{row:'Zeile',column:'Spalte'}),
  'justify-content':choice('Verteilung',{start:'Anfang',center:'Zentriert',end:'Ende','space-between':'Gleichmäßig verteilen'}),
  'align-items':choice('Ausrichtung',{stretch:'Strecken',start:'Anfang',center:'Zentriert',end:'Ende'}),
  'grid-template-columns':choice('Rasterspalten',{'minmax(0, 1fr)':'Eine','repeat(2, minmax(0, 1fr))':'Zwei','repeat(3, minmax(0, 1fr))':'Drei','repeat(4, minmax(0, 1fr))':'Vier'})
};
export const viewports = {all:'Alle Größen', mobile:'Smartphone · bis 600 px', tablet:'Tablet · 601–1023 px', desktop:'Desktop · ab 1024 px'};
const media = {mobile:'(max-width:600px)',tablet:'(min-width:601px) and (max-width:1023px)',desktop:'(min-width:1024px)'};
export const scopes = {all:'Gesamte Website',desktop:'Schreibtisch',community:'Community',forum:'Klassisches Forum',museum:'Museum',account:'Konto',ipod:'iPod',snowos:'SnowOS',updates:'Updates',project:'Eigene Projektseite'};
export function validSelector(value) {
  // Type, class and ID selectors, combinators and comma-separated groups. Never interpolate unvalidated CSS.
  return typeof value==='string' && value.length>0 && value.length<=160 &&
    value.split(',').every(group=>/^(?:[a-z][\w-]*|[.#][a-z_][\w-]*|\*)(?:[.#][a-z_][\w-]*)*(?:(?:\s*[>+~]\s*|\s+)(?:[a-z][\w-]*|[.#][a-z_][\w-]*|\*)(?:[.#][a-z_][\w-]*)*)*$/i.test(group.trim()));
}
export function normalizeDesign(input=[]) {
  if(!Array.isArray(input)||input.length>100) throw Error('Maximal 100 Designregeln sind möglich.');
  return input.map(rule=>{
    if(!rule || !(Object.hasOwn(scopes,rule.scope)||/^tab-[a-z0-9][a-z0-9-]{0,39}$/.test(rule.scope)) ||
      !Object.hasOwn(targets,rule.target)||!Object.hasOwn(viewports,rule.viewport)||
      typeof rule.name!=='string'||rule.name.length>70||typeof rule.enabled!=='boolean'||
      !rule.styles||typeof rule.styles!=='object'||Array.isArray(rule.styles)) throw Error('Ungültige Designregel.');
    if(rule.target==='custom'&&!validSelector(rule.selector)) throw Error('Bitte einen gültigen CSS-Selektor eingeben.');
    const styles={};
    for(const [key,value] of Object.entries(rule.styles)) {
      if(!Object.hasOwn(properties,key)) throw Error('Unbekannte Designeigenschaft.');
      const spec=properties[key];
      const valid=spec.type==='color' ? typeof value==='string' && /^#[a-f0-9]{6}$/i.test(value) :
        spec.type==='number' ? Number.isFinite(value)&&value>=spec.min&&value<=spec.max :
        typeof value==='string'&&Object.hasOwn(spec.values,value);
      if(!valid) throw Error('Ungültiger Wert für '+spec.label+'.');
      styles[key]=value;
    }
    return {name:rule.name, enabled:rule.enabled, scope:rule.scope, target:rule.target, selector:rule.target==='custom'?rule.selector:'', viewport:rule.viewport, styles};
  });
}
export function designCSS(rules, scope) {
  return rules.filter(rule=>rule.enabled&&(rule.scope==='all'||rule.scope===scope||(scope==='desktop'&&rule.scope.startsWith('tab-')))).map(rule=>{
    const selector=rule.target==='custom'?rule.selector:targets[rule.target][1];
    const declarations=Object.entries(rule.styles).map(([k,v])=>k+':'+v+(properties[k].unit||'')+'!important;');
    if(!declarations.length)return '';
    if(Object.hasOwn(rule.styles,'background-color'))declarations.push('background-image:none!important;');
    // Match the specificity of the built-in responsive and Aqua theme selectors.
    const prefix=':root:not(#sd-design-reserved):not(#sd-design-reserved) ';
    const tab=scope==='desktop'&&rule.scope.startsWith('tab-')?'body[data-design-tab="'+rule.scope.slice(4)+'"]':'';
    const css=selector.split(',').map(s=>prefix+(tab?(s.trim()==='body'?tab:tab+' '+s.trim()):s.trim())).join(',')+'{'+declarations.join('')+'}';
    return rule.viewport==='all'?css:'@media '+media[rule.viewport]+'{'+css+'}';
  }).join('\n');
}
export function stylePage(html, config, scope) {
  const css=designCSS(config.designRules||[],scope);
  if (!css||!html) return html;
  const style='<style id="snowdesktop-design">'+css+'</style>';
  return /<\/head>/i.test(html)?html.replace(/<\/head>/i,()=>style+'</head>'):html.replace(/<body\b/i,()=>style+'<body');
}
