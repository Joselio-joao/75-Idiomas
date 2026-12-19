import { timingSafeEqual } from 'node:crypto';
import { HttpError, norm } from './util.mjs';
import { parseProposal, parseReview, parseResolution } from './validate.mjs';
const json=(status,data)=>({status,data});
function makeLimiter(max,windowMs){
 const hits=new Map();
 return(key,now=Date.now())=>{const arr=(hits.get(key)??[]).filter(t=>now-t<windowMs);if(arr.length>=max){hits.set(key,arr);return false;}arr.push(now);hits.set(key,arr);
 if(hits.size>5000)for(const[k,v]of hits)if(!v.some(t=>now-t<windowMs))hits.delete(k);return true;};
}
function safeEqual(a,b){const x=Buffer.from(a),y=Buffer.from(b);return x.length===y.length&&timingSafeEqual(x,y);}
export function createApp({repo,adminToken='',proposalLimit={max:10,windowMs:3600000}}){
 const allow=makeLimiter(proposalLimit.max,proposalLimit.windowMs);
 const requireAdmin=req=>{if(!adminToken)throw new HttpError(503,'admin_disabled','Área de revisão desactivada (ADMIN_TOKEN não definido)');
 const h=req.headers.authorization??'',token=h.startsWith('Bearer ')?h.slice(7):'';if(!token||!safeEqual(token,adminToken))throw new HttpError(401,'unauthorized','Token em falta ou inválido');};
 const routes=[
 ['GET',/^\\/health$/,async()=>json(200,{ok:true})],
 ['GET',/^\\/api\\/v1\\/languages$/,async(req,_m,url)=>{const group=url.searchParams.get('group');if(group&&!['base','national'].includes(group))throw new HttpError(400,'validation','group inválido');return json(200,{items:await repo.listLanguages({group})});}],
 ['GET',/^\\/api\\/v1\\/translate$/,async(req,_m,url)=>{const from=url.searchParams.get('from'),to=url.searchParams.get('to'),q=url.searchParams.get('q')??'';
 if(!from||!to||!q.trim())throw new HttpError(400,'validation','Parâmetros from, to e q são obrigatórios');if(q.length>500)throw new HttpError(400,'validation','q demasiado longo');
 const[lf,lt]=await Promise.all([repo.getLanguage(from),repo.getLanguage(to)]);if(!lf||!lt)throw new HttpError(404,'unknown_language','Idioma desconhecido');
 return json(200,{from,to,query:q,results:await repo.translate({from,to,qNorm:norm(q)})});}],
 ['POST',/^\\/api\\/v1\\/proposals$/,async(req,_m,_u,body)=>{if(!allow(req.ip))throw new HttpError(429,'rate_limited','Demasiadas propostas. Tente mais tarde.');
 const p=parseProposal(body);const[lf,lt]=await Promise.all([repo.getLanguage(p.from),repo.getLanguage(p.to)]);if(!lf||!lt)throw new HttpError(400,'unknown_language','Idioma desconhecido');
 if(lf.group!=='base'||lt.group!=='national')throw new HttpError(400,'validation','Origem deve ser português/inglês/francês e destino uma língua nacional de Angola');
 const created=await repo.createProposal(p);return json(201,{id:created.id,status:'pending',message:'Proposta recebida. Aguarda revisão humana; não é uma tradução validada.'});}],
 ['GET',/^\\/api\\/v1\\/admin\\/proposals$/,async(req,_m,url)=>{requireAdmin(req);const status=url.searchParams.get('status')??'pending';
 if(!['pending','accepted','rejected'].includes(status))throw new HttpError(400,'validation','status inválido');
 const limit=Math.min(Math.max(parseInt(url.searchParams.get('limit')??'50',10)||50,1),200),offset=Math.max(parseInt(url.searchParams.get('offset')??'0',10)||0,0);
 return json(200,{items:await repo.listProposals({status,limit,offset})});}],
 ['POST',/^\\/api\\/v1\\/admin\\/proposals\\/(\\d+)\\/accept$/,async(req,m,_u,body)=>{requireAdmin(req);const r=parseResolution(body);const entry=await repo.acceptProposal(Number(m[1]),r);if(!entry)throw new HttpError(404,'not_found','Proposta pendente não encontrada');return json(200,{entry});}],
 ['POST',/^\\/api\\/v1\\/admin\\/proposals\\/(\\d+)\\/reject$/,async(req,m,_u,body)=>{requireAdmin(req);const r=parseResolution(body);const ok=await repo.rejectProposal(Number(m[1]),r);if(!ok)throw new HttpError(404,'not_found','Proposta pendente não encontrada');return json(200,{id:Number(m[1]),status:'rejected'});}],
 ['POST',/^\\/api\\/v1\\/admin\\/entries\\/([A-Za-z0-9._-]{1,128})\\/review$/,async(req,m,_u,body)=>{requireAdmin(req);const r=parseReview(body);const entry=await repo.getEntry(m[1]);if(!entry)throw new HttpError(404,'not_found','Entrada não encontrada');
 const sourceRef=r.sourceReference??entry.sourceReference;if(r.status==='validated'&&!sourceRef)throw new HttpError(422,'source_required','Uma entrada só pode ser validada com referência de fonte');
 const updated=await repo.reviewEntry(m[1],{...r,sourceReference:sourceRef});return json(200,{entry:updated});}]
 ];
 return async function handle(req,url,body){try{for(const[method,re,fn]of routes){const m=re.exec(url.pathname);if(m&&method===req.method)return await fn(req,m,url,body);}
 if(routes.some(([,re])=>re.test(url.pathname)))throw new HttpError(405,'method_not_allowed','Método não permitido');throw new HttpError(404,'not_found','Rota não encontrada');
 }catch(e){if(e instanceof HttpError)return json(e.status,{error:{code:e.code,message:e.message}});console.error(e);return json(500,{error:{code:'internal',message:'Erro interno'}});}};
}
