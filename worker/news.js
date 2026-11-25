import {safeNewsURL} from '../web/model.js';
const cache=new Map(),inflight=new Map();
const TTL=60000;
const appleTopic=/\b(apple|iphone|ipad|ipod|imac|mac|macbook|macos|ios|ipados|watchos|tvos|visionos|airpods|airtag|homepod|siri|icloud|carplay|magsafe|cupertino|tim cook|wwdc|app store|testflight|facetime|imessage|safari|vision pro)\b/i;
const decode=s=>s.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g,'$1').replace(/<[^>]*>/g,'').replace(/&#(x[0-9a-f]+|[0-9]+);/gi,(_,v)=>{const n=v[0].toLowerCase()==='x'?parseInt(v.slice(1),16):Number(v);return n>0&&n<=0x10ffff?String.fromCodePoint(n):''}).replace(/&amp;/g,'&').replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&apos;|&#39;/g,"'").trim();
const safeUrl=v=>{try{const u=new URL(v);return u.protocol==='https:'?u.href:''}catch{return ''}};
async function loadFeed(source){
 const key=source.id+'|'+source.name+'|'+source.feed;const old=cache.get(key);if(old&&old.expires>Date.now())return old.data;
 try{
  let target=source.feed,response;const signal=AbortSignal.timeout(8000);for(let hop=0;hop<4;hop++){if(!safeNewsURL(target))throw Error('Ungültige Feed-Adresse');response=await fetch(target,{signal,redirect:'manual',headers:{Accept:'application/rss+xml, application/atom+xml, text/xml'}});if(response.status>=300&&response.status<400){target=new URL(response.headers.get('Location'),target).href;await response.body?.cancel();if(hop===3)throw Error('Zu viele Weiterleitungen');continue}break;}
  if(!response.ok||!response.body)throw Error('Quelle nicht erreichbar');
  const reader=response.body.getReader(),chunks=[];let size=0;
  while(true){const {value,done}=await reader.read();if(done)break;size+=value.length;if(size>2000000){await reader.cancel();throw Error('Feed zu groß')}chunks.push(value)}
  const bytes=new Uint8Array(size);let at=0;for(const chunk of chunks){bytes.set(chunk,at);at+=chunk.length}const xml=new TextDecoder().decode(bytes);
  const items=[...xml.matchAll(/<(?:item|entry)\b[^>]*>([\s\S]*?)<\/(?:item|entry)>/gi)].slice(0,40).map(m=>{
   const s=m[1],tag=k=>decode(s.match(new RegExp('<'+k+'(?:\\s[^>]*)?>([\\s\\S]*?)<\\/'+k+'>','i'))?.[1]||'');
   const link=safeUrl(tag('link')||s.match(/<link\b[^>]*href=["']([^"']+)/i)?.[1]||'');
   const title=tag('title');const pubDate=tag('pubDate')||tag('published')||tag('updated');
   return {title,link,pubDate,source:source.name,sourceId:source.id,thumbnail:'',apple:(new URL(source.feed).hostname==='www.apple.com')||appleTopic.test(title)};
  }).filter(i=>i.title&&i.link&&i.apple).map(({apple,...item})=>item).slice(0,12);
  if(!items.length)throw Error('Keine Apple-Meldungen');
  const data={status:'ok',items,checkedAt:new Date().toISOString()};if(cache.size>100)cache.clear();cache.set(key,{expires:Date.now()+TTL,data});return data;
 }catch{
  const data={status:'unavailable',items:[],checkedAt:new Date().toISOString(),error:'Quelle vorübergehend nicht erreichbar.'};if(cache.size>=100)cache.clear();cache.set(key,{expires:Date.now()+10000,data});return data;
 }
}
async function readFeed(source){
 const key=source.id+'|'+source.name+'|'+source.feed,old=cache.get(key);if(old&&old.expires>Date.now())return old.data;
 if(inflight.has(key))return inflight.get(key);
 const task=loadFeed(source).finally(()=>inflight.delete(key));inflight.set(key,task);return task;
}
export async function newsRoute(req,settings){
 const url=new URL(req.url);if(url.pathname!=='/api/news')return null;
 const json=(v,status=200)=>new Response(JSON.stringify(v),{status,headers:{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}});
 if(req.method!=='GET')return json({error:'GET erforderlich'},405);
 const channel=url.searchParams.get('channel')==='newsroom'?'newsroom':'banner';
 const on=channel==='newsroom'?settings.roomEnabled:settings.bannerEnabled;
 const sources=on?settings.sources.filter(s=>s.enabled&&s[channel==='newsroom'?'newsroom':'banner']&&s.feed):[];
 const feed=url.searchParams.get('feed');
 if(feed){const source=sources.find(s=>s.feed===feed);if(!source)return json({error:'Nur Apple-Newsquellen sind zugelassen'},400);const data=await readFeed(source);return json(data,data.status==='ok'?200:502)}
 const results=await Promise.all(sources.map(readFeed));const seen=new Set();
 const items=results.flatMap(r=>r.items).sort((a,b)=>(Date.parse(b.pubDate)||0)-(Date.parse(a.pubDate)||0)).filter(i=>{if(seen.has(i.link))return false;seen.add(i.link);return true}).slice(0,40);
 return json({status:items.length?'ok':'unavailable',items,checkedAt:new Date().toISOString(),sources:sources.map((s,i)=>({name:s.name,status:results[i].status}))},items.length?200:502);
}
