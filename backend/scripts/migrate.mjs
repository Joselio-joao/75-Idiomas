import { readFile } from 'node:fs/promises';
import pg from 'pg';
const url=process.env.DATABASE_URL;if(!url){console.error('DATABASE_URL não definido');process.exit(1);}
const sql=await readFile(new URL('../db/schema.sql',import.meta.url),'utf8');
const client=new pg.Client({connectionString:url,ssl:process.env.PGSSLMODE==='require'?{rejectUnauthorized:false}:undefined});
await client.connect();try{await client.query(sql);console.log('Esquema aplicado.');}finally{await client.end();}
