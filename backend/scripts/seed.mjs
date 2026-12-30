import { readFile } from 'node:fs/promises';
import { createPgRepo } from '../src/repo-pg.mjs';
const read=async f=>JSON.parse(await readFile(new URL(`../../data/${f}`,import.meta.url),'utf8'));
const repo=createPgRepo(process.env.DATABASE_URL);
try {
  const languages=await read('languages.json');
  for(const language of languages) await repo.upsertLanguage(language);
  const raw=await read('dictionary.json');
  const entries=Array.isArray(raw)?raw:(raw.entries??[]);
  let imported=0, skipped=0;
  const candidates=entries.filter(entry=>entry.status==='proposed').length;
  for(const entry of entries){
    if(await repo.insertEntryIfMissing(entry)) imported++;
    else skipped++;
  }
  console.log(`Importados/actualizados ${languages.length} idiomas; ${imported} novas entradas; ${skipped} já existentes preservadas; ${candidates} candidatos de tradução disponíveis para revisão.`);
} finally { await repo.close(); }

// Vocabulary refresh: 2026-12-30 — re-seed the expanded MT560 candidate catalogue.

// Vocabulary refresh: thematic domain-filtered MT560 candidates added on 2026-12-30.
