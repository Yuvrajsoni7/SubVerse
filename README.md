# SubVerse

SubVerse is a user-managed subscription organizer for tracking plan details, recurring costs, renewal dates, and usage estimates.

Users enter and update their own plan information. SubVerse organizes it into spending analytics and upcoming renewal dates.

## Project status

Open [index.html](index.html) for guest mode. Enter SubVerse opens a four chapter animated guide that can be skipped or replayed from How to Operate. Google sign-in from the homepage also opens the guide before the portal transition. The workspace starts empty and supports adding, editing, removing, searching and filtering plans.

Analytics shows monthly and yearly equivalents, category spending, a six month estimate of upcoming charges, plan seats and cost per use when usage is entered. Seats are summed across plans and do not represent unique people. Forecasts assume active recurring plans continue at their entered prices.

## Google sign-in and cloud sync

1. In the SubVerse Supabase project, open **SQL Editor → New query**. Paste the contents of [supabase/workspaces.sql](supabase/workspaces.sql) and run it. This creates the workspace table and policies restricting each signed-in user to their own row.
2. Enable Google in **Authentication → Sign In / Providers** with the Google OAuth client ID and secret. Keep the secret in Supabase.
3. In **Authentication → URL Configuration**, add the exact app callback URL to **Redirect URLs**. For local testing at port 3000, add `http://localhost:3000/workspace.html`. Set the Site URL to `http://localhost:3000` for local testing, then update it to the deployed URL for production. Add the deployed `/workspace.html` URL to the redirect list too.
4. Serve the project over HTTP. With Node.js installed, run `npx http-server . -p 3000` from the project folder and open `http://localhost:3000`. Google sign-in requires localhost or HTTPS.
5. Select **Continue with Google**. In Settings, check the cloud account status. Sign out there when finished.

Guest data stays in browser storage. On first sign-in, if the account has no cloud workspace, SubVerse offers to import the local guest copy. Existing cloud workspaces take priority. Sync conflicts pause syncing and prompt for a choice when the page is reloaded. Export a JSON copy in Settings before resolving a conflict.

The browser uses the Supabase publishable key in [cloud.js](cloud.js). Never add a secret or service-role key to frontend files. The Supabase JavaScript library loads from jsDelivr, so cloud features require an internet connection. Email reminders require the separate setup in [REMINDERS_SETUP.md](REMINDERS_SETUP.md). See [PROJECT_PLAN.md](PROJECT_PLAN.md) for the staged build plan.
