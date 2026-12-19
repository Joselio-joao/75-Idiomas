import { HttpError, clean } from './util.mjs';
const str=(v,name,{max,required=false}={})=>{
 if(v===undefined||v===null||v===''){if(required)throw new HttpError(400,'validation',`Campo obrigatório: ${name}`);return null;}
 if(typeof v!=='string')throw new HttpError(400,'validation',`Campo inválido: ${name}`);
 const out=clean(v);if(required&&!out)throw new HttpError(400,'validation',`Campo obrigatório: ${name}`);
 if(out.length>max)throw new HttpError(400,'validation',`Campo demasiado longo: ${name} (máx. ${max})`);
 return out||null;
};
export function parseProposal(body){
 if(!body||typeof body!=='object'||Array.isArray(body))throw new HttpError(400,'validation','Corpo JSON inválido');
 if(body.website)throw new HttpError(400,'validation','Pedido rejeitado');
 return {from:str(body.from,'from',{max:32,required:true}),to:str(body.to,'to',{max:32,required:true}),
 sourceText:str(body.sourceText,'sourceText',{max:500,required:true}),targetText:str(body.targetText,'targetText',{max:500,required:true}),
 context:str(body.context,'context',{max:500})??'',variant:str(body.variant,'variant',{max:120}),
 sourceReference:str(body.sourceReference,'sourceReference',{max:500}),contact:str(body.contact,'contact',{max:200})};
}
export function parseReview(body){
 if(!body||typeof body!=='object')throw new HttpError(400,'validation','Corpo JSON inválido');
 const status=str(body.status,'status',{max:16,required:true});
 if(!['proposed','reviewed','validated'].includes(status))throw new HttpError(400,'validation','Estado inválido');
 return {status,reviewer:str(body.reviewer,'reviewer',{max:120,required:true}),notes:str(body.notes,'notes',{max:1000})??'',
 sourceType:str(body.sourceType,'sourceType',{max:64}),sourceReference:str(body.sourceReference,'sourceReference',{max:500})};
}
export function parseResolution(body){
 const b=body&&typeof body==='object'?body:{};
 return {reviewer:str(b.reviewer,'reviewer',{max:120,required:true}),notes:str(b.notes,'notes',{max:1000})??''};
}
