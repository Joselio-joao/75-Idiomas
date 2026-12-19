import { HttpError, norm } from './util.mjs';
import { parseProposal, parseReview, parseResolution } from './validate.mjs';
import { randomToken, tokenHash, hashPassword, verifyPassword, validEmail, validPassword } from './auth.mjs';
const json=(status,data,headers={})=>({status,data,headers});
function makeLimiter(max,windowMs){
 const hits=new Map();
 return(key,now=Date.now())=>{const arr=(hits.get(key)??[]).filter(t=>now-t<windowMs);if(arr.length>=max){hits.set(key,arr);return false;}arr.push(now);hits.set(key,arr);
 if(hits.size>5000)for(const[k,v]of hits)if(!v.some(t=>now-t<windowMs))hits.delete(k);return true;};
}
function cookies(header=''){return Object.fromEntries(header.split(';').map(v=>v.trim()).filter(Boolean).map(v=>{const i=v.indexOf('=');return i<0?[v,'']:[v.slice(0,i),decodeURIComponent(v.slice(i+1))]}));}
const cookieOptions=(secure)=>`Path=/; HttpOnly; Secure; SameSite=None`;
const csrfOptions=(secure)=>`Path=/; Secure; SameSite=None`;
const sessionCookie=(token,secure)=>`75_session=${encodeURIComponent(token)}; ${cookieOptions(secure)}; Max-Age=604800`;
const csrfCookie=(token,secure)=>`75_csrf=${encodeURIComponent(token)}; ${csrfOptions(secure)}; Max-Age=604800`;
const clearCookies=()=>['75_session=; Path=/; HttpOnly; Secure; SameSite=None; Max-Age=0','75_csrf=; Path=/; Secure; SameSite=None; Max-Age=0'];
export function createApp({repo,adminToken='',proposalLimit={max:10,windowMs:3600000},secureCookies=true,sendPasswordReset=async()=>false,allowLegacyAdminToken=false}){
 const proposalAllow=makeLimiter(proposalLimit.max,proposalLimit.windowMs);
 const authAllow=makeLimiter(8,15*60*1000),registerAllow=makeLimiter(5,60*60*1000),resetAllow=makeLimiter(4,60*60*1000),translateAllow=makeLimiter(30,60*1000),apiAllow=makeLimiter(120,60*1000);
 const ipHash=req=>tokenHash(String(req.ip??'unknown'));
 const sessionFor=async req=>{const raw=cookies(req.headers.cookie)['75_session'];if(!raw)return null;return repo.getSession(tokenHash(raw));};
 const requireUser=async(req,{csrf=false}={})=>{const user=await sessionFor(req);if(!user)throw new HttpError(401,'unauthorized','Autenticação necessária');if(csrf){const jar=cookies(req.headers.cookie),header=req.headers['x-csrf-token']??'';if(!jar['75_csrf']||!header||jar['75_csrf']!==header||tokenHash(header)!==user.csrf_hash)throw new HttpError(403,'csrf_failed','Verificação de segurança falhou');}return user;};
 const requireAdmin=async req=>{const user=await sessionFor(req);if(user){if(user.role!=='admin')throw new HttpError(403,'forbidden','Acesso reservado à administração');if(req.method!=='GET'){const jar=cookies(req.headers.cookie),csrf=req.headers['x-csrf-token']??'';if(!jar['75_csrf']||jar['75_csrf']!==csrf||tokenHash(csrf)!==user.csrf_hash)throw new HttpError(403,'csrf_failed','Verificação de segurança falhou');}return user;}
  const h=req.headers.authorization??'',token=h.startsWith('Bearer ')?h.slice(7):'';
  if(allowLegacyAdminToken&&adminToken&&token&&token===adminToken)return {id:null,role:'admin',email:'legacy-token'};
  throw new HttpError(401,'unauthorized','Sessão administrativa necessária');};
 const routes=[
 ['GET',/^\/health$/,async()=>json(200,{ok:true})],
 ['POST',/^\/api\/v1\/auth\/register$/,async(req,_m,_url,body)=>{if(!registerAllow(req.ip))throw new HttpError(429,'rate_limited','Demasiadas tentativas. Tente mais tarde.');
  const email=String(body?.email??'').trim().toLowerCase(),password=body?.password;
  if(!validEmail(email)||!validPassword(password))throw new HttpError(400,'validation','Indique um email válido e uma palavra-passe com 12–128 caracteres, maiúscula, minúscula e número.');
  const existing=await repo.findUserByEmail(email);if(existing)throw new HttpError(409,'account_exists','Não foi possível criar a conta com estes dados.');
  const user=await repo.createUser({email,passwordHash:await hashPassword(password)});const token=randomToken(),csrf=randomToken(24);
  await repo.createSession({userId:user.id,tokenHash:tokenHash(token),csrfHash:tokenHash(csrf),expiresAt:new Date(Date.now()+7*86400000),ipHash:ipHash(req),userAgent:String(req.headers['user-agent']??'').slice(0,300)});
  await repo.logSecurityEvent({eventType:'account_registered',userId:user.id,ipHash:ipHash(req)});
  return json(201,{user:{id:user.id,email:user.email,role:user.role},csrfToken:csrf},{'Set-Cookie':[sessionCookie(token,secureCookies),csrfCookie(csrf,secureCookies)]});}],
 ['POST',/^\/api\/v1\/auth\/login$/,async(req,_m,_url,body)=>{if(!authAllow(req.ip))throw new HttpError(429,'rate_limited','Demasiadas tentativas. Tente mais tarde.');
  const email=String(body?.email??'').trim().toLowerCase(),password=body?.password;const user=validEmail(email)?await repo.findUserByEmail(email):null;
  if(!user||!user.is_active||!await verifyPassword(password,user.password_hash)){await repo.logSecurityEvent({eventType:'login_failed',userId:user?.id??null,ipHash:ipHash(req)});throw new HttpError(401,'invalid_credentials','Email ou palavra-passe incorrectos.');}
  const token=randomToken(),csrf=randomToken(24);await repo.createSession({userId:user.id,tokenHash:tokenHash(token),csrfHash:tokenHash(csrf),expiresAt:new Date(Date.now()+7*86400000),ipHash:ipHash(req),userAgent:String(req.headers['user-agent']??'').slice(0,300)});
  await repo.updateLogin(user.id);await repo.logSecurityEvent({eventType:'login_success',userId:user.id,ipHash:ipHash(req)});
  return json(200,{user:{id:user.id,email:user.email,role:user.role},csrfToken:csrf},{'Set-Cookie':[sessionCookie(token,secureCookies),csrfCookie(csrf,secureCookies)]});}],
 ['GET',/^\/api\/v1\/auth\/me$/,async(req)=>{const user=await requireUser(req);return json(200,{user:{id:user.id,email:user.email,role:user.role},csrfToken:cookies(req.headers.cookie)['75_csrf']});}],
 ['POST',/^\/api\/v1\/auth\/logout$/,async(req)=>{const user=await requireUser(req,{csrf:true});const raw=cookies(req.headers.cookie)['75_session'];await repo.deleteSession(tokenHash(raw));await repo.logSecurityEvent({eventType:'logout',userId:user.id,ipHash:ipHash(req)});return json(204,undefined,{'Set-Cookie':clearCookies()});}],
 ['POST',/^\/api\/v1\/auth\/password\/forgot$/,async(req,_m,_url,body)=>{if(!resetAllow(req.ip))throw new HttpError(429,'rate_limited','Demasiados pedidos. Tente mais tarde.');
  const email=String(body?.email??'').trim().toLowerCase();if(validEmail(email)){const user=await repo.findUserByEmail(email);if(user?.is_active){const token=randomToken(32);await repo.createResetToken({userId:user.id,tokenHash:tokenHash(token),expiresAt:new Date(Date.now()+30*60*1000)});let sent=false;try{sent=await sendPasswordReset({email:user.email,token});}catch{sent=false;}await repo.logSecurityEvent({eventType:sent?'password_reset_sent':'password_reset_delivery_unconfigured',userId:user.id,ipHash:ipHash(req)});}}
  return json(202,{message:'Se a conta existir e o envio estiver configurado, receberá instruções para redefinir a palavra-passe.'});}],
 ['POST',/^\/api\/v1\/auth\/password\/reset$/,async(req,_m,_url,body)=>{if(!resetAllow(req.ip))throw new HttpError(429,'rate_limited','Demasiados pedidos. Tente mais tarde.');
  if(typeof body?.token!=='string'||!validPassword(body?.password))throw new HttpError(400,'validation','Token ou palavra-passe inválidos.');
  const ok=await repo.consumeResetToken({tokenHash:tokenHash(body.token),passwordHash:await hashPassword(body.password)});if(!ok)throw new HttpError(400,'invalid_reset','Link inválido, expirado ou já utilizado.');
  await repo.logSecurityEvent({eventType:'password_reset_completed',ipHash:ipHash(req)});return json(200,{message:'Palavra-passe actualizada. Inicie sessão novamente.'});}],
 ['GET',/^\/api\/v1\/languages$/,async(req,_m,url)=>{const group=url.searchParams.get('group');if(group&&!['base','national'].includes(group))throw new HttpError(400,'validation','group inválido');return json(200,{items:await repo.listLanguages({group})});}],
 ['GET',/^\/api\/v1\/translate$/,async(req,_m,url)=>{if(!translateAllow(req.ip))throw new HttpError(429,'translation_rate_limited','Atingiste o limite de pesquisas. Aguarda um minuto e tenta novamente.');const from=url.searchParams.get('from'),to=url.searchParams.get('to'),q=url.searchParams.get('q')??'';
 if(!from||!to||!q.trim())throw new HttpError(400,'validation','Parâmetros from, to e q são obrigatórios');if(q.length>500)throw new HttpError(400,'validation','q demasiado longo');if(from===to)throw new HttpError(400,'same_language','Escolhe idiomas diferentes.');
 const[lf,lt]=await Promise.all([repo.getLanguage(from),repo.getLanguage(to)]);if(!lf||!lt)throw new HttpError(404,'unknown_language','Idioma desconhecido');
 return json(200,{from,to,query:q.trim(),results:await repo.translate({from,to,qNorm:norm(q.trim())})});}],
 ['POST',/^\/api\/v1\/proposals$/,async(req,_m,_u,body)=>{if(!proposalAllow(req.ip))throw new HttpError(429,'rate_limited','Demasiadas propostas. Tente mais tarde.');
 const p=parseProposal(body);const[lf,lt]=await Promise.all([repo.getLanguage(p.from),repo.getLanguage(p.to)]);if(!lf||!lt)throw new HttpError(400,'unknown_language','Idioma desconhecido');
 if(lf.group!=='base'||lt.group!=='national')throw new HttpError(400,'validation','Origem deve ser português/inglês/francês e destino uma língua nacional de Angola');
 const created=await repo.createProposal(p);return json(201,{id:created.id,status:'pending',message:'Proposta recebida. Aguarda revisão humana; não é uma tradução validada.'});}],
 ['GET',/^\/api\/v1\/admin\/security-events$/,async(req,_m,url)=>{await requireAdmin(req);const limit=Math.min(Math.max(parseInt(url.searchParams.get('limit')??'50',10)||50,1),100),offset=Math.max(parseInt(url.searchParams.get('offset')??'0',10)||0,0);return json(200,{items:await repo.listSecurityEvents({limit,offset})});}],
 ['GET',/^\/api\/v1\/admin\/proposals$/,async(req,_m,url)=>{await requireAdmin(req);const status=url.searchParams.get('status')??'pending';
 if(!['pending','accepted','rejected'].includes(status))throw new HttpError(400,'validation','status inválido');
 const limit=Math.min(Math.max(parseInt(url.searchParams.get('limit')??'50',10)||50,1),200),offset=Math.max(parseInt(url.searchParams.get('offset')??'0',10)||0,0);
 return json(200,{items:await repo.listProposals({status,limit,offset})});}],
 ['POST',/^\/api\/v1\/admin\/proposals\/(\d+)\/accept$/,async(req,m,_u,body)=>{const admin=await requireAdmin(req);const r=parseResolution(body);if(admin.id)r.reviewer=admin.email;const entry=await repo.acceptProposal(Number(m[1]),r);if(!entry)throw new HttpError(404,'not_found','Proposta pendente não encontrada');return json(200,{entry});}],
 ['POST',/^\/api\/v1\/admin\/proposals\/(\d+)\/reject$/,async(req,m,_u,body)=>{const admin=await requireAdmin(req);const r=parseResolution(body);if(admin.id)r.reviewer=admin.email;const ok=await repo.rejectProposal(Number(m[1]),r);if(!ok)throw new HttpError(404,'not_found','Proposta pendente não encontrada');return json(200,{id:Number(m[1]),status:'rejected'});}],
 ['POST',/^\/api\/v1\/admin\/entries\/([A-Za-z0-9._-]{1,128})\/review$/,async(req,m,_u,body)=>{const admin=await requireAdmin(req);const r=parseReview(body);if(admin.id)r.reviewer=admin.email;const entry=await repo.getEntry(m[1]);if(!entry)throw new HttpError(404,'not_found','Entrada não encontrada');
 const sourceRef=r.sourceReference??entry.sourceReference;if(r.status==='validated'&&!sourceRef)throw new HttpError(422,'source_required','Uma entrada só pode ser validada com referência de fonte');
 const updated=await repo.reviewEntry(m[1],{...r,sourceReference:sourceRef});return json(200,{entry:updated});}]
 ];
 return async function handle(req,url,body){try{if(!apiAllow(req.ip))throw new HttpError(429,'rate_limited','Demasiados pedidos. Tente mais tarde.');
 for(const[method,re,fn]of routes){const m=re.exec(url.pathname);if(m&&method===req.method)return await fn(req,m,url,body);}
 if(routes.some(([,re])=>re.test(url.pathname)))throw new HttpError(405,'method_not_allowed','Método não permitido');throw new HttpError(404,'not_found','Rota não encontrada');
 }catch(e){if(e instanceof HttpError)return json(e.status,{error:{code:e.code,message:e.message}});console.error('Unhandled API error:',e?.name??'Error');return json(500,{error:{code:'internal',message:'Erro interno'}});}};
}
