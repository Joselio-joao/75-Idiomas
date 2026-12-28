import { HttpError, norm } from './util.mjs';
import { parseProposal, parseReview, parseResolution } from './validate.mjs';
import { tokenHash } from './auth.mjs';
const json=(status,data,headers={})=>({status,data,headers});
const isAvailable=language=>language?.group==='base'||language?.availabilityStatus!=='preparing';
function makeLimiter(max,windowMs){
 const hits=new Map();
 return(key,now=Date.now())=>{const arr=(hits.get(key)??[]).filter(t=>now-t<windowMs);if(arr.length>=max){hits.set(key,arr);return false;}arr.push(now);hits.set(key,arr);
 if(hits.size>5000)for(const[k,v]of hits)if(!v.some(t=>now-t<windowMs))hits.delete(k);return true;};
}
export function createApp({repo,adminToken='',proposalLimit={max:10,windowMs:3600000},crawler=null}){
 const proposalAllow=makeLimiter(proposalLimit.max,proposalLimit.windowMs);
 const translateAllow=makeLimiter(30,60*1000),apiAllow=makeLimiter(120,60*1000);
 const ipHash=req=>tokenHash(String(req.ip??'unknown'));
 const requireAdmin=async req=>{
  const header=req.headers.authorization??'',token=header.startsWith('Bearer ')?header.slice(7):'';
  if(!adminToken||!token||token!==adminToken)throw new HttpError(401,'unauthorized','Acesso administrativo não autorizado');
  return {id:null,role:'admin',email:'admin-token'};
 };
 const routes=[
 ['GET',/^\/api\/v1\/snapshot$/,async()=>json(200,await repo.getSnapshot(),{'cache-control':'public, max-age=300'})],
 ['GET',/^\/api\/v1\/lexicon\/search$/,async(req,_m,url)=>{const q=(url.searchParams.get('q')??'').trim();if(!q||q.length>180)throw new HttpError(400,'validation','Consulta inválida');return json(200,{query:q,results:await repo.searchLexicon(norm(q))});}],
 ['GET',/^\/api\/v1\/search$/,async(req,_m,url)=>{const q=(url.searchParams.get('q')??'').trim();if(!q||q.length>180)throw new HttpError(400,'validation','Consulta inválida');return json(200,{query:q,results:await repo.searchDocuments(q)});}],
 ['POST',/^\/api\/v1\/admin\/search\/crawl$/,async(req,_m,_url,body)=>{await requireAdmin(req);if(typeof crawler!=='function')throw new HttpError(503,'crawler_unavailable','Motor de recolha indisponível');const seeds=body?.seeds;if(!Array.isArray(seeds)||seeds.length<1||seeds.length>10||seeds.some(x=>typeof x!=='string'||x.length>2048))throw new HttpError(400,'validation','Indica entre 1 e 10 URLs iniciais válidas');const maxPages=Math.min(Math.max(Number(body.maxPages)||20,1),50),maxDepth=Math.min(Math.max(Number(body.maxDepth)||1,0),2);const result=await crawler({seeds,repo,maxPages,maxDepth});return json(200,{...result,message:'Recolha concluída. Os resultados estão no índice próprio do 75 Línguas.'});}],
 ['GET',/^\/health$/,async()=>json(200,{ok:true})],
 ['GET',/^\/api\/v1\/languages$/,async(req,_m,url)=>{const group=url.searchParams.get('group');if(group&&!['base','national'].includes(group))throw new HttpError(400,'validation','group inválido');return json(200,{items:await repo.listLanguages({group})});}],
 ['GET',/^\/api\/v1\/translate$/,async(req,_m,url)=>{if(!translateAllow(req.ip))throw new HttpError(429,'translation_rate_limited','Atingiste o limite de pesquisas. Aguarda um minuto e tenta novamente.');const from=url.searchParams.get('from'),to=url.searchParams.get('to'),q=url.searchParams.get('q')??'';
 if(!from||!to||!q.trim())throw new HttpError(400,'validation','Parâmetros from, to e q são obrigatórios');if(q.length>500)throw new HttpError(400,'validation','q demasiado longo');if(from===to)throw new HttpError(400,'same_language','Escolhe idiomas diferentes.');
 const[lf,lt]=await Promise.all([repo.getLanguage(from),repo.getLanguage(to)]);if(!lf||!lt)throw new HttpError(404,'unknown_language','Idioma desconhecido');
 if(!isAvailable(lf)||!isAvailable(lt))throw new HttpError(409,'language_preparing','Esta língua ainda está em preparação.');
 return json(200,{from,to,query:q.trim(),results:await repo.translate({from,to,qNorm:norm(q.trim())})});}],
 ['POST',/^\/api\/v1\/proposals$/,async(req,_m,_u,body)=>{if(!proposalAllow(req.ip))throw new HttpError(429,'rate_limited','Demasiadas propostas. Tente mais tarde.');
 const p=parseProposal(body);const[lf,lt]=await Promise.all([repo.getLanguage(p.from),repo.getLanguage(p.to)]);if(!lf||!lt)throw new HttpError(400,'unknown_language','Idioma desconhecido');
 if(lf.group!=='base'||lt.group!=='national')throw new HttpError(400,'validation','Origem deve ser português/inglês/francês e destino uma língua nacional de Angola');
 if(!isAvailable(lt))throw new HttpError(409,'language_preparing','Esta língua ainda está em preparação e não recebe propostas nesta fase.');
 const created=await repo.createProposal(p);return json(201,{id:created.id,status:'pending',message:'Proposta recebida. Aguarda revisão humana; não é uma tradução validada.'});}],
 ['GET',/^\/api\/v1\/admin\/security-events$/,async(req,_m,url)=>{await requireAdmin(req);const limit=Math.min(Math.max(parseInt(url.searchParams.get('limit')??'50',10)||50,1),100),offset=Math.max(parseInt(url.searchParams.get('offset')??'0',10)||0,0);return json(200,{items:await repo.listSecurityEvents({limit,offset})});}],
 ['GET',/^\/api\/v1\/admin\/proposals$/,async(req,_m,url)=>{await requireAdmin(req);const status=url.searchParams.get('status')??'pending';
 if(!['pending','accepted','rejected'].includes(status))throw new HttpError(400,'validation','status inválido');
 const limit=Math.min(Math.max(parseInt(url.searchParams.get('limit')??'50',10)||50,1),200),offset=Math.max(parseInt(url.searchParams.get('offset')??'0',10)||0,0);
 return json(200,{items:await repo.listProposals({status,limit,offset})});}],
 ['POST',/^\/api\/v1\/admin\/proposals\/(\d+)\/accept$/,async(req,m,_u,body)=>{const admin=await requireAdmin(req);const r=parseResolution(body);r.reviewer='admin';const entry=await repo.acceptProposal(Number(m[1]),r);if(!entry)throw new HttpError(404,'not_found','Proposta pendente não encontrada');return json(200,{entry});}],
 ['POST',/^\/api\/v1\/admin\/proposals\/(\d+)\/reject$/,async(req,m,_u,body)=>{const admin=await requireAdmin(req);const r=parseResolution(body);r.reviewer='admin';const ok=await repo.rejectProposal(Number(m[1]),r);if(!ok)throw new HttpError(404,'not_found','Proposta pendente não encontrada');return json(200,{id:Number(m[1]),status:'rejected'});}],
 ['POST',/^\/api\/v1\/admin\/entries\/([A-Za-z0-9._-]{1,128})\/review$/,async(req,m,_u,body)=>{const admin=await requireAdmin(req);const r=parseReview(body);r.reviewer='admin';const entry=await repo.getEntry(m[1]);if(!entry)throw new HttpError(404,'not_found','Entrada não encontrada');
 const sourceRef=r.sourceReference??entry.sourceReference;if(r.status==='validated'&&!sourceRef)throw new HttpError(422,'source_required','Uma entrada só pode ser validada com referência de fonte');
 const updated=await repo.reviewEntry(m[1],{...r,sourceReference:sourceRef});return json(200,{entry:updated});}]
 ];
 return async function handle(req,url,body){try{if(!apiAllow(req.ip))throw new HttpError(429,'rate_limited','Demasiados pedidos. Tente mais tarde.');
 for(const[method,re,fn]of routes){const m=re.exec(url.pathname);if(m&&method===req.method)return await fn(req,m,url,body);}
 if(routes.some(([,re])=>re.test(url.pathname)))throw new HttpError(405,'method_not_allowed','Método não permitido');throw new HttpError(404,'not_found','Rota não encontrada');
 }catch(e){if(e instanceof HttpError)return json(e.status,{error:{code:e.code,message:e.message}});console.error('Unhandled API error:',e?.name??'Error');return json(500,{error:{code:'internal',message:'Erro interno'}});}};
}
