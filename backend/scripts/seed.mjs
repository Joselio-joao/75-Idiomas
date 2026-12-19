import { readFile } from 'node:fs/promises';
import { createPgRepo } from '../src/repo-pg.mjs';
const read=async f=>JSON.parse(await readFile(new URL(`../../data/${f}`,import.meta.url),'utf8'));
const repo=createPgRepo(process.env.DATABASE_URL);
try {
  const languages=await read('languages.json');
  for(const language of languages) await repo.upsertLanguage(language);
  const {rows}=await repo.query('SELECT COUNT(*)::int AS count FROM entries');
  const hasEntries=Number(rows[0]?.count??0)>0;
  let imported=0;
  if(!hasEntries){
    const raw=await read('dictionary.json');
    const entries=Array.isArray(raw)?raw:(raw.entries??[]);
    for(const entry of entries) await repo.upsertEntry(entry);
    imported=entries.length;
  }
  console.log(`Importados/actualizados ${languages.length} idiomas; ${imported} entradas iniciais.`);
  if(hasEntries) console.log('Seed de entradas ignorado para preservar dados editoriais existentes.');
} finally { await repo.close(); }
