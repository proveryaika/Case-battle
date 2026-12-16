alter table public.profiles
  add column if not exists coins integer not null default 0;

alter table public.profiles
  drop constraint if exists profiles_coins_nonnegative;
alter table public.profiles
  add constraint profiles_coins_nonnegative check (coins >= 0);

create or replace function public.handle_new_case_battle_user()
returns trigger language plpgsql security definer set search_path = ''
as $$
declare requested_username text;
begin
  requested_username := lower(coalesce(new.raw_user_meta_data ->> 'username', split_part(new.email, '@', 1)));
  insert into public.profiles (id, username, coins)
  values (new.id, requested_username, 20);
  return new;
end;
$$;

drop policy if exists "Users can update their own coin balance" on public.profiles;
create policy "Users can update their own coin balance"
  on public.profiles for update to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

grant update (coins) on public.profiles to authenticated;
