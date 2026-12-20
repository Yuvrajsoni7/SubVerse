-- Run in SQL Editor after workspaces.sql.
create table if not exists public.subverse_reminder_deliveries (
  user_id uuid not null references auth.users(id) on delete cascade,
  event_key text not null,
  attempts integer not null default 1,
  lease_until timestamptz,
  sent_at timestamptz,
  provider_id text,
  primary key (user_id, event_key)
);
alter table public.subverse_reminder_deliveries enable row level security;
revoke all on public.subverse_reminder_deliveries from public, anon, authenticated;
grant select, insert, update on public.subverse_reminder_deliveries to service_role;

create or replace function public.claim_subverse_reminder(p_user uuid, p_event text)
returns boolean language sql security definer set search_path = '' as $$
  with claimed as (
    insert into public.subverse_reminder_deliveries(user_id, event_key, lease_until)
    values (p_user, p_event, now() + interval '15 minutes')
    on conflict (user_id, event_key) do update
      set attempts = subverse_reminder_deliveries.attempts + 1,
          lease_until = now() + interval '15 minutes'
      where subverse_reminder_deliveries.sent_at is null
        and (subverse_reminder_deliveries.lease_until is null or subverse_reminder_deliveries.lease_until < now())
        and subverse_reminder_deliveries.attempts < 5
    returning 1
  ) select exists(select 1 from claimed);
$$;
revoke all on function public.claim_subverse_reminder(uuid, text) from public, anon, authenticated;
grant execute on function public.claim_subverse_reminder(uuid, text) to service_role;
