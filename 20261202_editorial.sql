-- Run after 20261201_home_pin.sql and the reviews migration.
begin;
create table if not exists public.editorial_owner (
  singleton boolean primary key default true check(singleton),
  user_id uuid unique not null references auth.users(id) on delete cascade
);
create table if not exists public.editorial_rights (
  user_id uuid primary key references auth.users(id) on delete cascade,
  pins boolean not null, partners boolean not null
);
create table if not exists public.featured_slots (
  position integer primary key check(position between 1 and 3),
  listing_id uuid unique not null references public.listings(id) on delete cascade
);
alter table public.editorial_owner enable row level security;
alter table public.editorial_rights enable row level security;
alter table public.featured_slots enable row level security;
revoke all on public.editorial_owner,public.editorial_rights,public.featured_slots from public,anon,authenticated;
grant select on public.featured_slots to anon,authenticated;
drop policy if exists published_featured on public.featured_slots;
create policy published_featured on public.featured_slots for select using
(exists(select 1 from public.listings l where l.id=listing_id and l.status='published'));

-- Move legacy values once, clearing their previous authority in the same transaction.
insert into public.editorial_rights select manager_id,true,false from public.home_pin_settings
where manager_id is not null on conflict(user_id) do nothing;
insert into public.featured_slots select 1,l.id from public.home_pin_settings s
join public.listings l on l.id=s.listing_id and l.status='published' on conflict do nothing;
update public.home_pin_settings set manager_id=null,listing_id=null where id=1;
revoke execute on function public.set_home_pin(uuid) from authenticated,anon,public;

create or replace function public.editorial_access() returns jsonb language sql stable security definer set search_path='' as $$
  with rights as (select exists(select from public.editorial_owner where user_id=auth.uid()) as owner)
  select jsonb_build_object('owner',owner,'pins',owner or coalesce(r.pins,false),'partners',owner or coalesce(r.partners,false))
  from rights left join public.editorial_rights r on r.user_id=auth.uid()
$$;
create or replace function public.editorial_grant(member uuid,allow_pins boolean,allow_partners boolean,moderator boolean)
returns void language plpgsql security definer set search_path='' as $$
begin
  if not exists(select from public.editorial_owner where user_id=auth.uid()) then raise exception 'FORBIDDEN'; end if;
  if member=auth.uid() then raise exception 'OWNER_PROTECTED'; end if;
  insert into public.editorial_rights values(member,allow_pins,allow_partners)
    on conflict(user_id) do update set pins=excluded.pins,partners=excluded.partners;
  if moderator then insert into public.admins values(member) on conflict do nothing;
  else delete from public.admins where user_id=member; end if;
end $$;
create or replace function public.editorial_members(term text) returns table(id uuid,name text,pins boolean,partners boolean,moderator boolean)
language sql stable security definer set search_path='' as $$
  select p.id,p.name,coalesce(r.pins,false),coalesce(r.partners,false),a.user_id is not null
  from public.profiles p left join public.editorial_rights r on r.user_id=p.id left join public.admins a on a.user_id=p.id
  where exists(select from public.editorial_owner where user_id=auth.uid()) and p.id<>auth.uid()
    and (p.name ilike '%'||left(term,100)||'%' or p.id::text=term)
  order by (coalesce(r.pins,false) or coalesce(r.partners,false) or a.user_id is not null) desc,p.name,p.id limit 50
$$;
create or replace function public.save_featured(previous_ids uuid[], next_ids uuid[]) returns void
language plpgsql security definer set search_path='' as $$
declare current_ids uuid[];
begin
  if not (public.editorial_access()->>'pins')::boolean then raise exception 'FORBIDDEN'; end if;
  if next_ids is null or cardinality(next_ids)>3 or cardinality(next_ids)<>(select count(distinct id) from unnest(next_ids) id)
  then raise exception 'INVALID_PINS'; end if;
  perform l.id from public.listings l where l.id=any(next_ids) order by l.id for update;
  if cardinality(next_ids)<>(select count(*) from public.listings where id=any(next_ids) and status='published')
  then raise exception 'PIN_NOT_PUBLISHED'; end if;
  perform pg_advisory_xact_lock(74120261);
  select coalesce(array_agg(listing_id order by position),'{}') into current_ids from public.featured_slots;
  if previous_ids is distinct from current_ids then raise exception 'PINS_CHANGED'; end if;
  delete from public.featured_slots;
  insert into public.featured_slots select n,id from unnest(next_ids) with ordinality as x(id,n);
