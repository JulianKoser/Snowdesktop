// MARK: PostgreSQL compatibility for the reviewed SQLite queries in worker/.
// This is a portability adapter, not a general SQL parser. Never accept SQL from visitors.
export function postgresSQL(source,args=[]){
 let sql=source.trim().replace(/;$/,'');
 const ignore=/^INSERT OR IGNORE\b/i.test(sql),replace=/^INSERT OR REPLACE INTO forum_reports\b/i.test(sql);
 sql=sql.replace(/^INSERT OR (IGNORE|REPLACE) /i,'INSERT ')
  .replace(/([\w.]+)\s*=\s*\?\s+COLLATE NOCASE/gi,'lower($1)=lower(?)')
  .replace(/json_extract\(document,'\$\.id'\)/g,"(document::jsonb->>'id')")
  .replace(/instr\(detail,\?\)/g,'strpos(detail,?)')
  .replace(/SET count=count\+1 RETURNING count/g,'SET count=auth_limits.count+1 RETURNING count');
 let output='',index=0,quote=null;
 for(let i=0;i<sql.length;i++){
  const c=sql[i];
  if(quote){output+=(quote==='`'&&c==='`'?'"':c);if(c===quote){if(sql[i+1]===quote){output+=sql[++i]}else quote=null}continue;}
  if(c==="'"||c==='"'){quote=c;output+=c;continue;}
  if(c==='?'){output+='$'+(++index)+(typeof args[index-1]==='number'?(Number.isSafeInteger(args[index-1])?'::bigint':'::double precision'):'');continue;}
  if(c==='`'){output+='"';quote='`';continue;}
  const like=sql.slice(i).match(/^LIKE\b/i);
  if(like&&(i===0||!/\w/.test(sql[i-1]))){output+='ILIKE';i+=3;continue;}
  output+=c;
 }
 if(quote)throw Error('Unterminated SQL literal');
 if(ignore){const at=output.search(/\sRETURNING\s/i);output=at<0?output+' ON CONFLICT DO NOTHING':output.slice(0,at)+' ON CONFLICT DO NOTHING'+output.slice(at);}
 if(replace)output+=' ON CONFLICT (post_id,user_id) DO UPDATE SET reason=excluded.reason,created_at=excluded.created_at';
 if(/\bCOLLATE NOCASE\b|INSERT OR |\bjson_extract\(|\binstr\(/i.test(output))throw Error('Unsupported SQLite construct');
 return output;
}
function normalizeRows(rows){return rows.map(row=>Object.fromEntries(Object.entries(row).map(([key,value])=>{
 // Millisecond timestamps, counters and COUNT(*) must remain numeric as in D1.
 if(typeof value==='bigint'){const n=Number(value);if(!Number.isSafeInteger(n))throw Error('Unsafe integer');return [key,n]}
 return [key,value];
})));}
export function postgresDB(execute,transaction){
 const statement=(sql,args=[])=>({
  sql:postgresSQL(sql,args),args,
  bind(...values){return statement(sql,values)},
  async first(){return (await this.all()).results[0]||null},
  async all(){const r=await execute(this.sql,this.args);return {results:normalizeRows(r.rows)}},
  async run(){const r=await execute(this.sql,this.args);return {meta:{changes:r.rowCount??r.affectedRows??0}}},
 });
 return {prepare:statement,async batch(statements){const results=await transaction(statements.map(s=>({sql:s.sql,args:s.args})));return results.map(r=>({results:normalizeRows(r.rows||[]),meta:{changes:r.rowCount??r.affectedRows??0}}));}};
}
