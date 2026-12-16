alter table public.profiles
  add column if not exists game_data jsonb not null default '{}'::jsonb;

alter table public.profiles
  drop constraint if exists profiles_game_data_object;
alter table public.profiles
  add constraint profiles_game_data_object
  check (jsonb_typeof(game_data) = 'object');

grant update (game_data) on public.profiles to authenticated;
