import {CORE_TRANSLATIONS} from './translations-core.js';
import {ABOUT_TRANSLATIONS} from './translations-about.js';
import {UI_TRANSLATIONS} from './translations-ui.js';

export const TRANSLATION_LANGUAGES=['en','fr','es','it','pt','nl','pl','tr','ru','ja','ko','zh','ar'];
export const normalizeText=value=>String(value??'').replace(/\s+/gu,' ').trim();
const catalogs=new Map();
const compiled=new Map();
export function dictionary(language){
  if(catalogs.has(language))return catalogs.get(language);
  const index=TRANSLATION_LANGUAGES.indexOf(language),result={};
  if(index>=0)for(const row of [...ABOUT_TRANSLATIONS,...UI_TRANSLATIONS])result[normalizeText(row[0])]=row[index+1];
  const coreIndex = ['de','en','th','ja','ko'].indexOf(language);
  if (coreIndex > 0) for (const row of CORE_TRANSLATIONS) result[normalizeText(row[0])] = row[coreIndex];
  catalogs.set(language,result);return result;
}
export function translateText(value,language){
  if(typeof value!=='string'||language==='de')return value;
  const clean=normalizeText(value),catalog=dictionary(language);
  if(Object.hasOwn(catalog,clean))return value.replace(/\S[\s\S]*\S|\S/u,()=>catalog[clean]);
  // Labels containing counts or dates use placeholders rather than translated code.
  if (!compiled.has(language)) compiled.set(language, compilePatterns(catalog));
  const themed = matchPatterns(clean, catalog, compiled.get(language));
  return themed ?? value;
}
function compilePatterns(catalog) {
  return Object.entries(catalog).filter(([key])=>key.includes('{'))
    .sort(([a],[b])=>b.length-a.length).map(([key,value])=>{
      const names = [];
      const source = key.split(/(\{\w+\})/u).map(part => {
        if (/^\{\w+\}$/u.test(part)) {names.push(part.slice(1,-1)); return '(.+?)';}
        return part.replace(/[.*+?^${}()|[\]\\]/gu,'\\$&');
      }).join('');
      return {pattern:new RegExp('^'+source+'$','u'),value,names};
    });
}
function matchPatterns(clean, catalog, patterns) {
  for (const {pattern,value,names} of patterns) {
    const match = clean.match(pattern);
    if (match) return value.replace(/\{(\w+)\}/gu,(_,key)=>{
      const part=match[names.indexOf(key)+1] ?? '';
      return key !== 'reason' && Object.hasOwn(catalog,part) ? catalog[part] : part;
    });
  }
  return null;
}

// Runs in embedded HTML and the forum. Only visible copy/labels are touched.
// URLs, scripts, CSS, user input, usernames and original community posts stay intact.
export function installLocalization(catalog,language){
  const normal=value=>String(value??'').replace(/\s+/gu,' ').trim();
  const patterns=Object.entries(catalog).filter(([key])=>key.includes('{')).map(([key,value])=>{
    const names=[];const source=key.split(/(\{\w+\})/u).map(part=>{
      if(/^\{\w+\}$/u.test(part)){names.push(part.slice(1,-1));return '(.+?)'}
      return part.replace(/[.*+?^${}()|[\]\\]/gu,'\\$&');
    }).join('');return {pattern:new RegExp('^'+source+'$','u'),value,names};
  });
  const text=value=>{const clean=normal(value);if(Object.hasOwn(catalog,clean))return value.replace(/\S[\s\S]*\S|\S/u,()=>catalog[clean]);for(const p of patterns){const m=clean.match(p.pattern);if(m)return p.value.replace(/\{(\w+)\}/gu,(_,key)=>{const part=m[p.names.indexOf(key)+1]??'';return key==='reason'?part:(catalog[normal(part)]||part)})}return value};
  const excluded='script,style,code,pre,textarea,[contenteditable="true"],[translate="no"],.notranslate,.thread-title,.body,.tags,.meta button,.question h2,.report strong,.report p,.cm-content,.cm-gutters,.track-copy strong,#accountName,#accountId';
  const attributes=['title','alt','placeholder','aria-label','aria-description','aria-valuetext'];
  function visit(node){
    if(node.nodeType===3){if(node.parentElement?.closest(excluded))return;const next=text(node.nodeValue);if(next!==node.nodeValue)node.nodeValue=next;return}
    if(node.nodeType!==1&&node.nodeType!==9)return;
    if(node.nodeType===1){if(node.closest(excluded))return;for(const key of attributes){const value=node.getAttribute(key);if(value){const next=text(value);if(next!==value)node.setAttribute(key,next)}}}
    if(node.nodeType===1&&node.tagName==='A'){
      const href=node.getAttribute('href');
      if(href&&/^\/(?:forum(?:[/?#]|$)|functions\/)/u.test(href)){
        const url=new URL(href,location.href);url.searchParams.set('lang',language);node.setAttribute('href',url.pathname+url.search+url.hash);
      }
    }
    for(const child of node.childNodes)visit(child);
  }
  document.documentElement.lang=language;document.documentElement.dir=language==='ar'?'rtl':'ltr';
  // Dialog strings and API errors are translated before display too.
  for (const name of ['confirm','prompt','alert']) {
    if (typeof window[name] !== 'function') continue;
    const original=window[name].bind(window);
    window[name]=(message,...args)=>original(text(String(message)),...args);
  }
  window.snowTranslate=text;
  function start(){
    visit(document.documentElement);
    const observer=new MutationObserver(records=>{observer.disconnect();for(const record of records){if(record.type==='childList')for(const added of record.addedNodes)visit(added);else if(record.type==='characterData')visit(record.target);else visit(record.target)}observer.observe(document.body,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:attributes})});
    observer.observe(document.body,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:attributes});
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start,{once:true});else start();
}
