import { readFile } from 'node:fs/promises';
import { createPgRepo } from '../src/repo-pg.mjs';
const read=async f=>JSON.parse(await readFile(new URL(`../../data/${f}`,import.meta.url),'utf8'));
const repo=createPgRepo(process.env.DATABASE_URL);
try{const languages=await read('languages.json');for(const l of languages)await repo.upsertLanguage(l);const raw=await read('dictionary.json');const entries=Array.isArray(raw)?raw:(raw.entries??[]);for(const e of entries)await repo.upsertEntry(e);console.log(`Importados ${languages.length} idiomas e ${entries.length} entradas.`);}finally{await repo.close();}
