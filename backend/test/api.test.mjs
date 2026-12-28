import test from 'node:test';
import assert from 'node:assert/strict';
import { createApp } from '../src/app.mjs';
import { createMemoryRepo } from './memory-repo.mjs';
const TOKEN='segredo-de-teste';
function setup(opts={}){const repo=createMemoryRepo(),handle=createApp({repo,adminToken:TOKEN,allowLegacyAdminToken:true,...opts});const call=(method,path,body,headers={})=>handle({method,headers,ip:'1.1.1.1'},new URL(path,'http://x'),body);const admin={authorization:`Bearer ${TOKEN}`};return{repo,call,admin};}
const valid={from:'pt',to:'umbundu',sourceText:'Bom dia',targetText:'Kalunga',context:'saudação'};
test('health e lista de idiomas',async()=>{const{call}=setup();assert.equal((await call('GET','/health')).status,200);assert.equal((await call('GET','/api/v1/languages?group=national')).data.items.length,4);assert.equal((await call('GET','/api/v1/languages?group=x')).status,400);});
test('rota inexistente e método errado',async()=>{const{call}=setup();assert.equal((await call('GET','/nada')).status,404);assert.equal((await call('POST','/health',{})).status,405);});
test('proposta válida é aceite como pendente',async()=>{const{call,repo}=setup();assert.equal((await call('POST','/api/v1/proposals',valid)).status,201);assert.equal(repo.proposals[0].status,'pending');});
test('proposta valida campos, direcção das línguas e honeypot',async()=>{const{call}=setup();assert.equal((await call('POST','/api/v1/proposals',{...valid,sourceText:''})).status,400);assert.equal((await call('POST','/api/v1/proposals',{...valid,sourceText:'x'.repeat(501)})).status,400);assert.equal((await call('POST','/api/v1/proposals',{...valid,from:'umbundu',to:'pt'})).status,400);assert.equal((await call('POST','/api/v1/proposals',{...valid,to:'klingon'})).status,400);assert.equal((await call('POST','/api/v1/proposals',{...valid,website:'spam'})).status,400);assert.equal((await call('POST','/api/v1/proposals',[])).status,400);});
test('limite de propostas por IP',async()=>{const{call}=setup({proposalLimit:{max:2,windowMs:60000}});assert.equal((await call('POST','/api/v1/proposals',valid)).status,201);assert.equal((await call('POST','/api/v1/proposals',valid)).status,201);assert.equal((await call('POST','/api/v1/proposals',valid)).status,429);});
test('admin exige token correcto',async()=>{const{call}=setup();assert.equal((await call('GET','/api/v1/admin/proposals')).status,401);assert.equal((await call('GET','/api/v1/admin/proposals',undefined,{authorization:'Bearer errado'})).status,401);const off=setup({adminToken:''});assert.equal((await off.call('GET','/api/v1/admin/proposals',undefined,off.admin)).status,401);});
test('fluxo completo: proposta -> entrada -> validação -> tradução visível',async()=>{const{call,admin}=setup();const{data}=await call('POST','/api/v1/proposals',valid);const acc=await call('POST',`/api/v1/admin/proposals/${data.id}/accept`,{reviewer:'Ana'},admin);assert.equal(acc.status,200);const id=acc.data.entry.id;let t=await call('GET','/api/v1/translate?from=pt&to=umbundu&q=bom%20dia');assert.equal(t.data.results.length,1);assert.equal(t.data.results[0].status,'proposed');assert.equal((await call('POST',`/api/v1/admin/entries/${id}/review`,{status:'validated',reviewer:'Ana'},admin)).status,422);assert.equal((await call('POST',`/api/v1/admin/entries/${id}/review`,{status:'validated',reviewer:'Ana',sourceType:'community-review',sourceReference:'Falante nativo, Huambo'},admin)).status,200);t=await call('GET','/api/v1/translate?from=pt&to=umbundu&q=%20BOM%20%20DIA ');assert.equal(t.data.results.length,1);assert.equal(t.data.results[0].text,'Kalunga');});
test('aceitar/rejeitar só funciona em propostas pendentes',async()=>{const{call,admin}=setup();const{data}=await call('POST','/api/v1/proposals',valid);assert.equal((await call('POST',`/api/v1/admin/proposals/${data.id}/reject`,{reviewer:'Ana'},admin)).status,200);assert.equal((await call('POST',`/api/v1/admin/proposals/${data.id}/accept`,{reviewer:'Ana'},admin)).status,404);assert.equal((await call('POST',`/api/v1/admin/proposals/${data.id}/accept`,{},admin)).status,400);});
test('translate valida parâmetros e idiomas',async()=>{const{call}=setup();assert.equal((await call('GET','/api/v1/translate?from=pt&to=umbundu')).status,400);assert.equal((await call('GET','/api/v1/translate?from=pt&to=zz&q=a')).status,404);});
test('translate bloqueia origem igual ao destino e consultas demasiado longas',async()=>{const{call}=setup();assert.equal((await call('GET','/api/v1/translate?from=pt&to=pt&q=ola')).status,400);assert.equal((await call('GET','/api/v1/translate?from=pt&to=umbundu&q='+('a'.repeat(501)))).status,400);});
test('translate tem limite dedicado de pesquisas por IP',async()=>{const{call}=setup();for(let i=0;i<30;i++)assert.equal((await call('GET','/api/v1/translate?from=pt&to=umbundu&q=teste')).status,200);assert.equal((await call('GET','/api/v1/translate?from=pt&to=umbundu&q=teste')).status,429);});

