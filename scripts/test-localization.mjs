import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {parse} from 'parse5';
import {localDB} from './local-db.mjs';
import {DEFAULT_CONFIG,normalizeConfig} from '../web/model.js';
import {ABOUT_TRANSLATIONS} from '../web/translations-about.js';
import {UI_TRANSLATIONS} from '../web/translations-ui.js';
import {TRANSLATION_LANGUAGES,translateText,dictionary,installLocalization} from '../web/localization.js';
import {localizedHTML} from '../worker/localization.js';

for(const row of [...ABOUT_TRANSLATIONS,...UI_TRANSLATIONS]){
  assert.equal(row.length,14,row[0]);
  assert.ok(row.every(value=>typeof value==='string'&&value.trim()),row[0]);
}
const source='<html lang="de"><head><style>.x:after{content:"Über mich"}</style></head><body><h1>Über mich</h1><p>'+ABOUT_TRANSLATIONS[4][0].replaceAll(' ','\n  ')+'</p><img src="/unchanged.jpg" alt="Profilbild von Leon Heß"><input placeholder="Was möchtest du lösen?"><p translate="no">Über mich</p><script>const original="Über mich";</script></body></html>';
for(const language of TRANSLATION_LANGUAGES){
  const html=localizedHTML(source,language);
  assert.ok(html.includes(translateText('Über mich',language)),language);
  assert.ok(html.includes(ABOUT_TRANSLATIONS[4][TRANSLATION_LANGUAGES.indexOf(language)+1]),language+' biography');
  assert.ok(html.includes('src="/unchanged.jpg"'));
  assert.ok(html.includes('const original="Über mich";'));
  assert.ok(html.includes('content:"Über mich"'));
  assert.ok(html.includes('translate="no">Über mich'));
  assert.ok(html.includes('/localize.js?lang='+language));
}
assert.equal(translateText('Beitrag: 10 bis 20000 Zeichen erforderlich.','en'),'Post: 10 to 20000 characters required.');
assert.equal(translateText('5 Fragen · 3 gelöst','it'),'5 domande · 3 risolte');
assert.equal(translateText('3 aktuelle Apple-Meldungen · Letzte Prüfung: 12:34','fr'),'3 actualités Apple · Dernière vérification : 12:34');
assert.equal(localizedHTML(source,'de'),source);

const {default:worker}=await import('data:text/javascript;base64,'+fs.readFileSync('dist/server/index.js').toString('base64'));
const env={DB:localDB()};
const config=normalizeConfig(structuredClone(DEFAULT_CONFIG));
config.tabs.find(tab=>tab.id==='about').kind='html';config.tabs.find(tab=>tab.id==='about').body=source;
await env.DB.prepare('INSERT INTO site_versions(revision,kind,document,created_at,author_id) VALUES(?,?,?,?,?)').bind(1,'publish',JSON.stringify(config),new Date().toISOString(),'test').run();
for(const language of TRANSLATION_LANGUAGES){
  const response=await worker.fetch(new Request('https://example.test/functions/about?lang='+language),env);
  assert.equal(response.status,200);const body=await response.text();
  assert.ok(body.includes('lang="'+language+'"'));
  assert.ok(body.includes(translateText('Über mich',language)));
  const ast=parse(body);const scripts=[];
  const collect=node=>{if(node.tagName==='script'&&node.childNodes?.some(c=>c.value?.includes('MutationObserver')))scripts.push(node.childNodes.map(c=>c.value||'').join(''));for(const child of node.childNodes||[])collect(child)};collect(ast);
  assert.equal(scripts.length,1);
  const context={window:{confirm:()=>true},document:{documentElement:{},readyState:'loading',addEventListener(){}},MutationObserver:class{}};
  vm.createContext(context);vm.runInContext(scripts[0],context);
  assert.equal(context.window.snowTranslate('4 Antworten'),translateText('4 Antworten',language));
  assert.ok(!response.headers.get('content-security-policy').includes('allow-same-origin'));
  const forum=await (await worker.fetch(new Request('https://example.test/forum/classic?lang='+language),env)).text();
  assert.ok(forum.includes(translateText('Zusammen geht’s leichter.',language)),language+' forum');
  const script=await (await worker.fetch(new Request('https://example.test/localize.js?lang='+language),env)).text();
  assert.ok(script.includes('MutationObserver'));
}
const invalid=await (await worker.fetch(new Request('https://example.test/forum/classic?lang=%22%3E%3Cscript%3E'),env)).text();
assert.ok(!invalid.includes('/localize.js?lang='));
console.log('Passed: all 13 language catalogs, full biography paragraphs, dynamic count/status labels, localized iframe/forum routes, input labels, script/style/URL protection, unchanged German and sandbox preservation.');
