-- Additive migration. Configure the single authorized account in SQL Editor afterwards.
begin;
create table if not exists public.home_pin_settings (
  id integer primary key check (id = 1),
  manager_id uuid references auth.users(id) on delete set null,
  listing_id uuid references public.listings(id) on delete set null
);
alter table public.home_pin_settings enable row level security;
revoke all on public.home_pin_settings from public, anon, authenticated;
insert into public.home_pin_settings(id) values (1) on conflict (id) do nothing;

create or replace function public.home_pin_state() returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'listing_id', (select l.id from public.listings l where l.id = s.listing_id and l.status = 'published'),
    'can_manage', coalesce(s.manager_id = auth.uid(), false)
  ) from public.home_pin_settings s where s.id = 1;
$$;

create or replace function public.set_home_pin(target_listing uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null or not exists (select 1 from public.home_pin_settings where id=1 and manager_id=auth.uid()) then
    raise exception 'FORBIDDEN';
  end if;
  if target_listing is not null then
    perform 1 from public.listings where id=target_listing and status='published' for update;
    if not found then raise exception 'PIN_NOT_PUBLISHED'; end if;
  end if;
  update public.home_pin_settings set listing_id=target_listing where id=1 and manager_id=auth.uid();
  if not found then raise exception 'FORBIDDEN'; end if;
end;
$$;

-- Closing or unpublishing a listing removes its pin permanently.
create or replace function public.clear_unpublished_home_pin() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.status <> 'published' then
    update public.home_pin_settings set listing_id=null where id=1 and listing_id=new.id;
  end if;
  return new;
end;
$$;
drop trigger if exists clear_unpublished_home_pin on public.listings;
create trigger clear_unpublished_home_pin after update of status on public.listings
for each row when (old.status is distinct from new.status) execute function public.clear_unpublished_home_pin();
revoke all on function public.home_pin_state() from public, anon, authenticated;
revoke all on function public.set_home_pin(uuid) from public, anon, authenticated;
revoke all on function public.clear_unpublished_home_pin() from public, anon, authenticated;
grant execute on function public.home_pin_state() to anon, authenticated;
grant execute on function public.set_home_pin(uuid) to authenticated;
commit;
