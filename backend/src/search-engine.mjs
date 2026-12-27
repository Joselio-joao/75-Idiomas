import { isIP } from 'node:net';
import { lookup } from 'node:dns/promises';

const USER_AGENT = '75IdiomasBot/1.0 (+https://joselio-joao.github.io/75-Idiomas/)';
const MAX_BYTES = 1_000_000;
const MAX_TEXT = 30_000;

function safeUrl(raw) {
  const url = new URL(raw);
  if (!['http:','https:'].includes(url.protocol)) throw new Error('URL não permitida');
  const host = url.hostname.toLowerCase();
  if (host === 'localhost' || host.endsWith('.localhost') || host.endsWith('.local')) throw new Error('Destino local não permitido');
  if (isIP(host) && (host === '127.0.0.1' || host === '::1' || host.startsWith('10.') || host.startsWith('192.168.') || /^172\.(1[6-9]|2\d|3[01])\./.test(host))) throw new Error('Endereço privado não permitido');
  url.hash = '';
  return url;
}
function decode(s) {
  return s.replace(/&nbsp;/gi,' ').replace(/&amp;/gi,'&').replace(/&quot;/gi,'"').replace(/&#39;|&apos;/gi,"'").replace(/&lt;/gi,'<').replace(/&gt;/gi,'>').replace(/&#(\d+);/g,(_,n)=>String.fromCodePoint(Number(n))).replace(/&#x([\da-f]+);/gi,(_,n)=>String.fromCodePoint(parseInt(n,16)));
}
function extract(html) {
  const title = decode((html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1] || '').replace(/<[^>]+>/g,' ')).trim();
  const text = decode(html.replace(/<!--[\s\S]*?-->/g,' ').replace(/<(script|style|noscript|svg|nav|footer|header)[^>]*>[\s\S]*?<\/\1>/gi,' ').replace(/<[^>]+>/g,' ').replace(/\s+/g,' ')).trim().slice(0,MAX_TEXT);
  const links = [...html.matchAll(/<a\b[^>]*href\s*=\s*["']([^"'#]+)["'][^>]*>/gi)].map(m=>m[1]);
  return {title,text,links};
}
function isPublicAddress(address){
  if(isIP(address)===4){
    const p=address.split('.').map(Number),a=p[0],b=p[1];
    if(a===0||a===10||a===127||a>=224||a===169&&b===254||a===172&&b>=16&&b<=31||a===192&&b===168||a===100&&b>=64&&b<=127||a===198&&(b===18||b===19))return false;
    return true;
  }
  const value=address.toLowerCase();
  return value.startsWith('2')||value.startsWith('3')||value.startsWith('200')||value.startsWith('201')||value.startsWith('2001:')||value.startsWith('2002:')||value.startsWith('2600:')||value.startsWith('2400:')||value.startsWith('2800:')||value.startsWith('2a00:')||value.startsWith('2c00:');
}
async function assertPublicHost(url){
  const host=url.hostname.replace(/^\\[|\\]$/g,'');
  if(isIP(host)){if(!isPublicAddress(host))throw new Error('Destino de rede privada não permitido');return;}
  const addresses=await lookup(host,{all:true,verbatim:true});
  if(!addresses.length||addresses.some(item=>!isPublicAddress(item.address)))throw new Error('Destino não público ou não resolvido');
}
async function fetchText(url, headers={}) {
  const response = await fetch(url,{headers:{'user-agent':USER_AGENT,'accept':'text/html, text/plain;q=0.9',...headers},redirect:'manual',signal:AbortSignal.timeout(10000)});
  if (response.status >= 300 && response.status < 400) {
    const location=response.headers.get('location');
    if (!location) return null;
    const next=safeUrl(new URL(location,url).href);
    if(next.hostname!==new URL(url).hostname) return null;
    return fetchText(next.href,headers);
  }
  if(!response.ok) return null;
  const type=response.headers.get('content-type')||'';
  if(!/text\/html|text\/plain/i.test(type)) return null;
  const reader=response.body?.getReader();
  if(!reader) return null;
  let total=0,chunks=[];
  while(true){const {done,value}=await reader.read();if(done)break;total+=value.byteLength;if(total>MAX_BYTES){await reader.cancel();break;}chunks.push(value);}
  return {body:new TextDecoder().decode(Buffer.concat(chunks)),type};
}
async function allowedByRobots(url, cache) {
  const origin=url.origin;
  if(!cache.has(origin)){
    let rules='';
    try{const r=await fetchText(origin+'/robots.txt');rules=r?.body||'';}catch{}
    cache.set(origin,rules);
  }
  const lines=cache.get(origin).split(/\r?\n/);let applies=false;
  for(const line of lines){const [key,...rest]=line.split(':');if(!key)continue;const value=rest.join(':').trim();if(key.trim().toLowerCase()==='user-agent'){applies=value==='*'||value.toLowerCase()==='75idiomasbot';}else if(applies&&key.trim().toLowerCase()==='disallow'&&value&&url.pathname.startsWith(value))return false;}
  return true;
}

/** Crawler próprio: recolhe páginas públicas, respeita robots.txt e limita volume/profundidade. */
export async function crawlPublicWeb({seeds,repo,maxPages=20,maxDepth=1}){
  const queue=seeds.map(url=>({url,depth:0})),seen=new Set(),robots=new Map();let indexed=0,skipped=0;
  while(queue.length&&seen.size<maxPages){
    const item=queue.shift();let url;
    try{url=safeUrl(item.url);}catch{skipped++;continue;}
    if(seen.has(url.href))continue;seen.add(url.href);
    if(!await allowedByRobots(url,robots)){skipped++;continue;}
    try{
      const result=await fetchText(url.href);
      if(!result){skipped++;continue;}
      const page=extract(result.body);
      if(!page.text){skipped++;continue;}
      await repo.upsertSearchDocument({url:url.href,host:url.hostname,title:page.title,text:page.text});
      indexed++;
      if(item.depth<maxDepth){
        for(const href of page.links){try{const next=safeUrl(new URL(href,url).href);if(next.hostname===url.hostname&&!seen.has(next.href))queue.push({url:next.href,depth:item.depth+1});}catch{}}
      }
    }catch{skipped++;}
  }
  return {visited:seen.size,indexed,skipped};
}
export function normalizeSearchQuery(value){return String(value??'').normalize('NFC').trim().replace(/\s+/g,' ').slice(0,180);}