end $$;
create or replace function public.cleanup_featured() returns trigger language plpgsql security definer set search_path='' as $$
begin
  if new.status<>'published' then delete from public.featured_slots where listing_id=new.id; end if;
  return new;
end $$;
drop trigger if exists editorial_cleanup on public.listings;
create trigger editorial_cleanup after update of status on public.listings for each row execute function public.cleanup_featured();
create or replace function public.featured_cards() returns jsonb language sql stable security invoker set search_path='' as $$
  select coalesce(jsonb_agg(jsonb_build_object('l',to_jsonb(l),'p',to_jsonb(p),'stat',to_jsonb(s)) order by f.position),'[]')
  from public.featured_slots f join public.listings l on l.id=f.listing_id and l.status='published'
  left join public.profiles p on p.id=l.owner_id left join public.listing_review_stats s on s.listing_id=l.id
$$;
create or replace function public.find_pin_candidates(term text,kind_filter text) returns table(id uuid,title text,author text,kind text,category text)
language sql stable security invoker set search_path='' as $$
 select l.id,l.title,p.name,l.kind,l.category from public.listings l join public.profiles p on p.id=l.owner_id
 where (public.editorial_access()->>'pins')::boolean and l.status='published' and (kind_filter='' or l.kind=kind_filter)
 and (l.title ilike '%'||left(term,100)||'%' or p.name ilike '%'||left(term,100)||'%')
 order by l.created_at desc,l.id limit 40
$$;
create table if not exists public.brand_partners (
 id uuid primary key default gen_random_uuid(), name text not null check(length(trim(name)) between 1 and 80),
 logo text not null default '' check(logo='' or logo ~ '^[0-9a-f-]{36}/[0-9a-f-]{36}\.webp$'),
 website text not null default '' check(website='' or website ~ '^https?://[^[:space:]]+$'),
 visible boolean not null default true, position integer not null default 10 check(position between 0 and 9999)
);
insert into public.brand_partners(id,name) values('00000000-0000-4000-8000-000000000001','WP_Studio') on conflict do nothing;
alter table public.brand_partners enable row level security;
revoke all on public.brand_partners from anon,authenticated,public;
grant select on public.brand_partners to anon,authenticated;
grant insert,update on public.brand_partners to authenticated;
drop policy if exists partners_read on public.brand_partners;
create policy partners_read on public.brand_partners for select using(visible or (public.editorial_access()->>'partners')::boolean);
drop policy if exists partners_manage on public.brand_partners;
create policy partners_manage on public.brand_partners for all to authenticated using((public.editorial_access()->>'partners')::boolean)
with check((public.editorial_access()->>'partners')::boolean);
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values('partner-logos','partner-logos',true,4194304,array['image/webp','image/jpeg','image/png']) on conflict(id) do nothing;
drop policy if exists partner_logo_insert on storage.objects;
create policy partner_logo_insert on storage.objects for insert to authenticated with check
(bucket_id='partner-logos' and (storage.foldername(name))[1]=auth.uid()::text and (public.editorial_access()->>'partners')::boolean);
revoke all on function public.editorial_members(text),public.editorial_grant(uuid,boolean,boolean,boolean),public.save_featured(uuid[],uuid[]),public.find_pin_candidates(text,text),public.cleanup_featured() from public,anon,authenticated;
grant execute on function public.editorial_members(text),public.editorial_grant(uuid,boolean,boolean,boolean),public.save_featured(uuid[],uuid[]),public.find_pin_candidates(text,text) to authenticated;
grant execute on function public.editorial_access(),public.featured_cards() to anon,authenticated;
commit;
