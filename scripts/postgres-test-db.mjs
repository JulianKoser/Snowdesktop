import {postgresDB} from '../portable/postgres-db.js';
import {postgresSchema} from './prepare-postgres-schema.mjs';
const databases=[];
export async function closePostgresTests(){await Promise.all(databases.map(async promise=>(await promise).close()));}
export function postgresTestDB(){
 const ready=(async()=>{const {PGlite}=await import(process.env.PGLITE_MODULE||'@electric-sql/pglite');const pg=new PGlite();for(const sql of postgresSchema())await pg.exec(sql);return pg})();
 databases.push(ready);
 return postgresDB(async(sql,args)=>(await ready).query(sql,args),async statements=>(await ready).transaction(async tx=>{const results=[];for(const s of statements)results.push(await tx.query(s.sql,s.args));return results}));
}
