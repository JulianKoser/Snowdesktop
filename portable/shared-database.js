import {neonDB} from './neon-db.js';
// MARK: Both web hosts may use one database without proxying through the other host.
// Enable only after the complete import and origin verification. No stale local write fallback.
export function sharedEnvironment(env,connect=neonDB){
 if(env.SNOW_SHARED_DATABASE_READY!=='1'||env.SNOW_DATABASE_BOUND)return env;
 if(!env.NEON_DATABASE_URL)throw Error('Shared database secret is not configured');
 return {...env,DB:connect(env.NEON_DATABASE_URL),SNOW_DATABASE_BOUND:true};
}
