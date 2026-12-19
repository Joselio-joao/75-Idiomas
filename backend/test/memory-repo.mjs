import { norm } from '../src/util.mjs';
export function createMemoryRepo(){
 const languages=new Map([['pt',{code:'pt',group:'base'}],['en',{code:'en',group:'base'}],['umbundu',{code:'umbundu',group:'national'}],['kimbundu',{code:'kimbundu',group:'national'}]]);
 const entries=new Map(),proposals=[];let seq=0;
 return{
 entries,proposals,
 listLanguages:async({group})=>[...languages.values()].filter(l=>!group||l.group===group),
 getLanguage:async c=>languages.get(c)??null,
 translate:async({from,to,qNorm})=>[...entries.values()].filter(e=>e.status==='validated'&&e.sourceReference&&e.translations[from]&&e.translations[to]&&norm(e.translations[from])===qNorm).map(e=>({entryId:e.id,text:e.translations[to],status:e.status,source:e.source})),
 createProposal:async p=>{const id=++seq;proposals.push({id,...p,status:'pending'});return{id};},
 listProposals:async({status})=>proposals.filter(p=>p.status===status),
 acceptProposal:async(id,{reviewer})=>{const p=proposals.find(x=>x.id===id&&x.status==='pending');if(!p)return null;p.status='accepted';const e={id:`prop-${id}`,status:'proposed',sourceReference:p.sourceReference,source:{type:null,reference:p.sourceReference},translations:{[p.from]:p.sourceText,[p.to]:p.targetText},reviewer};entries.set(e.id,e);return e;},
 rejectProposal:async id=>{const p=proposals.find(x=>x.id===id&&x.status==='pending');if(!p)return false;p.status='rejected';return true;},
 getEntry:async id=>entries.get(id)??null,
 reviewEntry:async(id,r)=>{const e=entries.get(id);e.status=r.status;e.sourceReference=r.sourceReference;e.source={type:r.sourceType,reference:r.sourceReference};return e;}
 };
}
