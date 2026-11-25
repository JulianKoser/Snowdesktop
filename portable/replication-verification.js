import {replicatedTables,replicationManifest} from './replication-schema.js';
// Counts are diagnostic, not a claim of an atomic cross-database snapshot.
export async function replicationCounts(source,target){
 const statements=replicatedTables.map(table=>`SELECT COUNT(*) AS n FROM "${table}"${table==='auth_domains'?' WHERE verified_at IS NOT NULL':''}`);
 const [left,right]=await Promise.all([source.batch(statements.map(sql=>source.prepare(sql))),target.batch(statements.map(sql=>target.prepare(sql)))]);
 return replicatedTables.map((table,i)=>({table,work:left[i].results[0].n,neon:right[i].results[0].n,equal:left[i].results[0].n===right[i].results[0].n}));
}
// Compare security-sensitive records with a stable field order; never return their values.
export async function verifyAccountRecords(source,target){
 const result=[];
 for(const table of ['auth_users','auth_credentials','auth_policy','auth_domains','account_settings']){
  const m=replicationManifest[table],where=table==='auth_domains'?' WHERE verified_at IS NOT NULL':'';
  const columns=m.columns.filter(x=>!['token_hash','expires'].includes(x));
  const sql=`SELECT ${columns.map(x=>'"'+x+'"').join(',')} FROM "${table}"${where} ORDER BY ${m.keys.map(x=>'"'+x+'"').join(',')} LIMIT 5001`;
  const [a,b]=await Promise.all([source.prepare(sql).all(),target.prepare(sql).all()]);
  if(a.results.length>5000||b.results.length>5000)throw Error('Account verification requires pagination');
  const canonical=rows=>JSON.stringify(rows.map(row=>columns.map(c=>row[c])));
  result.push({table,equal:canonical(a.results)===canonical(b.results),work:a.results.length,neon:b.results.length});
 }
 return result;
}
