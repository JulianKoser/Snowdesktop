import {closePostgresTests} from './postgres-test-db.mjs';
if(!/^test-[a-z-]+\.mjs$/.test(process.argv[2]||''))throw Error('Expected a test script name');
process.env.SNOW_TEST_POSTGRES='1';
try{await import('./'+process.argv[2])}finally{await closePostgresTests()}