test('API pública não disponibiliza registo, login ou contas pessoais',async()=>{const{call}=setup();assert.equal((await call('POST','/api/v1/auth/register',{email:'a@b.com',password:'SecurePass1234'})).status,404);assert.equal((await call('POST','/api/v1/auth/login',{email:'a@b.com',password:'SecurePass1234'})).status,404);assert.equal((await call('GET','/api/v1/auth/me')).status,404);});

test('línguas em preparação são bloqueadas na tradução e nas propostas',async()=>{const{call}=setup();const t=await call('GET','/api/v1/translate?from=pt&to=ngangela&q=olá');assert.equal(t.status,409);assert.equal(t.data.error.code,'language_preparing');const p=await call('POST','/api/v1/proposals',{...valid,to:'ngangela'});assert.equal(p.status,409);assert.equal(p.data.error.code,'language_preparing');});


test('pesquisa consulta apenas o índice próprio',async()=>{
 const{call,repo}=setup();
 await repo.upsertSearchDocument({url:'https://lingua.example/dicionario',host:'lingua.example',title:'Dicionário Umbundu',text:'Bom dia em Umbundu'});
 const result=await call('GET','/api/v1/search?q=Umbundu');
 assert.equal(result.status,200);assert.equal(result.data.results.length,1);assert.equal(result.data.results[0].host,'lingua.example');
 assert.equal((await call('GET','/api/v1/search')).status,400);
});
test('recolha exige autenticação e valida sementes',async()=>{
 const repo=createMemoryRepo();let invoked=false;
 const handle=createApp({repo,adminToken:TOKEN,crawler:async({seeds})=>{invoked=true;assert.equal(seeds[0],'https://lingua.example');return{visited:1,indexed:1,skipped:0};}});
 const call=(method,path,body,headers={})=>handle({method,headers,ip:'2.2.2.2'},new URL(path,'http://x'),body);
 assert.equal((await call('POST','/api/v1/admin/search/crawl',{seeds:['https://lingua.example']})).status,401);
 const ok=await call('POST','/api/v1/admin/search/crawl',{seeds:['https://lingua.example']},{authorization:`Bearer ${TOKEN}`});
 assert.equal(ok.status,200);assert.equal(ok.data.indexed,1);assert.equal(invoked,true);
 assert.equal((await call('POST','/api/v1/admin/search/crawl',{seeds:[]},{authorization:`Bearer ${TOKEN}`})).status,400);
});


test('pesquisa lexical devolve correspondências do mesmo registo em todos os idiomas',async()=>{
 const{call,repo}=setup();
 repo.entries.set('lex-1',{id:'lex-1',context:'saudação',status:'reviewed',translations:{pt:'Bom dia',en:'Good morning',umbundu:'Wa'}});
 repo.entries.set('lex-2',{id:'lex-2',context:'saudação',status:'reviewed',translations:{pt:'Bom dia',kikongo:'Mbote',cokwe:'Wakolapo'}});
 const result=await call('GET','/api/v1/lexicon/search?q=Bom%20dia');
 assert.equal(result.status,200);assert.equal(result.data.results.length,1);
 const codes=result.data.results[0].matches.map(x=>x.code);
 assert.deepEqual(codes,['pt','en','umbundu','kikongo','cokwe']);
 assert.equal((await call('GET','/api/v1/lexicon/search')).status,400);
});


test('tradução devolve candidatos do corpus inglês-francês sem os marcar como validados',async()=>{
 const{call,repo}=setup();
 repo.entries.set('fr-en-candidate',{id:'fr-en-candidate',context:'vocabulário inicial',status:'proposed',translations:{en:'good morning',fr:'bonjour'}});
 const result=await call('GET','/api/v1/translate?from=en&to=fr&q=good%20morning');
 assert.equal(result.status,200);assert.equal(result.data.results.length,1);assert.equal(result.data.results[0].text,'bonjour');assert.equal(result.data.results[0].status,'proposed');
});
