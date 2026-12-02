# Revlord Group 2.2 · nadogradnja postojećeg sajta

## 1. Ažuriraj bazu pre objave

U postojećem Revlord Supabase projektu otvori **SQL Editor → New query**. Ako ranije nisi primenio migraciju za jedan pin, pokreni `supabase/migrations/20261201_home_pin.sql`. Zatim pokreni ceo sadržaj **`supabase/migrations/20261202_editorial.sql`**. Ovaj postupak pretpostavlja postojeću Revlord bazu sa novembarskim migracijama za redizajn, ocene i live chat. Na postojećoj bazi preskoči `schema.sql`. Nova migracija čuva oglase, profile, poruke i postojeće članstvo moderatora. Prenosi stari pin i njegovo ovlašćenje, dodaje skladište logotipa i početni unos WP_Studio.

## 2. Jednom odredi vlasnički nalog

U **Authentication → Users** pronađi baš svoj nalog i kopiraj njegov **User UID**. U novom SQL upitu zameni `TVOJ-USER-UID` stvarnom vrednošću pa pokreni:

```sql
insert into public.editorial_owner (user_id)
values ('TVOJ-USER-UID'::uuid)
on conflict (singleton) do nothing;
```

Proveri rezultat pomoću `select user_id from public.editorial_owner;`. Samo taj nalog dodeljuje prava iz panela. Moderacija razgovora pripada posebno određenim moderatorima u tabeli admins. Postojeći članovi te tabele zadržavaju svoj pristup.

## 3. Objavi na istom Cloudflare Pages projektu

**Preporučeni način za postojeći sajt sa GitHub vezom:** raspakuj projekat i ažuriraj sadržaj postojećeg repozitorijuma. Direktorijum sa `package.json` je koren projekta. Ostavi trenutne Pages promenljive za produkciju, uključujući `VITE_EMAIL_AUTH` i `VITE_VAPID_PUBLIC_KEY` ako ih koristiš. Komanda za build je `npm run build`, izlaz je `dist`. Posle objave otvori domen i osveži stranicu.

**Ako koristiš direktno otpremanje:** u ZIP-u se nalazi i izgrađeni `dist` sa postojećom javnom konfiguracijom Revlord Supabase projekta. Za direktno otpremanje odaberi sadržaj tog foldera, sa `index.html` na vrhu. Ova kopija nema ugrađen VAPID ključ. Ako koristiš web push ili drugačije postavke prijave, izgradi `dist` sa trenutnim produkcijskim promenljivama pre otpremanja. Privatni ključevi i lozinke se unose samo na odgovarajućim servisima.

## 4. Koristi nove opcije

- **Odobravanje:** ☰ → Admin panel → Administratori. Pronađi člana po imenu ili UUID-u, proveri ID i čekiraj željena ovlašćenja. Uklanjanje oznake ukida to pravo. Član može da osveži stranicu odmah nakon odobrenja.
- **Pinovanje:** ☰ → Admin panel → Istaknuti oglasi. Izaberi objavljen posao ili uslugu. Do tri oglasa mogu biti istaknuta. Kada su sva mesta zauzeta, biraš koji oglas menjaš. Gore i Dole menjaju redosled. Možeš i direktno sa detalja oglasa. Zatvaranje ili brisanje oglasa ga sklanja sa početne.
- **Partneri:** ☰ → Naši partneri → Dodaj partnera. Unesi ime i odaberi sliku iz galerije (JPG, PNG ili WebP do 4 MB). Sajt je opcion. Manji broj redosleda se prikazuje prvi. Sakriveni partneri ostaju dostupni uredniku.
- **Mobilna pretraga:** na početnoj izaberi Stručnjaci ili Poslovi i upiši pojam. Prvi izbor otvara usluge, drugi poslove.
- **Provera posle objave:** prvo se prijavi kao vlasnik i odobri jedan probni nalog samo za partnere. Proveri dodavanje slike, skrivanje i javni prikaz. Zatim zakači objavljen oglas kao vlasnik i proveri početnu kao običan član.

Za lokalni razvoj koristi Node 22 ili 24, napravi `.env.local` prema aktuelnim postavkama sajta, pa pokreni `npm ci` i `npm run dev`. Za lokalnu proveru nove migracije pokreni `node tests/check-editorial.mjs`. Test koristi zasebnu bazu u memoriji.

