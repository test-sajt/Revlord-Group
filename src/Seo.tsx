import {useEffect,useLayoutEffect} from 'react';
import pages from '../seo/pages.json';
import topics from '../seo/topics.json';
import {Link,useSite} from './ui';
import type {Listing,Lang} from './types';
const origin=(()=>{try{const u=new URL((import.meta as any).env.VITE_SITE_URL||'https://revlordservices.com');if(u.protocol==='https:'&&!u.username&&!u.password)return u.origin;}catch{}return 'https://revlordservices.com';})();
const text=(s:string,max=155)=>{const v=s.replace(/\s+/g,' ').trim();return v.length>max?v.slice(0,max-1).replace(/\s+\S*$/,'')+'…':v;};
function meta(key:string,value:string,property=false){const attr=property?'property':'name';let el=document.head.querySelector<HTMLMetaElement>(`meta[${attr}="${key}"]`);if(!el){el=document.createElement('meta');el.setAttribute(attr,key);document.head.append(el);}el.content=value;}
function apply(title:string,description:string,path?:string,noindex=false){
 document.title=title;meta('description',description);meta('robots',noindex?'noindex,follow':'index,follow,max-image-preview:large');
 meta('og:title',title,true);meta('og:description',description,true);meta('og:image',origin+'/art/revlord-og.jpg',true);meta('twitter:title',title);meta('twitter:description',description);meta('twitter:image',origin+'/art/revlord-og.jpg');
 let canonical=document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
 if(path){if(!canonical){canonical=document.createElement('link');canonical.rel='canonical';document.head.append(canonical);}canonical.href=origin+path;meta('og:url',origin+path,true);}else{canonical?.remove();document.head.querySelector('meta[property="og:url"]')?.remove();}
}
export function useRouteSeo(url:URL,lang:Lang){useLayoutEffect(()=>{
 const path=url.pathname.replace(/\/$/,'')||'/';const page=Object.values(pages).find(p=>p.path===path);const topic=topics.find(t=>path==='/oblasti/'+t.slug);const en=lang==='en';
 document.getElementById('rg-seo-schema')?.remove();
 meta('og:locale',en?'en_US':'sr_RS',true);
 if(page){apply(en?page.titleEn:page.title,en?page.descriptionEn:page.description,page.path,url.searchParams.has('thread'));
 if(path==='/'){const s=document.createElement('script');s.id='rg-seo-schema';s.type='application/ld+json';s.textContent=JSON.stringify({'@context':'https://schema.org','@graph':[{'@type':'Organization','@id':origin+'/#organization',name:'Revlord Group',url:origin+'/',logo:origin+'/icons/revlord-512.png'},{'@type':'WebSite','@id':origin+'/#website',name:'Revlord Group',url:origin+'/',inLanguage:en?'en':'sr-Latn',publisher:{'@id':origin+'/#organization'}}]});document.head.append(s);}return;}
 if(topic){apply((en?topic.titleEn:topic.title)+' | Revlord Group',en?topic.descriptionEn:topic.description,path);return;}
 const detail=/^\/(services|projects)\/[0-9a-f-]{36}$/i.test(path);
 if(detail && document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]')?.href===origin+path)return;
 apply('Revlord Group | '+(en?'Digital services':'Digitalne usluge'),en?'Digital services and freelance projects.':'Digitalne usluge i freelance projekti.',undefined,!detail);
 },[url.pathname,url.search,lang]);}
export function ListingSeo({listing}:{listing:Listing}){const {lang,url}=useSite();useEffect(()=>{const title=text(listing.title,60)+' | Revlord Group';const path=`/${listing.kind==='project'?'projects':'services'}/${listing.id}`;if(listing.status==='published')apply(title,text(listing.body)||text(listing.title),path);else apply(title,lang==='en'?'Listing unavailable for new enquiries.':'Oglas nije otvoren za nove upite.',undefined,true);},[listing,lang,url.search]);return null;}
export function TopicLinks(){const {lang,t}=useSite();return <section className="wrap rg-seo-topics"><h2>{t('Istraži digitalne oblasti','Explore digital disciplines')}</h2><div className="rg-seo-links">{topics.map(topic=><Link key={topic.slug} to={'/oblasti/'+topic.slug}>{lang==='en'?topic.titleEn:topic.title}</Link>)}</div></section>;}
export function TopicPage({slug}:{slug:string}){const {t,lang}=useSite();const topic=topics.find(x=>x.slug===slug);if(!topic)return null;return <><section className="wrap page narrow rg-seo-topic"><Link to="/">{t('Početna','Home')}</Link><h1>{lang==='en'?topic.titleEn:topic.title}</h1><p className="lead">{lang==='en'?topic.descriptionEn:topic.description}</p><h2>{t('Kako pripremiti saradnju','How to prepare for collaboration')}</h2><p>{lang==='en'?topic.guideEn:topic.guide}</p><div className="rg-final-actions"><Link className="primary" to={'/services?q='+encodeURIComponent(topic.query)}>{t('Pregledaj usluge','Browse services')}</Link><Link className="rg-outline-cta" to={'/projects?q='+encodeURIComponent(topic.query)}>{t('Pregledaj projekte','Browse projects')}</Link></div></section><TopicLinks/></>;}
export const isTopic=(slug:string)=>topics.some(t=>t.slug===slug);

export function MissingSeo(){const {lang}=useSite();useEffect(()=>{apply((lang==='en'?'Page unavailable':'Stranica nije dostupna')+' | Revlord Group',lang==='en'?'The requested page is unavailable.':'Tražena stranica nije dostupna.',undefined,true);},[lang]);return null;}
