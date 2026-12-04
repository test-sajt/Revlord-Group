import {originOf,render,fallback,escapeHtml,listingMeta,xmlSitemap} from '../seo/shared.mjs';
import pages from '../seo/pages.json' with {type:'json'};
import topics from '../seo/topics.json' with {type:'json'};
const staticPaths=[...Object.values(pages).map(p=>p.path),...topics.map(t=>'/oblasti/'+t.slug)];
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const neutral={title:'Revlord Group | Digitalne usluge',description:'Platforma za digitalne usluge i freelance projekte.'};
const privatePaths=/^\/(login|register|panel|preferences|admin|account\/(edit|portfolio)|auth\/(callback|reset)|new\/(service|project)|projects\/new|edit\/[^/]+|talent\/[^/]+|listing\/[^/]+)$/;
function config(env){const base=env.VITE_SUPABASE_URL,key=env.VITE_SUPABASE_PUBLISHABLE_KEY;try{if(new URL(base).protocol==='https:'&&key?.startsWith('sb_publishable_'))return {base:base.replace(/\/$/,''),key};}catch{}return null;}
async function listings(cfg,params){const res=await fetch(cfg.base+'/rest/v1/listings?'+new URLSearchParams(params),{headers:{apikey:cfg.key,Accept:'application/json'},signal:AbortSignal.timeout(5000)});if(!res.ok)throw Error('Public catalogue unavailable');return res.json();}
async function asset(ctx,path){return ctx.env.ASSETS.fetch(new Request(new URL(path,ctx.request.url)));}
async function page(ctx,meta,body,origin,noindex=false,status=200){const r=await asset(ctx,'/seo-template.txt');if(!r.ok)return new Response('Page temporarily unavailable',{status:503,headers:{'Retry-After':'60'}});const html=render(await r.text(),meta,body,origin,{noindex});return new Response(ctx.request.method==='HEAD'?null:html,{status,headers:{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store',...(noindex?{'X-Robots-Tag':'noindex, follow'}:{})}});}
export async function onRequest(ctx){
 const {request,env}=ctx; if(!['GET','HEAD'].includes(request.method))return ctx.next();
 const url=new URL(request.url),path=url.pathname.replace(/\/$/,'')||'/';const origin=originOf(env.VITE_SITE_URL);const cfg=config(env);
 if(path==='/sitemap.xml'){
  if(!cfg)return ctx.next();
  try{const paths=[...staticPaths];for(let offset=0;offset<49000;offset+=500){const rows=await listings(cfg,{select:'id,kind',status:'eq.published',order:'id.asc',limit:'500',offset:String(offset)});for(const row of rows)if(uuid.test(row.id)&&['service','project'].includes(row.kind))paths.push(`/${row.kind==='project'?'projects':'services'}/${row.id}`);if(rows.length<500)break;}return new Response(request.method==='HEAD'?null:xmlSitemap(origin,paths),{headers:{'Content-Type':'application/xml; charset=utf-8','Cache-Control':'public, max-age=300'}});}catch{return ctx.next();}
 }
 if(path==='/'&&url.searchParams.has('thread'))return page(ctx,neutral,fallback('Revlord Group',neutral.description),origin,true);
 if(staticPaths.includes(path))return ctx.next();
 if(path==='/seo-template.txt'||path==='/app-shell.html'||path==='/app-shell')return new Response('Not found',{status:404,headers:{'X-Robots-Tag':'noindex'}});
 if(privatePaths.test(path))return page(ctx,neutral,fallback('Revlord Group',neutral.description),origin,true);
 const match=path.match(/^\/(services|projects)\/([^/]+)$/);
 if(match&&uuid.test(match[2])){
  if(!cfg)return page(ctx,neutral,fallback('Revlord Group',neutral.description),origin);
  try{const [row]=await listings(cfg,{select:'id,kind,status,title,body',id:'eq.'+match[2],kind:'eq.'+(match[1]==='services'?'service':'project'),status:'in.(published,closed)',limit:'1'});
   if(!row)return page(ctx,neutral,fallback('Oglas nije dostupan','Oglas nije javno objavljen ili je uklonjen.'),origin,true,404);
   if(row.status!=='published')return page(ctx,neutral,fallback('Oglas nije otvoren','Ovaj oglas nije otvoren za nove upite.'),origin,true);
   const meta=listingMeta(row,origin);return page(ctx,meta,fallback(meta.heading,meta.description,`<p>${escapeHtml(row.body)}</p>`),origin);
  }catch{return page(ctx,neutral,fallback('Revlord Group',neutral.description),origin,false,503);}
 }
 if(/\.[a-z0-9]+$/i.test(path))return ctx.next();
 return page(ctx,{title:'Stranica nije dostupna | Revlord Group',description:'Tražena stranica nije dostupna.'},fallback('Stranica nije dostupna','Tražena stranica nije dostupna.'),origin,true,404);
}
