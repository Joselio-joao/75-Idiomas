import http from 'node:http';
import { createApp } from './app.mjs';
import { createPgRepo } from './repo-pg.mjs';
const PORT=Number(process.env.PORT??3000);
const ORIGINS=(process.env.CORS_ORIGINS??'').split(',').map(s=>s.trim()).filter(Boolean);
const TRUST_PROXY=process.env.TRUST_PROXY==='1',MAX_BODY=32*1024;
const repo=createPgRepo(process.env.DATABASE_URL);
const handle=createApp({repo,adminToken:process.env.ADMIN_TOKEN??''});
function readBody(req){return new Promise((resolve,reject)=>{let size=0;const chunks=[];req.on('data',c=>{size+=c.length;if(size>MAX_BODY){reject({status:413});req.destroy();}else chunks.push(c);});req.on('end',()=>resolve(Buffer.concat(chunks).toString('utf8')));req.on('error',reject);});}
const server=http.createServer(async(req,res)=>{
 const origin=req.headers.origin,headers={'Content-Type':'application/json; charset=utf-8','X-Content-Type-Options':'nosniff','Cache-Control':'no-store','Vary':'Origin'};
 if(origin&&ORIGINS.includes(origin)){headers['Access-Control-Allow-Origin']=origin;headers['Access-Control-Allow-Methods']='GET,POST,OPTIONS';headers['Access-Control-Allow-Headers']='Content-Type,Authorization';}
 const send=(status,data)=>{res.writeHead(status,headers);res.end(data===undefined?'':JSON.stringify(data));};
 if(req.method==='OPTIONS')return send(204);
 req.ip=(TRUST_PROXY&&req.headers['x-forwarded-for']?.split(',')[0].trim())||req.socket.remoteAddress;
 let body;if(req.method==='POST'){try{const raw=await readBody(req);body=raw?JSON.parse(raw):{};}catch(e){return send(e?.status===413?413:400,{error:{code:'bad_body',message:e?.status===413?'Corpo demasiado grande':'JSON inválido'}});}}
 const url=new URL(req.url,'http://localhost');const{status,data}=await handle(req,url,body);send(status,data);
});
server.listen(PORT,'0.0.0.0',()=>console.log('75 Idiomas API listening on '+PORT));
for(const sig of ['SIGINT','SIGTERM'])process.on(sig,()=>server.close(()=>repo.close().finally(()=>process.exit(0))));
