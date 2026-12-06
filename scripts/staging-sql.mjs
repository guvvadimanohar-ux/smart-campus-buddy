// Emit the ordered first-install SQL. Secrets and connection details are never included.
import { readdirSync, readFileSync } from 'node:fs';
const root = new URL('../supabase/migrations/', import.meta.url);
const scripts=readdirSync(root).filter(s=>/^\d+_.*\.sql$/.test(s)).sort();
console.log('begin;');
for(const name of scripts){
  const sql=readFileSync(new URL(name,root),'utf8').replace(/^(begin|commit);\s*$/gim,'');
  console.log('-- '+name+'\n'+sql);
}
console.log('commit;');
