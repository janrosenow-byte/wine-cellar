-- Wine cellar: one table holding every wine, log entry and settings record.
-- Each row belongs to the signed-in user; row-level security keeps other users out.
create table if not exists public.cellar (
  user_id    uuid not null default auth.uid() references auth.users on delete cascade,
  kind       text not null check (kind in ('bottle','drunk','settings')),
  id         text not null,
  data       jsonb not null,
  deleted    boolean not null default false,
  updated_at timestamptz not null default now(),
  primary key (user_id, kind, id)
);
create index if not exists cellar_user_updated on public.cellar (user_id, updated_at);

alter table public.cellar enable row level security;
-- Only signed-in users reach the table through the API (and RLS limits them to their own rows).
revoke all on public.cellar from anon;
grant select, insert, update, delete on public.cellar to authenticated;
drop policy if exists "owner only" on public.cellar;
create policy "owner only" on public.cellar for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

-- Server time on every write, so devices can fetch only what changed.
create or replace function public.cellar_touch() returns trigger
language plpgsql set search_path = '' as $$
begin new.updated_at = clock_timestamp(); return new; end $$;
drop trigger if exists cellar_touch on public.cellar;
create trigger cellar_touch before insert or update on public.cellar
  for each row execute function public.cellar_touch();
