import {parseFragment,serialize} from 'parse5';
import {DEFAULT_ACCOUNT_HTML} from '../web/model.js';

const controls=new Map([
  ['snow:login','<button type="button" id="login" class="primary">Mit Passkey anmelden</button>'],
  ['snow:related-login','<button type="button" id="relatedLogin" hidden>Vorhandenen Work-Passkey verwenden</button>'],
  ['snow:register','<button type="button" id="register">Passkey erstellen</button>'],
]);
const elements=new Set(['section','div','h2','h3','h4','p','span','strong','em','small','ul','ol','li','br','hr']);
const containers=new Set(['section','div']);

export function renderAccountHTML(source){
  const fragment=parseFragment(source?.trim()?source:DEFAULT_ACCOUNT_HTML);
  const found=new Set();
  function visit(parent,depth=0){
    if(depth>40)throw Error('Das Anmelde-HTML darf bis zu 40 Ebenen enthalten.');
    for(const [index,node] of parent.childNodes.entries()){
      if(node.nodeName==='#text')continue;
      if(node.nodeName==='#comment'){
        const slot=node.data.trim();
        if(!controls.has(slot))continue;
        if(found.has(slot)||(parent!==fragment&&!containers.has(parent.tagName)))throw Error('Jeder Passkey-Platzhalter gehört genau einmal direkt in den HTML-Bereich, eine section oder ein div.');
        found.add(slot);
        const control=parseFragment(controls.get(slot)).childNodes[0];
        control.parentNode=parent;
        parent.childNodes[index]=control;
        continue;
      }
      if(!elements.has(node.tagName)||node.namespaceURI!=='http://www.w3.org/1999/xhtml'||node.attrs.some(attribute=>attribute.name!=='class'||attribute.namespace))throw Error('Das Anmelde-HTML erlaubt Überschriften, Text, Listen und Container mit CSS-Klassen.');
      visit(node,depth+1);
    }
  }
  visit(fragment);
  if(found.size!==controls.size)throw Error('Bitte alle drei Passkey-Platzhalter im HTML behalten.');
  return serialize(fragment);
}
