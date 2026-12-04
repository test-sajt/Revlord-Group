export const DEFAULT_ORIGIN = 'https://revlordservices.com';
export function originOf(value) {
  try { const u = new URL(value || DEFAULT_ORIGIN); if(u.protocol==='https:' && !u.username && !u.password) return u.origin; } catch {}
  return DEFAULT_ORIGIN;
}
export const escapeHtml = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export const clean = value => String(value ?? '').replace(/\s+/g,' ').trim();
export function shorten(value, max=155) { const text=clean(value); if(text.length<=max)return text; return text.slice(0,max-1).replace(/\s+\S*$/,'')+'…'; }
export function listingMeta(row, origin) {
  const path=`/${row.kind==='project'?'projects':'services'}/${row.id}`;
  const heading=clean(row.title);
  return {path, heading, title:shorten(heading,60)+' | Revlord Group',description:shorten(row.body)||heading, canonical:origin+path};
}
export function xmlSitemap(origin, paths) {return '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'+[...new Set(paths)].map(p=>`  <url><loc>${escapeHtml(origin+p)}</loc></url>`).join('\n')+'\n</urlset>\n';}
export function render(template,meta,body,origin,{noindex=false,schema=null}={}) {
  const e=escapeHtml, canonical=meta.canonical || (meta.path ? origin+meta.path : '');
  const tags=[`<title>${e(meta.title)}</title>`,`<meta name="description" content="${e(meta.description)}">`,...(canonical?[`<link rel="canonical" href="${e(canonical)}">`,`<meta property="og:url" content="${e(canonical)}">`]:[]),`<meta name="robots" content="${noindex?'noindex,follow':'index,follow,max-image-preview:large'}">`,`<meta property="og:title" content="${e(meta.title)}">`,`<meta property="og:description" content="${e(meta.description)}">`,`<meta property="og:image" content="${origin}/art/revlord-og.jpg">`,`<meta name="twitter:title" content="${e(meta.title)}">`,`<meta name="twitter:description" content="${e(meta.description)}">`,`<meta name="twitter:image" content="${origin}/art/revlord-og.jpg">`,...(schema?[`<script type="application/ld+json" id="rg-seo-schema">${JSON.stringify(schema).replace(/</g,'\\u003c')}</script>`]:[])].join('\n');
  return template.replace('<!-- SEO_HEAD -->',()=>tags).replace('<!-- SEO_BODY -->',()=>body);
}
export function fallback(heading,description,extra='') {return `<div class="seo-fallback"><header><a href="/">REVLORD GROUP</a></header><main><h1>${escapeHtml(heading)}</h1><p>${escapeHtml(description)}</p>${extra}<nav><a href="/services">Digitalne usluge</a> · <a href="/projects">Freelance poslovi</a> · <a href="/partners">Partneri</a></nav></main></div>`;}
