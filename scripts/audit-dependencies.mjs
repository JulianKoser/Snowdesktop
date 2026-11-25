import {spawnSync} from 'node:child_process';import fs from 'node:fs';
const binary=process.env.SITES_PNPM_BIN;
const args=binary?[binary,'audit','--json']:['audit','--json'];
const r=spawnSync(binary?process.execPath:'pnpm',args,{encoding:'utf8',timeout:120000});
let report;try{const data=JSON.parse(r.stdout);if(!data.metadata?.vulnerabilities)throw Error(data.error?.message||'Audit service unavailable');const v=data.metadata.vulnerabilities,total=Object.values(v).reduce((a,b)=>a+b,0);report={checkedAt:new Date().toISOString(),status:total?total+' bekannte Hinweise gefunden':'Keine bekannten Schwachstellen im Paket-Audit gefunden',vulnerabilities:v,scope:'Installierte npm-Abhängigkeiten; kein Nachweis vollständiger Anwendungssicherheit.'};fs.writeFileSync('docs/dependency-audit.json',JSON.stringify(report,null,2));console.log(report.status);if(v.high||v.critical)process.exitCode=1}catch(e){console.error('Dependency audit not verified: '+e.message);process.exitCode=2}
