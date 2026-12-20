# Enable email reminders

The website includes opt-in renewal emails and custom date reminders. Delivery requires a deployed Supabase Edge Function, a scheduler and an email provider. Vercel alone does not activate them.

## 1. Prepare email delivery

Create a Resend account and create an API key with sending permission. For a first test, use `SubVerse <onboarding@resend.dev>` as the sender. This test sender can only deliver to the email address on your Resend account. For other users, verify a domain in Resend and use an address on that domain.

## 2. Configure private secrets

Generate a random scheduler secret locally in PowerShell.

```powershell
$bytes = New-Object byte[] 32
$rng = [System.Security.Cryptography.RandomNumberGenerator]::Create()
$rng.GetBytes($bytes)
$rng.Dispose()
[Convert]::ToBase64String($bytes)
```

Keep the generated value private. In Supabase Edge Functions → Secrets, add `CRON_SECRET` with that value, `RESEND_API_KEY` with the Resend key, and `REMINDER_FROM_EMAIL` with the sender. In Supabase Vault, create a secret named `subverse_cron_secret` containing the same value as `CRON_SECRET`. Never put these values in GitHub or send them in chat.

## 3. Create the delivery table

In the SubVerse Supabase project's SQL Editor, open a new query and run the contents of `supabase/reminders.sql`. Success with no rows is expected.

## 4. Deploy the worker

From the updated repository folder, with Node.js installed, run these commands in PowerShell. The login command opens Supabase authorization in your browser.

```powershell
npx supabase@latest login
npx supabase@latest functions deploy send-reminders --project-ref esrmozvewpuyniprsigg --no-verify-jwt
```

The function validates the private `x-cron-secret` header itself. Disabling the gateway JWT check is required for the scheduler's custom header.

## 5. Schedule checks

After the worker and Vault secret are ready, run `supabase/schedule-reminders.sql` in SQL Editor. This enables the required extensions and schedules an hourly check at minute 7 UTC. Check the Cron dashboard and Edge Function logs for errors.

## 6. Try it

Sign into SubVerse with Google. In Settings, enable Email reminders and choose the lead time and time zone. In Renewal Dates, add a custom reminder for today or a future date. The next hourly check sends reminders due that day. A custom reminder added after the final check of the day may be missed. Confirm the recipient matches your Resend test account when using the test sender.

Only signed-in, synced workspaces with email reminders enabled are checked. Renewal reminders are sent once per billing date within the selected lead window. Delivery failures are retried up to five times while the reminder is due. Email delivery depends on the provider and scheduler being available.
