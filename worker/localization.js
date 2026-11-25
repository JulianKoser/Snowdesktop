import {parse,serialize} from 'parse5';
import {dictionary,translateText,installLocalization} from '../web/localization.js';
import {LANGUAGES} from '../web/model.js';

import {automaticLanguage, languageCookie} from '../web/language-choice.js';

// MARK: Country-aware language defaults; no IP address is stored or exposed.
const COUNTRY_LANGUAGES={
  DE:['de'],AT:['de'],LI:['de'],CH:['de','fr','it'],LU:['fr','de'],
  GB:['en'],IE:['en'],US:['en'],CA:['en','fr'],AU:['en'],NZ:['en'],MT:['en'],ZA:['en'],IN:['en'],PK:['en'],NG:['en'],GH:['en'],KE:['en'],UG:['en'],TZ:['en'],ZW:['en'],BW:['en'],NA:['en'],ZM:['en'],MW:['en'],JM:['en'],TT:['en'],BS:['en'],BB:['en'],BZ:['en'],GY:['en'],FJ:['en'],PG:['en'],PH:['en'],
  FR:['fr'],MC:['fr'],BE:['nl','fr','de'],
  ES:['es'],MX:['es'],AR:['es'],BO:['es'],CL:['es'],CO:['es'],CR:['es'],CU:['es'],DO:['es'],EC:['es'],GT:['es'],HN:['es'],NI:['es'],PA:['es'],PE:['es'],PR:['es'],PY:['es'],SV:['es'],UY:['es'],VE:['es'],
  IT:['it'],SM:['it'],VA:['it'],
  PT:['pt'],BR:['pt'],AO:['pt'],CV:['pt'],GW:['pt'],MZ:['pt'],ST:['pt'],TL:['pt'],
  NL:['nl'],SR:['nl'],PL:['pl'],TR:['tr'],RU:['ru'],BY:['ru'],KZ:['ru'],KG:['ru'],TH:['th'],JP:['ja'],KR:['ko'],KP:['ko'],
  CN:['zh'],TW:['zh'],HK:['zh'],MO:['zh'],SG:['en','zh'],
  AE:['ar'],SA:['ar'],EG:['ar'],IQ:['ar'],JO:['ar'],KW:['ar'],LB:['ar'],LY:['ar'],MA:['ar','fr'],OM:['ar'],QA:['ar'],SY:['ar'],TN:['ar','fr'],YE:['ar'],BH:['ar'],DZ:['ar','fr'],SD:['ar'],PS:['ar']
};
export function visitorLocale(req){
  const raw=String(req.cf?.country || req.headers.get('cf-ipcountry') || (new URL(req.url).hostname.endsWith('.vercel.app') && req.headers.get('x-vercel-ip-country')) || '').toUpperCase();
  const country=/^[A-Z]{2}$/.test(raw)?raw:null;
  return {country,languages:country&&COUNTRY_LANGUAGES[country]?[...COUNTRY_LANGUAGES[country]]:[]};
}

export function selectedLanguage(req) {
  const explicit = new URL(req.url).searchParams.get('lang');
  if (Object.hasOwn(LANGUAGES, explicit)) return explicit;
  const saved = languageCookie(req.headers.get('cookie') || '');
  if (explicit !== 'auto' && saved) return saved;
  const browser = (req.headers.get('accept-language') || '').split(',')
    .map(segment => {
      const [language, ...parameters] = segment.trim().split(';');
      const weight = parameters.map(x => x.trim()).find(x => x.startsWith('q='));
      return {language, weight: weight ? Number(weight.slice(2)) : 1};
    }).filter(item => item.weight > 0 && item.weight <= 1)
    .sort((a,b) => b.weight - a.weight).map(item => item.language);
  return automaticLanguage({enabled:Object.keys(LANGUAGES), country:visitorLocale(req).languages, browser});
}
export function localizedHTML(source,language,{inline=false}={}){
  if(language==='de')return source;
  const document=parse(source);
  const excluded=new Set(['script','style','code','pre','textarea']);
  const attributeNames=new Set(['title','alt','placeholder','aria-label','aria-description','aria-valuetext']);
  function visit(node,skip=false){
    const attrs=node.attrs||[];
    skip=skip||excluded.has(node.tagName)||attrs.some(a=>a.name==='translate'&&a.value==='no');
    if(node.nodeName==='#text'&&!skip)node.value=translateText(node.value,language);
    if(!skip)for(const attr of attrs)if(attributeNames.has(attr.name))attr.value=translateText(attr.value,language);
    if(node.tagName==='html')for(const [name,value]of [['lang',language],['dir',language==='ar'?'rtl':'ltr']]){const attr=attrs.find(a=>a.name===name);if(attr)attr.value=value;else attrs.push({name,value})}
    for(const child of node.childNodes||[])visit(child,skip);
  }
  visit(document);
  const script=inline?'<script>'+localizationScript(language).replace(/<\/script/giu,'<\\/script')+'</script>':'<script src="/localize.js?lang='+language+'" defer></script>';
  return serialize(document).replace('</head>',()=>script+'</head>');
}
export function localizationScript(language){
  return '('+installLocalization.toString()+')('+JSON.stringify(dictionary(language)).replace(/</gu,'\\u003c')+','+JSON.stringify(language)+');';
}
