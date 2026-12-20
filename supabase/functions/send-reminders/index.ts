import { createClient } from "npm:@supabase/supabase-js@2";
import { dueReminders } from "../_shared/reminders.mjs";

const encoder = new TextEncoder();
async function hash(value: string) {
  return new Uint8Array(await crypto.subtle.digest("SHA-256", encoder.encode(value)));
}
async function matches(a: string, b: string) {
  const [x, y] = await Promise.all([hash(a), hash(b)]);
  return x.reduce((diff, byte, i) => diff | (byte ^ y[i]), 0) === 0;
}
async function deliveryKey(userId: string, event: string) {
  return Array.from(await hash(userId + ":" + event), (b) => b.toString(16).padStart(2, "0")).join("");
}

Deno.serve(async (req) => {
  if (req.method !== "POST") return new Response("Method not allowed", { status: 405 });
  const cronSecret = Deno.env.get("CRON_SECRET");
  const supplied = req.headers.get("x-cron-secret") || "";
  if (!cronSecret || cronSecret.length < 32 || !await matches(supplied, cronSecret)) {
    return new Response("Unauthorized", { status: 401 });
  }
  const url = Deno.env.get("SUPABASE_URL");
  const key = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  const resendKey = Deno.env.get("RESEND_API_KEY");
  const from = Deno.env.get("REMINDER_FROM_EMAIL");
  if (!url || !key || !resendKey || !from) return new Response("Missing configuration", { status: 503 });
  const db = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
  let cursor = "";
  let sent = 0;
  let failed = 0;
  try {
    while (true) {
      let query = db.from("subverse_workspaces").select("user_id,state").order("user_id").limit(100);
      if (cursor) query = query.gt("user_id", cursor);
      const { data: rows, error } = await query;
      if (error) throw error;
      if (!rows?.length) break;
      for (const row of rows) {
        if (!dueReminders(row.state).length) continue;
        const { data: account, error: accountError } = await db.auth.admin.getUserById(row.user_id);
        const email = account?.user?.email;
        if (accountError || !email || !account?.user?.email_confirmed_at) continue;
        // Recheck preferences and plan status before each delivery.
        const { data: fresh, error: freshError } = await db.from("subverse_workspaces")
          .select("state").eq("user_id", row.user_id).maybeSingle();
        if (freshError || !fresh) continue;
        for (const event of dueReminders(fresh.state)) {
          const { data: claimed, error: claimError } = await db.rpc("claim_subverse_reminder", {
            p_user: row.user_id, p_event: event.key
          });
          if (claimError) { failed++; continue; }
          if (!claimed) continue;
          try {
            const response = await fetch("https://api.resend.com/emails", {
              method: "POST",
              headers: {
                Authorization: "Bearer " + resendKey, "Content-Type": "application/json",
                "Idempotency-Key": await deliveryKey(row.user_id, event.key)
              },
              body: JSON.stringify({ from, to: [email], subject: event.subject, text: event.text + "\n\nManage reminders in SubVerse Settings." }),
              signal: AbortSignal.timeout(15000)
            });
            if (!response.ok) throw new Error("Email provider rejected delivery");
            const result = await response.json();
            const { error: updateError } = await db.from("subverse_reminder_deliveries")
              .update({ sent_at: new Date().toISOString(), provider_id: result.id, lease_until: null })
              .eq("user_id", row.user_id).eq("event_key", event.key);
            if (updateError) throw updateError;
            sent++;
          } catch {
            failed++;
            await db.from("subverse_reminder_deliveries").update({ lease_until: null })
              .eq("user_id", row.user_id).eq("event_key", event.key).is("sent_at", null);
          }
        }
      }
      cursor = rows[rows.length - 1].user_id;
    }
    return Response.json({ sent, failed }, { status: failed ? 503 : 200 });
  } catch {
    return Response.json({ sent, failed, error: "Reminder scan failed" }, { status: 503 });
  }
});
