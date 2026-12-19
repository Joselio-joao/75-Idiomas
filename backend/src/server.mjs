import http from 'node:http';
import { createApp } from './app.mjs';
import { createPgRepo } from './repo-pg.mjs';
import { hashPassword, validEmail, validPassword } from './auth.mjs';

const PORT=Number(process.env.PORT??3000);
const production=process.env.NODE_ENV==='production';
const ORIGINS=(process.env.CORS_ORIGINS??'').split(',').map(s=>s.trim()).filter(Boolean);
const TRUST_PROXY=process.env.TRUST_PROXY==='1';
const MAX_BODY=32*1024;
const required=['DATABASE_URL','CORS_ORIGINS'];
for(const key of required)if(!process.env[key])throw new Error(`Required environment variable missing: ${key}`);
let dbUrl;try{dbUrl=new URL(process.env.DATABASE_URL);}catch{throw new Error('DATABASE_URL must be a valid PostgreSQL URL');}
if(!['postgres:','postgresql:'].includes(dbUrl.protocol))throw new Error('DATABASE_URL must use PostgreSQL');
if(!ORIGINS.length)throw new Error('CORS_ORIGINS must contain at least one allowed origin');
if(ORIGINS.some(origin=>{try{const u=new URL(origin);return u.origin!==origin||!['https:','http:'].includes(u.protocol);}catch{return true;}}))throw new Error('CORS_ORIGINS contains an invalid origin');
if(production&&ORIGINS.some(origin=>!origin.startsWith('https://')))throw new Error('Production CORS_ORIGINS must contain HTTPS origins only');
if(production&&process.env.TRUST_PROXY!=='1')throw new Error('TRUST_PROXY=1 is required behind Render HTTPS proxy');
const repo=createPgRepo(process.env.DATABASE_URL);
const sendPasswordReset=async({email,token})=>{
 const key=process.env.RESEND_API_KEY,from=process.env.EMAIL_FROM,base=process.env.PUBLIC_APP_URL;
 if(!key||!from||!base)return false;
 const resetUrl=new URL(base);resetUrl.searchParams.set('reset_token',token);
 const response=await fetch('https://api.resend.com/emails',{method:'POST',headers:{Authorization:`Bearer ${key}`,'Content-Type':'application/json'},body:JSON.stringify({from,to:[email],subject:'Redefinir palavra-passe — 75 Idiomas',text:`Recebemos um pedido para redefinir a palavra-passe da sua conta. Abra este link, válido por 30 minutos: ${resetUrl.toString()}\nSe não fez este pedido, ignore esta mensagem.`})});
 return response.ok;
};
const handle=createApp({repo,adminToken:process.env.ADMIN_TOKEN??'',secureCookies:true,sendPasswordReset});
if(process.env.ADMIN_EMAIL||process.env.ADMIN_PASSWORD){
 const email=String(process.env.ADMIN_EMAIL??'').trim().toLowerCase(),password=process.env.ADMIN_PASSWORD;
 if(!validEmail(email)||!validPassword(password))throw new Error('ADMIN_EMAIL and a strong ADMIN_PASSWORD (12+ chars, upper/lowercase and number) must both be configured');
 await repo.ensureBootstrapAdmin({email,passwordHash:await hashPassword(password)});
 console.log('Bootstrap administrator verified.');
}
function readBody(req){return new Promise((resolve,reject)=>{let size=0,done=false;const chunks=[];req.on('data',c=>{size+=c.length;if(size>MAX_BODY&&!done){done=true;reject({status:413});req.resume();}else if(!done)chunks.push(c);});req.on('end',()=>{if(!done)resolve(Buffer.concat(chunks).toString('utf8'));});req.on('error',e=>{if(!done)reject(e);});});}
const server=http.createServer(async(req,res)=>{
 const origin=req.headers.origin;
 const headers={
  'Content-Type':'application/json; charset=utf-8','X-Content-Type-Options':'nosniff',
  'X-Frame-Options':'DENY','Referrer-Policy':'no-referrer',
  'Permissions-Policy':'camera=(), microphone=(), geolocation=()',
  'Content-Security-Policy':"default-src 'none'; frame-ancestors 'none'; base-uri 'none'",
  'Strict-Transport-Security':'max-age=31536000; includeSubDomains',
  'Cache-Control':'no-store','Vary':'Origin'
 };
 const send=(status,data,extra={})=>{res.writeHead(status,{...headers,...extra});res.end(data===undefined?'':JSON.stringify(data));};
 if(origin&&!ORIGINS.includes(origin))return send(403,{error:{code:'origin_denied',message:'Origem não autorizada'}});
 if(origin){headers['Access-Control-Allow-Origin']=origin;headers['Access-Control-Allow-Credentials']='true';headers['Access-Control-Allow-Methods']='GET,POST,OPTIONS';headers['Access-Control-Allow-Headers']='Content-Type,X-CSRF-Token';headers['Access-Control-Max-Age']='600';}
 if(req.method==='OPTIONS'){if(!origin)return send(204);return send(204);}
 if(TRUST_PROXY&&req.headers['x-forwarded-proto']!=='https'){
  const host=String(req.headers.host??'').replace(/[^a-zA-Z0-9.:-]/g,'');
  if(!host)return send(400,{error:{code:'invalid_host',message:'Pedido inválido'}});
  res.writeHead(308,{Location:`https://${host}${req.url}`,'Cache-Control':'no-store'});return res.end();
 }
 const forwarded=TRUST_PROXY?String(req.headers['x-forwarded-for']??'').split(',').map(x=>x.trim()).filter(Boolean):[];
 req.ip=forwarded.length>1?forwarded[forwarded.length-2]:(forwarded[0]||req.socket.remoteAddress||'unknown');
 let body;
 if(req.method==='POST'){
  if(!String(req.headers['content-type']??'').toLowerCase().startsWith('application/json'))return send(415,{error:{code:'content_type',message:'Use application/json'}});
  try{const raw=await readBody(req);body=raw?JSON.parse(raw):{};if(!body||typeof body!=='object'||Array.isArray(body))throw new Error('JSON object required');}
  catch(e){return send(e?.status===413?413:400,{error:{code:'bad_body',message:e?.status===413?'Corpo demasiado grande':'JSON inválido'}});}
 }
 const url=new URL(req.url,'https://api.75idiomas.invalid');
 try{const result=await handle(req,url,body);send(result.status,result.data,result.headers??{});}
 catch(error){console.error('Request handler failure:',error?.message??'unknown');send(500,{error:{code:'internal',message:'Erro interno'}});}
});
server.requestTimeout=15000;
server.headersTimeout=10000;
server.keepAliveTimeout=5000;
server.listen(PORT,'0.0.0.0',()=>console.log('75 Idiomas API listening on '+PORT));
for(const sig of ['SIGINT','SIGTERM'])process.on(sig,()=>server.close(()=>repo.close().finally(()=>process.exit(0))));
