-- Run only after deploying send-reminders and configuring the Vault secret.
create extension if not exists pg_cron;
create extension if not exists pg_net with schema extensions;

select cron.schedule(
  'subverse-email-reminders',
  '7 * * * *',
  $job$
    select net.http_post(
      url := 'https://esrmozvewpuyniprsigg.supabase.co/functions/v1/send-reminders',
      headers := jsonb_build_object(
        'Content-Type', 'application/json',
        'x-cron-secret', (select decrypted_secret from vault.decrypted_secrets where name = 'subverse_cron_secret')
      ),
      body := '{}'::jsonb,
      timeout_milliseconds := 120000
    )
    where exists (select 1 from vault.decrypted_secrets where name = 'subverse_cron_secret');
  $job$
);
