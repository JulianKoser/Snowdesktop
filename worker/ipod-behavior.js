// MARK: Behavior code runs in a dedicated worker, never in the device DOM.
export function behaviorWorker(code=''){
 return `"use strict";
const send=postMessage.bind(self),listen=addEventListener.bind(self);
const callbacks=new Map(),menus=[];
const command=(type,value)=>send({type,value});
const api=Object.freeze({
 addMenu(title,fn){if(menus.length>=20||typeof fn!=='function')return;const id=menus.push(fn)-1;send({type:'menu',id,title:String(title).slice(0,60)})},
 on(name,fn){if(typeof fn==='function')callbacks.set(String(name),fn)},
 play:n=>command('play',n),pause:()=>command('pause'),next:()=>command('next'),previous:()=>command('previous'),
 setVolume:n=>command('volume',n),setShuffle:b=>command('shuffle',b),message:t=>command('message',String(t).slice(0,300))
});
listen('message',e=>{try{const d=e.data;if(d.type==='ping')return send({type:'pong'});if(d.type==='menu')menus[d.id]?.();if(d.type==='event')callbacks.get(d.name)?.(Object.freeze(d.state));}catch(e){send({type:'error',message:String(e.message).slice(0,200)})}});
try{${code}\n}catch(e){send({type:'error',message:String(e.message).slice(0,200)})}
send({type:'ready'});`;
}
export function behaviorProject(config){return {enabled:true,files:[{path:'index.html',content:'<script src="./functions.js"></script>'},{path:'functions.js',content:behaviorWorker(config.ipodBehavior?.code||'')}]}}
