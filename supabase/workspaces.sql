-- Run once in the Supabase SQL Editor for this project.
create table if not exists public.subverse_workspaces (
  user_id uuid primary key references auth.users(id) on delete cascade,
  state jsonb not null check (jsonb_typeof(state) = 'object'),
  revision bigint not null default 1 check (revision > 0)
);

alter table public.subverse_workspaces enable row level security;
revoke all on table public.subverse_workspaces from anon;
grant select, insert, update on table public.subverse_workspaces to authenticated;

drop policy if exists "Read own workspace" on public.subverse_workspaces;
create policy "Read own workspace" on public.subverse_workspaces
  for select to authenticated using ((select auth.uid()) = user_id);
drop policy if exists "Insert own workspace" on public.subverse_workspaces;
create policy "Insert own workspace" on public.subverse_workspaces
  for insert to authenticated with check ((select auth.uid()) = user_id);
drop policy if exists "Update own workspace" on public.subverse_workspaces;
create policy "Update own workspace" on public.subverse_workspaces
  for update to authenticated using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
