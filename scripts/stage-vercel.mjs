import fs from 'node:fs';
fs.cpSync('dist/vercel/api','api',{recursive:true});
fs.cpSync('dist/vercel/bundle','bundle',{recursive:true});
fs.mkdirSync('public',{recursive:true});
fs.writeFileSync('public/.gitkeep','');
