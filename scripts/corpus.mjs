import { readFile, readdir, writeFile } from 'node:fs/promises';
import { parse } from 'yaml';
const files = (await readdir(new URL('../knowledge/policies/', import.meta.url))).filter(f=>f.endsWith('.md')).sort();
const docs = await Promise.all(files.map(async file => {
 const raw=await readFile(new URL('../knowledge/policies/'+file,import.meta.url),'utf8');
 const [,frontmatter,body] = raw.match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/);
 return {id:'policies/'+file.slice(0,-3), path:'policies/'+file, ...parse(frontmatter), body:body.trim(),raw};
}));
await writeFile(new URL('../src/corpus.json',import.meta.url),JSON.stringify(docs,null,2));
console.log(`Loaded ${docs.length} fictional OKF concepts.`);
