create table if not exists public.case_catalog (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null unique,
  category text not null,
  item_count integer not null check (item_count >= 0),
  price_vc integer not null check (price_vc >= 0),
  emoji text not null default '🎁',
  glow text not null default '#315a9a',
  verified boolean not null default false,
  source_count integer not null default 0,
  updated_at timestamptz not null default now()
);
alter table public.case_catalog drop constraint if exists case_catalog_name_key;
create table if not exists public.case_items (
  id uuid primary key default gen_random_uuid(),
  case_id uuid not null references public.case_catalog(id) on delete cascade,
  position integer not null check (position >= 0),
  item_name text not null,
  emoji text not null default '🔫',
  price_vc integer not null default 0 check (price_vc >= 0),
  rarity_color text not null default '#a35cff',
  image_url text not null default '',
  unique (case_id, position)
);
create index if not exists case_items_case_id_idx on public.case_items(case_id);
create index if not exists case_catalog_category_idx on public.case_catalog(category);
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text not null unique check (username ~ '^[a-z0-9_]{3,20}$'),
  created_at timestamptz not null default now()
);
alter table public.case_catalog enable row level security;
alter table public.case_items enable row level security;
alter table public.profiles enable row level security;
drop policy if exists "Public can read case catalog" on public.case_catalog;
create policy "Public can read case catalog" on public.case_catalog for select to anon, authenticated using (true);
drop policy if exists "Public can read case items" on public.case_items;
create policy "Public can read case items" on public.case_items for select to anon, authenticated using (true);
drop policy if exists "Users can read their own profile" on public.profiles;
create policy "Users can read their own profile" on public.profiles for select to authenticated using ((select auth.uid()) = id);
grant select on public.case_catalog to anon, authenticated;
grant select on public.case_items to anon, authenticated;
grant select on public.profiles to authenticated;
create or replace function public.handle_new_case_battle_user()
returns trigger language plpgsql security definer set search_path = ''
as $$
declare requested_username text;
begin
  requested_username := lower(coalesce(new.raw_user_meta_data ->> 'username', split_part(new.email, '@', 1)));
  insert into public.profiles (id, username) values (new.id, requested_username);
  return new;
end;
$$;
revoke all on function public.handle_new_case_battle_user() from public, anon, authenticated;
drop trigger if exists on_case_battle_auth_user_created on auth.users;
create trigger on_case_battle_auth_user_created after insert on auth.users
for each row execute procedure public.handle_new_case_battle_user();
