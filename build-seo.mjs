import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {loadEnv} from 'vite';
import {originOf,escapeHtml,render,fallback,xmlSitemap} from '../seo/shared.mjs';
const pages=JSON.parse(await readFile('seo/pages.json','utf8'));
const topics=JSON.parse(await readFile('seo/topics.json','utf8'));
const env={...loadEnv('production',process.cwd(),''),...process.env};
const origin=originOf(env.VITE_SITE_URL);
const template=await readFile('dist/index.html','utf8');
if(!template.includes('<!-- SEO_HEAD -->')||!template.includes('<!-- SEO_BODY -->'))throw Error('SEO template placeholders missing');
const e=escapeHtml;
const topicLinks='<h2>Digitalne oblasti</h2><ul>'+topics.map(t=>`<li><a href="/oblasti/${t.slug}">${e(t.title)}</a></li>`).join('')+'</ul>';
const schema={'@context':'https://schema.org','@graph':[{'@type':'Organization','@id':origin+'/#organization',name:'Revlord Group',url:origin+'/',logo:origin+'/icons/revlord-512.png'},{'@type':'WebSite','@id':origin+'/#website',name:'Revlord Group',url:origin+'/',inLanguage:'sr-Latn',publisher:{'@id':origin+'/#organization'}}]};
async function save(path,html){const file=path==='/'?'dist/index.html':`dist${path}.html`;await mkdir(file.slice(0,file.lastIndexOf('/')),{recursive:true});await writeFile(file,html);}
for(const page of Object.values(pages))await save(page.path,render(template,page,fallback(page.heading,page.description,page.path==='/partners'?'':topicLinks),origin,{schema:page.path==='/'?schema:null}));
for(const topic of topics){const path='/oblasti/'+topic.slug;const meta={path,title:topic.title+' | Revlord Group',description:topic.description};await save(path,render(template,meta,fallback(topic.title,topic.description,`<h2>Kako pripremiti saradnju</h2><p>${e(topic.guide)}</p><p><a href="/services?q=${encodeURIComponent(topic.query)}">Pregledaj usluge</a> · <a href="/projects?q=${encodeURIComponent(topic.query)}">Pregledaj projekte</a></p>${topicLinks}`),origin));}
// Edge template must keep markers; use static asset inaccessible to index via header.
await writeFile('dist/seo-template.txt',template);
await writeFile('dist/404.html',render(template,{title:'Stranica nije dostupna | Revlord Group',description:'Tražena stranica nije dostupna.'},fallback('Stranica nije dostupna','Tražena stranica nije dostupna.'),origin,{noindex:true}));
const paths=[...Object.values(pages).map(x=>x.path),...topics.map(t=>'/oblasti/'+t.slug)];
await writeFile('dist/sitemap.xml',xmlSitemap(origin,paths));
await writeFile('dist/robots.txt',`User-agent: *\nAllow: /\nSitemap: ${origin}/sitemap.xml\n`);
console.log(`SEO: ${paths.length} static routes, sitemap and metadata generated for ${origin}`);
