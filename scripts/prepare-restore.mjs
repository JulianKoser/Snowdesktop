import fs from 'node:fs';
import {zipSync,strToU8} from 'fflate';
import {normalizeConfig} from '../web/model.js';
const history=fs.readFileSync('backup/history.ndjson','utf8').split('\n').filter(Boolean).map(JSON.parse);
const ids=new Set(history.map(v=>v.revision));for(const file of ['published','draft']){const v=JSON.parse(fs.readFileSync('backup/'+file+'.json'));if(!ids.has(v.revision)){history.push(v);ids.add(v.revision)}}
let recoveredPhoto;for(const v of history)for(const m of v.config.media||[])if(m.name==='IMG_2450.png')recoveredPhoto=m;
const latest=Math.max(...history.map(v=>v.revision));
function upgrade(config){const c=normalizeConfig(config);if(recoveredPhoto&&!c.media.some(m=>m.id===recoveredPhoto.id))c.media.push(recoveredPhoto);c.appearance.animateStars=false;c.identity.footerNote='SNOWDESKTOP · AQUA 10.6';
 // Preserve all user-authored HTML and replace only the broken third-party feed adapter.
 for(const tab of c.tabs){if(tab.kind==='html'&&tab.body.includes('api.rss2json.com')){
  tab.body=tab.body.replace('async function fetchFeed(source) {',`async function requestFeed(feed){const id=Date.now().toString(36)+Math.random().toString(36).slice(2);return new Promise((resolve,reject)=>{const receive=e=>{if(e.source!==parent||e.data?.type!=='snow-feed-result'||e.data.id!==id)return;clearTimeout(timer);removeEventListener('message',receive);resolve(e.data.data)};const timer=setTimeout(()=>{removeEventListener('message',receive);reject(Error('Zeitüberschreitung'))},15000);addEventListener('message',receive);parent.postMessage({type:'snow-feed',id,feed},'*')})}\nasync function fetchFeed(source) {`);
  tab.body=tab.body.replace(/const response = await fetch\(endpoint,[\s\S]*?const data = await response\.json\(\);/,"const data = await requestFeed(source.feed);");
 }
 if(tab.id==='about'&&recoveredPhoto){tab.image='media:'+recoveredPhoto.id;tab.imageAlt='Julian Köser';}
 if(tab.id==='about')tab.body=tab.body.replace(/<img\s+class="founder-photo"[\s\S]*?>/, '<img class="founder-photo" src="https://invalid.example/missing-profile" alt="Profilfoto fehlt – im Editor unter Seitenbild ergänzen" hidden>');
 }
 const newsroom=c.tabs.find(t=>t.kind==='html'&&t.title==='Newsroom')||c.tabs.find(t=>t.title==='Newsroom');
 const links=c.tabs.find(t=>t.id==='discover');if(links)links.title='Quellen';if(links&&!links.links?.some(l=>l.url.includes('apple.com/de/newsroom')))links.links.push({title:'Apple Newsroom',url:'https://www.apple.com/de/newsroom/',newTab:true});
 c.banner={enabled:true,text:'Newsroom · Nachrichten und Quellen entdecken',url:'#'+(newsroom?.id||'discover'),tone:'info',dismissible:true,start:'',end:''};
 return normalizeConfig(c);
}
const published=JSON.parse(fs.readFileSync('backup/published.json'));const draft=JSON.parse(fs.readFileSync('backup/draft.json'));
history.push({...published,revision:latest+1,kind:'publish',createdAt:new Date().toISOString(),config:upgrade(published.config)});
if(JSON.stringify(published.config)!==JSON.stringify(draft.config))history.push({...draft,revision:latest+2,kind:'draft',createdAt:new Date().toISOString(),config:upgrade(draft.config)});
fs.mkdirSync('.sites-runtime',{recursive:true});
fs.writeFileSync('.sites-runtime/import.ndjson',history.map(v=>JSON.stringify({row:v})).join('\n')+'\n'+JSON.stringify({team:JSON.parse(fs.readFileSync('backup/team.json')),operations:JSON.parse(fs.readFileSync('backup/operations.json'))})+'\n');
console.log('Prepared '+history.length+' versions, including recovered profile photo.');
