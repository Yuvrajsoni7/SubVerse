const DAY = 86400000;
const validDate = (s) => {
  if (typeof s !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  const n = Date.parse(s + "T00:00:00Z");
  return Number.isFinite(n) && new Date(n).toISOString().slice(0, 10) === s && s >= "1970-01-01" && s <= "2200-12-31";
};
const stamp = (s) => Date.parse(s + "T00:00:00Z");
const iso = (n) => new Date(n).toISOString().slice(0, 10);

export function dateInZone(now, zone) {
  let formatter;
  try { formatter = new Intl.DateTimeFormat("en-CA", { timeZone: zone, year: "numeric", month: "2-digit", day: "2-digit" }); }
  catch { formatter = new Intl.DateTimeFormat("en-CA", { timeZone: "UTC", year: "numeric", month: "2-digit", day: "2-digit" }); }
  const parts = Object.fromEntries(formatter.formatToParts(now).map((p) => [p.type, p.value]));
  return parts.year + "-" + parts.month + "-" + parts.day;
}

function addMonths(anchor, months) {
  const d = new Date(stamp(anchor));
  const first = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + months, 1));
  const last = new Date(Date.UTC(first.getUTCFullYear(), first.getUTCMonth() + 1, 0)).getUTCDate();
  first.setUTCDate(Math.min(d.getUTCDate(), last));
  return iso(first.getTime());
}

export function dueReminders(state, now = new Date()) {
  const prefs = state?.settings?.reminders;
  if (prefs?.enabled !== true) return [];
  const today = dateInZone(now, typeof prefs.timezone === "string" ? prefs.timezone : "UTC");
  const lead = [0, 1, 3, 7, 14, 30].includes(prefs.lead) ? prefs.lead : 3;
  const horizon = stamp(today) + lead * DAY;
  const events = [];
  for (const plan of (Array.isArray(state.plans) ? state.plans : []).slice(0, 1000)) {
    if (!plan || plan.status !== "active" || typeof plan.id !== "string" || plan.id.length > 100 || !validDate(plan.renewal)) continue;
    const step = ({ month: 1, quarter: 3, year: 12 })[plan.interval];
    if (!step) continue;
    const anchor = new Date(stamp(plan.renewal));
    const current = new Date(stamp(today));
    const diff = (current.getUTCFullYear() - anchor.getUTCFullYear()) * 12 + current.getUTCMonth() - anchor.getUTCMonth();
    let count = plan.autoRenew === "off" ? 0 : Math.max(0, Math.floor(diff / step));
    let date = addMonths(plan.renewal, count * step);
    if (date < today && plan.autoRenew !== "off") date = addMonths(plan.renewal, ++count * step);
    for (let i = 0; i < 3 && date >= today && stamp(date) <= horizon; i++) {
      const name = typeof plan.name === "string" ? plan.name.slice(0, 60) : "Your plan";
      events.push({ key: "renewal:" + plan.id + ":" + date, subject: "SubVerse renewal reminder", text: name + " is due for billing on " + date + "." });
      if (plan.autoRenew === "off") break;
      date = addMonths(plan.renewal, ++count * step);
    }
  }
  for (const item of (Array.isArray(prefs.custom) ? prefs.custom : []).slice(0, 20)) {
    if (!item || typeof item.id !== "string" || item.id.length > 100 || typeof item.message !== "string" || item.date !== today) continue;
    events.push({ key: "custom:" + item.id + ":" + today, subject: "SubVerse custom reminder", text: item.message.slice(0, 120) + "\nDate: " + today });
  }
  return events;
}
