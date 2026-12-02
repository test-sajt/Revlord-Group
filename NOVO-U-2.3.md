# Revlord Group 2.3 · šta je novo

Boje, logo, ime i baner platforme su ostali isti. Baza (SQL) nije menjana, pa **nema novih migracija**.

## Objava
Ovaj ZIP nema `dist` folder. Na Cloudflare Pages sa GitHub vezom samo zameni sadržaj repozitorijuma ovim fajlovima i objavi (`npm run build`, izlaz `dist`). Za direktno otpremanje prvo pokreni `npm ci && npm run build` i otpremi sadržaj foldera `dist`.

## Novo
- **Naši partneri**: nova stranica sa naslovom, brojačem aktivnih partnera, karticama sa pločicom za logo i oznakom "Partner". Cela kartica vodi na sajt partnera. Na početnoj su 4 partnera (na telefonu 2 u redu). Dodavanje, uređivanje i skrivanje radi kao pre.
- **Donja navigacija na telefonu** (Početna, Stručnjaci, Poslovi, Partneri, Prijava/Panel). Sakriva se dok je tastatura otvorena.
- **Početna**: nove sekcije "Za klijente / Za stručnjake" i "Česta pitanja", preuređen redosled sa ispravnom numeracijom (01–04), manji razmaci, ujednačene kartice istaknutih oglasa.
- **Podnožje**: dve kolone linkova, dugme "Na vrh".
- **Sjaj i dubina** u postojećoj zelenoj paleti: naslovi, dugmad, kartice, polja za unos, zaglavlje, meni. Nežne animacije pri skrolovanju (isključuju se u podešavanju "manje pokreta").
- **Telefon**: polja 16 px (iPhone ne zumira), veće zone za dodir, prijava u donjoj navigaciji umesto u zaglavlju, bez horizontalnog klizanja od 320 do 1920 px.
- **Prijava**: uvodni tekst i separator "ili imejlom". **404** stranica i **učitavanje** (spinner) su lepši.
- Linkovi `/#about` i `/#faq` pouzdano skrolaju do sekcije.
- `index.html`: SEO/OG tagovi, apple-touch-icon, `noscript` poruka.

## Izmenjeni fajlovi
`src/finish.css` (nov), `src/Editorial.tsx`, `src/Catalog.tsx`, `src/shell.tsx`, `src/main.tsx`, `src/ui.tsx`, `src/Account.tsx`, `index.html`.
