// Only loaded in authenticated draft previews. Messages never authorize actions.
const codeFrame=document.getElementById('codeSiteFrame');
addEventListener('message',event=>{if(codeFrame&&event.source===codeFrame.contentWindow&&event.data?.snowDiagnostic)parent.postMessage(event.data,location.origin)});
if(!codeFrame){
 let count=0;const send=(kind,data)=>{if(count++<150)parent.postMessage({snowDiagnostic:true,kind,data},location.origin)};
 for(const level of ['log','warn','error']){const original=console[level];console[level]=(...args)=>{original.apply(console,args);send(level,args.map(String).join(' ').slice(0,2000))}}
 addEventListener('error',e=>send('error',e.message+' · '+(e.filename||'').split('?')[0]+':'+e.lineno));
 addEventListener('unhandledrejection',e=>send('error',String(e.reason)));
 addEventListener('load',()=>setTimeout(()=>{const n=performance.getEntriesByType('navigation')[0];send('performance',{dom:Math.round(n?.domContentLoadedEventEnd||0),load:Math.round(n?.loadEventEnd||0),resources:performance.getEntriesByType('resource').map(r=>({name:r.name.split('?')[0],ms:Math.round(r.duration),bytes:r.transferSize})).slice(0,50)});},150));
}
