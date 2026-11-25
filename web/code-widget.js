import {EditorView,basicSetup} from 'codemirror';
import {html} from '@codemirror/lang-html';
import {css} from '@codemirror/lang-css';
import {javascript} from '@codemirror/lang-javascript';
import {json} from '@codemirror/lang-json';
import {HighlightStyle,syntaxHighlighting} from '@codemirror/language';
import {tags} from '@lezer/highlight';
import {openSearchPanel} from '@codemirror/search';
import * as prettier from 'prettier/standalone';
import * as babel from 'prettier/plugins/babel';
import * as estree from 'prettier/plugins/estree';
import * as htmlPlugin from 'prettier/plugins/html';
import * as postcss from 'prettier/plugins/postcss';
import * as typescript from 'prettier/plugins/typescript';
const readableSyntax=HighlightStyle.define([
 {tag:tags.keyword,color:'var(--code-keyword,#7034a0)'},
 {tag:[tags.string,tags.regexp],color:'var(--code-string,#246738)'},
 {tag:[tags.number,tags.bool,tags.null],color:'var(--code-number,#8b4b16)'},
 {tag:[tags.comment,tags.meta],color:'var(--code-comment,#526577)'},
 {tag:[tags.variableName,tags.propertyName,tags.tagName,tags.attributeName],color:'var(--code-variable,#15538d)'},
 {tag:tags.invalid,color:'var(--code-invalid,#a82020)'}
]);
export function codeWidget(parent,path,value,onchange){
 const ext=path.split('.').pop(),lang=ext==='html'?html():ext==='css'?css():ext==='json'?json():javascript({typescript:ext==='ts'});
 const view=new EditorView({doc:value,parent,extensions:[basicSetup,lang,syntaxHighlighting(readableSyntax),EditorView.lineWrapping,EditorView.contentAttributes.of({'aria-label':'Quellcode '+path}),EditorView.updateListener.of(u=>{if(u.docChanged)onchange(u.state.doc.toString())}),EditorView.theme({'&':{maxHeight:'560px',border:'1px solid var(--code-border,#bdc7d5)',borderRadius:'5px',background:'var(--code-bg,#fff)',color:'var(--code-text,#203048)'},'.cm-scroller':{overflow:'auto',fontFamily:'ui-monospace,monospace',fontSize:'13px'},'.cm-content':{minHeight:'320px',caretColor:'var(--code-text,#203048)'},'.cm-gutters':{background:'var(--code-gutter,#edf1f7)',color:'var(--code-gutter-text,#526577)',borderColor:'var(--code-border,#bdc7d5)'},'.cm-activeLine,.cm-activeLineGutter':{background:'var(--code-active,#e8f2fc)'},'&.cm-focused .cm-selectionBackground,.cm-selectionBackground':{background:'var(--code-selection,#bcd9ff)'},'.cm-cursor':{borderLeftColor:'var(--code-text,#203048)'},'.cm-panels,.cm-tooltip':{background:'var(--code-gutter,#edf1f7)',color:'var(--code-text,#203048)',borderColor:'var(--code-border,#bdc7d5)'}})]});
 return {destroy:()=>view.destroy(),search:()=>openSearchPanel(view),value:()=>view.state.doc.toString(),format:async()=>{if(!['html','css','json','js','mjs','ts'].includes(ext))throw Error('Für diesen Dateityp bitte manuell formatieren.');const next=await prettier.format(view.state.doc.toString(),{parser:{html:'html',css:'css',json:'json',js:'babel',mjs:'babel',ts:'typescript'}[ext],plugins:[babel,estree,htmlPlugin,postcss,typescript],tabWidth:2,singleQuote:true});view.dispatch({changes:{from:0,to:view.state.doc.length,insert:next}})}};
}
