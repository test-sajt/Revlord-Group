# Revlord Group — SEO nadogradnja

## Šta je promenjeno
- Zasebni naslovi, opisi, canonical URL i Open Graph/Twitter kartice.
- HTML pre-render javnih osnovnih i tematskih stranica u build-u (10 URL-ova), sa pravim internim linkovima i sadržajem dostupnim bez JavaScript-a.
- Šest tematskih stranica: Roblox, FiveM, izrada sajtova, Blender/3D, grafički dizajn i video montaža. Stranice opisuju oblasti, ne obećavaju dostupne stručnjake kada oglasa nema. Pretraga koristi postojeće filtere.
- Cloudflare Pages Functions vraća HTML za javne objavljene oglase i dinamički sitemap, koristeći samo javni Supabase publishable ključ i eksplicitni filter statusa. Na zatvorenim, privatnim i nepostojećim stranicama postavljen je noindex. Javne profile namerno ne indeksiramo automatski radi privatnosti. RLS ostaje nepromenjen.
- robots.txt i sitemap.xml nastaju u build-u; crawlerima nisu blokirani JS/CSS ni stranice sa noindex.
- Organization/WebSite JSON-LD; nema izmišljenih recenzija, cena, adresa ili JobPosting schema za neproverene oglase.
- WebP glavni baner: 259316 → 112908 bajtova (56,5% manji). Slika za deljenje 1200×630.
- EN/SR ostaje funkcionalan, ali jedna canonical adresa po stranici; posebne EN indeksabilne adrese nisu uvedene.

## Objava — Cloudflare Pages + GitHub
1. Sačuvaj backup trenutnog repozitorijuma. Prenesi kompletan sadržaj foldera iz ZIP-a u koren postojećeg GitHub repozitorijuma. **Obriši stari public/_redirects** (catch-all pravilo bi preusmeravalo na početni HTML); uključi novi `functions/`, `seo/`, `scripts/build-seo.mjs`, `public/_routes.json`, `public/_headers` i sve ostale izmenjene fajlove. Ne uploaduj node_modules, dist ni .env fajlove.
2. Cloudflare Pages → Settings: build `npm run build`, output `dist`, Node 22. Zadrži postojeće build promenljive za Supabase i prijavu. Postavi `VITE_SITE_URL=https://revlordservices.com` ako je to aktivni produkcijski domen. Ako je stvarni primarni domen drugi, koristi njega i uradi ponovni build. Nema izmene baze/migracije.
3. Proveri da su `VITE_SITE_URL`, `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY` dostupni i Pages Functions runtime-u (Settings → Variables and Secrets, Production). Samo publishable ključ, nikada service_role. Ako runtime nema Supabase konfiguraciju, javni oglasi se učitavaju kroz React, a sitemap ima samo 10 statičkih adresa.
4. Na Cloudflare-u proveri da je Pages Functions deployment uspešan. Ovo je Git-based Pages deployment, ne običan upload statičkog dist foldera. Proveri početnu, /services, /projects, /partners, /oblasti/roblox, objavljeni oglas, direktno osvežavanje /login, OAuth, panel, poruke, mobilni prikaz i /sitemap.xml. U slučaju greške vrati prethodni deployment.
5. Proveri da HTTPS i www/pages.dev varijante preusmeravaju na primarni domen; podesiti 301 u Cloudflare-u samo nakon potvrde da domen radi. Preview/staging ne oglašavati kao produkciju; Cloudflare preview noindex i pristup podesiti zasebno.
6. Google Search Console (https://search.google.com/search-console): dodaj Domain property za revlordservices.com, potvrdi TXT zapis u DNS-u, Sitemaps → sitemap.xml. URL Inspection → Test Live URL → Request Indexing za početnu, /services, /projects i važne tematske stranice. Proveri da sitemap ne sadrži nacrte/privatne URL-ove.

## Dalji SEO rast
- Fokus prvo: Revlord Group, Roblox developer, FiveM skriptovanje, freelance digitalne usluge, 3D modelovanje, izrada sajtova. Ovo su predložene teme na osnovu sadržaja sajta, ne potvrđeni obimi pretrage.
- Dodavati stvarne, korisne oglase i originalne vodiče, detaljne opise i portfolio; izbegavati masovno generisane prazne stranice, kupljene linkove i pretrpavanje ključnim rečima.
- Pratiti Search Console: indeksirane stranice, klikove, impresije, CTR, prosečnu poziciju, Core Web Vitals; PageSpeed Insights testirati nakon objave. Za velike kataloge proširiti sitemap na više datoteka (trenutni dinamički sitemap ima ograničenje do približno 49.000 oglasa).

## Provera i ograničenja
- `npm run check:seo` — prošli testovi HTML escaping-a, canonical, robots, sitemap i simuliranih edge ruta (bez prave baze).
- Sintaksna provera izmenjenih TSX fajlova je prošla. Puna `npm run build` provera nije završena: npm ci nije uspeo u okruženju izrade i nedostaju paketi/tipovi. Pre produkcijske objave obavezno proveriti Cloudflare build i gore navedene rute. Nije izvršeno povezivanje sa pravom bazom niti izmena živog sajta.
- Primarni domen je pretpostavljen prema nazivu revlordservices.com; proveri ga pre objave. Nisu potvrđeni trenutni rangovi, obim pretrage, indeksacija ni Lighthouse rezultati. Google pozicija se ne može garantovati.

Zvanična dokumentacija: https://developers.google.com/search/docs/crawling-indexing/javascript/javascript-seo-basics
