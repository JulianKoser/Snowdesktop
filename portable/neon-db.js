import {neon,types} from '@neondatabase/serverless';
import {postgresDB} from './postgres-db.js';
// Preserve the numeric API used by the original database without silent precision loss.
types.setTypeParser(20,value=>{const number=Number(value);if(!Number.isSafeInteger(number))throw Error('Database integer exceeds JavaScript precision');return number});
export function neonDB(connectionString){
 const url=new URL(connectionString);
 if(!['postgres:','postgresql:'].includes(url.protocol)||!url.hostname.endsWith('.neon.tech'))throw Error('Expected a Neon PostgreSQL connection');
 const sql=neon(connectionString,{fullResults:true});
 return postgresDB((query,args)=>sql.query(query,args),async statements=>{
  for(let attempt=0;;attempt++)try{
   return await sql.transaction(statements.map(s=>sql.query(s.sql,s.args)),{fullResults:true,isolationMode:'Serializable'});
  }catch(error){if(attempt>=2||!['40001','40P01'].includes(error.code))throw error;}
 });
}
