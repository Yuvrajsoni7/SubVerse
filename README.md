# SubVerse

**A cosmic workspace for managing subscriptions.**

Track recurring plans, understand spending, and stay ahead of renewals in a pixel-inspired interface. SubVerse keeps the user in control of the plans and usage estimates they enter.

**[Open SubVerse](https://subverseofficial.vercel.app/)** · [Project setup](#local-development) · [Email setup](REMINDERS_SETUP.md)

## Features

| Area | What you can do |
| --- | --- |
| Plan management | Add, edit, search, filter, and remove plans with prices, billing cycles, renewal dates, status, seats, and notes. |
| Spending analytics | View monthly and yearly equivalents, category breakdowns, a six-month billing estimate, and cost per use. |
| Renewal calendar | Review upcoming billing dates and create custom date reminders. |
| Email reminders | Opt in to renewal and custom-date emails, choose a lead time and time zone, and manage preferences in Settings. |
| Google sign-in | Sync a workspace across devices with Supabase Auth and private, user-scoped storage. |
| Guided experience | Explore a four-chapter animated guide, a portal transition, cosmic cursor effects, and optional interface sounds. |
| Workspace export | Download plans and preferences as JSON from Settings. |

Analytics are estimates based on user-entered data. SubVerse does not connect to subscription providers or make payments. Seat totals represent plan seats and can include the same person more than once.

## How it works

- **Frontend** — Static HTML, CSS, and JavaScript serve the landing page and workspace on Vercel.
- **Authentication and storage** — Supabase handles Google OAuth and stores each signed-in user's workspace. Row Level Security restricts access to the owner. Guests can use browser storage.
- **Email delivery** — A Supabase Edge Function checks opted-in workspaces on an hourly Cron schedule and sends due reminders through Resend. Delivery records help prevent duplicate sends.

The email worker and scheduler must be configured in Supabase. A test sender can deliver only to the Resend account email. Sending to other recipients requires a verified sender domain.

## Local development

Requirements

- Node.js 20 or later for the local HTTP server and Supabase CLI.
- A Supabase project and Google OAuth configuration to test sign-in and cloud sync.

Clone and serve the static site

```powershell
git clone https://github.com/Yuvrajsoni7/SubVerse.git
Set-Location SubVerse
npx http-server . -p 3000
```

Open `http://localhost:3000` in your browser. Guest mode works without signing in. Use the HTTP address for OAuth testing.

## Verification

Run the dependency-free asset and reminder-date tests from the repository root.

```powershell
node --test tests/*.test.mjs
```

These checks cover local asset references, time zones, month-end renewals, opt-in preferences, and custom dates. Google OAuth, cloud sync, and email delivery require a configured Supabase project and an end-to-end service test.

## Supabase configuration

1. Run [supabase/workspaces.sql](supabase/workspaces.sql) in the SQL Editor of your Supabase project.
2. Enable Google under **Authentication → Sign In / Providers**. In the Google OAuth web client, set the authorized redirect URI to your Supabase project's `/auth/v1/callback` URL.
3. Under **Authentication → URL Configuration**, set the Site URL to your deployment address and allow the exact workspace URL. For local testing, also allow `http://localhost:3000/workspace.html`.
4. Set the project URL and publishable key in [cloud.js](cloud.js) if you are using a different Supabase project. Update the project references in the Supabase configuration and scheduling SQL as well.

For the hosted SubVerse deployment, the site and workspace URLs are

```text
https://subverseofficial.vercel.app
https://subverseofficial.vercel.app/workspace.html
```

See [REMINDERS_SETUP.md](REMINDERS_SETUP.md) for the delivery table, private secrets, worker deployment, scheduling, and testing steps.

## Deployment

Import the GitHub repository into Vercel using the **Other** framework preset. The project is static and needs no build command. Set the production branch to `main` and use the repository root as the project directory.

Database changes, Edge Function deployment, and Cron configuration are managed separately in Supabase. A Vercel deployment alone does not enable email delivery.

## Repository guide

```text
index.html                     Landing page and animated guide
workspace.html                 Workspace views and settings
app.js / workspace.js           Page behavior and workspace logic
guide.js                       Shared guide and portal transitions
cloud.js                       Supabase client and authentication
styles.css / workspace.css      Interface styles
effects.css / effects.js        Visual effects and cursor trail
supabase/                      SQL, configuration, and email worker
```

## Security and privacy

- The frontend uses a Supabase publishable key. Keep service-role keys, Resend API keys, OAuth client secrets, and scheduler secrets out of Git and browser code.
- Workspace access is enforced by Supabase Row Level Security. Email delivery uses the signed-in account's confirmed email and requires explicit opt-in.
- Avoid entering passwords, card numbers, or other sensitive credentials into plan notes.

## Further reading

- [Reminder setup](REMINDERS_SETUP.md)
- [Product and build plan](PROJECT_PLAN.md)
