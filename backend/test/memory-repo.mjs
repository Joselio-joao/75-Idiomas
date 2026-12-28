import { norm } from '../src/util.mjs';
export function createMemoryRepo(){
 const languages=new Map([['pt',{code:'pt',name:'Português',group:'base'}],['en',{code:'en',name:'Inglês',group:'base'}],['fr',{code:'fr',name:'Francês',group:'base'}],['umbundu',{code:'umbundu',name:'Umbundu',group:'national',availabilityStatus:'available'}],['kimbundu',{code:'kimbundu',name:'Kimbundu',group:'national',availabilityStatus:'available'}],['kikongo',{code:'kikongo',name:'Kikongo',group:'national',availabilityStatus:'available'}],['cokwe',{code:'cokwe',name:'Cokwe',group:'national',availabilityStatus:'available'}]]);
 const entries=new Map(),proposals=[],users=new Map(),sessions=new Map(),resets=new Map(),events=[],searchDocs=new Map();let seq=0,userSeq=0;
 return{
 entries,proposals,users,sessions,events,searchDocs,
 createUser:async({email,passwordHash,role='user'})=>{const user={id:++userSeq,email,password_hash:passwordHash,role,is_active:true};users.set(email,user);return user;},
 findUserByEmail:async email=>users.get(email)??null,
 findUserById:async id=>[...users.values()].find(u=>u.id===id)??null,
 createSession:async s=>sessions.set(s.tokenHash,{...s,csrf_hash:s.csrfHash}),
 getSession:async hash=>{const s=sessions.get(hash);if(!s||new Date(s.expiresAt)<=new Date())return null;const u=[...users.values()].find(x=>x.id===s.userId);return u?{...u,csrf_hash:s.csrf_hash}:null;},
 deleteSession:async hash=>sessions.delete(hash),
 deleteUserSessions:async id=>{for(const[k,v]of sessions)if(v.userId===id)sessions.delete(k);},
 updateLogin:async()=>{},
 createResetToken:async r=>resets.set(r.tokenHash,r),
 consumeResetToken:async({tokenHash,passwordHash})=>{const r=resets.get(tokenHash);if(!r||new Date(r.expiresAt)<=new Date())return false;const u=[...users.values()].find(x=>x.id===r.userId);if(!u)return false;u.password_hash=passwordHash;resets.delete(tokenHash);for(const[k,v]of sessions)if(v.userId===u.id)sessions.delete(k);return true;},
 logSecurityEvent:async e=>events.push(e),
 listSecurityEvents:async({limit=50,offset=0})=>events.slice(offset,offset+limit),
 ensureBootstrapAdmin:async({email,passwordHash})=>{const u=users.get(email);if(u){u.role='admin';return;}users.set(email,{id:++userSeq,email,password_hash:passwordHash,role:'admin',is_active:true});},

 getSnapshot:async()=>({version:new Date().toISOString(),languages:[...languages.values()],entries:[...entries.values()].filter(e=>e.status!=='rejected')}),
 searchLexicon:async q=>{const matched=[...entries.values()].filter(e=>e.status!=='rejected'&&Object.values(e.translations||{}).some(v=>norm(v).includes(q)));const keys=new Set(matched.map(e=>norm(e.translations?.pt||Object.values(e.translations||{})[0]||'')));const groups=new Map();for(const e of [...entries.values()].filter(x=>x.status!=='rejected'&&keys.has(norm(x.translations?.pt||Object.values(x.translations||{})[0]||'')))){const key=norm(e.translations?.pt||Object.values(e.translations||{})[0]||'');if(!groups.has(key))groups.set(key,{entryId:key,context:e.context||'',variant:e.variant||null,status:'validated',matches:[]});const g=groups.get(key);if(e.status!=='validated')g.status='candidate';for(const[code,text]of Object.entries(e.translations||{}))if(!g.matches.some(m=>m.code===code&&m.text===text))g.matches.push({code,name:languages.get(code)?.name||code,group:languages.get(code)?.group||'national',text,status:e.status});}return [...groups.values()].slice(0,40);},
 upsertSearchDocument:async d=>searchDocs.set(d.url,{...d,indexedAt:new Date().toISOString()}),
 searchDocuments:async q=>[...searchDocs.values()].filter(d=>(d.title+' '+d.text).toLowerCase().includes(q.toLowerCase())).slice(0,10).map(d=>({url:d.url,host:d.host,title:d.title,snippet:d.text.slice(0,420),indexedAt:d.indexedAt})),
 listLanguages:async({group})=>[...languages.values()].filter(l=>!group||l.group===group),
 getLanguage:async c=>languages.get(c)??(c==='ngangela'?{code:c,group:'national',availabilityStatus:'preparing'}:null),
 translate:async({from,to,qNorm})=>[...entries.values()].filter(e=>e.status==='validated'&&e.sourceReference&&e.translations[from]&&e.translations[to]&&norm(e.translations[from])===qNorm).map(e=>({entryId:e.id,text:e.translations[to],status:e.status,source:e.source})),
 createProposal:async p=>{const id=++seq;proposals.push({id,...p,status:'pending'});return{id};},
 listProposals:async({status})=>proposals.filter(p=>p.status===status),
 acceptProposal:async(id,{reviewer})=>{const p=proposals.find(x=>x.id===id&&x.status==='pending');if(!p)return null;p.status='accepted';const e={id:`prop-${id}`,status:'proposed',sourceReference:p.sourceReference,source:{type:null,reference:p.sourceReference},translations:{[p.from]:p.sourceText,[p.to]:p.targetText},reviewer};entries.set(e.id,e);return e;},
 rejectProposal:async id=>{const p=proposals.find(x=>x.id===id&&x.status==='pending');if(!p)return false;p.status='rejected';return true;},
 getEntry:async id=>entries.get(id)??null,
 reviewEntry:async(id,r)=>{const e=entries.get(id);e.status=r.status;e.sourceReference=r.sourceReference;e.source={type:r.sourceType,reference:r.sourceReference};return e;}
 };
}
