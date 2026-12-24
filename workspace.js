const guestKey = "subverse.workspace.v1";
let storageKey = guestKey;
function validZone(zone) {
  try { new Intl.DateTimeFormat("en", { timeZone: zone }).format(); return typeof zone === "string" && !!zone; }
  catch { return false; }
}
const deviceZone = Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
const defaults = { plans: [], settings: { currency: "INR", sound: true, reminders: {
  enabled: false, lead: 3, timezone: deviceZone, custom: []
} } };
const $ = (selector) => document.querySelector(selector);
const $$ = (selector) => [...document.querySelectorAll(selector)];
const views = ["overview", "plans", "renewals", "analytics", "guide", "settings"];
let state = structuredClone(defaults);
let editingId = null;
let currentView = "overview";
let audio;
let toastTimer;
let cloudUser = null;
let cloudRevision = null;
let cloudBlocked = false;
let cloudQueue = Promise.resolve();
let saveSequence = 0;
let pending = false;

function cloudStatus(message, action, disabled = false) {
  $("#cloud-status").textContent = message;
  $("#cloud-action").textContent = action;
  $("#cloud-action").disabled = disabled;
}
function cloudFailure() {
  cloudBlocked = true;
  cloudStatus("Cloud sync paused. Export a copy before retrying if you have unsynced changes.", "Retry sync");
  notice("Cloud sync paused. Check Settings.");
}
function queueCloudSave() {
  if (!cloudUser || cloudBlocked) return;
  const snapshot = structuredClone(state);
  const sequence = ++saveSequence;
  pending = true;
  try { localStorage.setItem(storageKey + ".pending", "1"); } catch {}
  cloudStatus("Saving to your account…", "Sign out");
  cloudQueue = cloudQueue.then(async () => {
    if (cloudBlocked) return;
    try {
      cloudRevision = await window.SubverseCloud.save(cloudUser.id, snapshot, cloudRevision);
      if (sequence === saveSequence) {
        pending = false;
        try { localStorage.removeItem(storageKey + ".pending"); } catch {}
        cloudStatus("Synced with your Google account.", "Sign out");
      }
    } catch { cloudFailure(); }
  });
}

function notice(message) {
  const element = $("#workspace-toast");
  element.textContent = message;
  element.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { element.hidden = true; }, 3200);
}
function loadState() {
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey) || "null");
    if (saved && Array.isArray(saved.plans)) {
      state = {
        plans: saved.plans.filter((plan) => plan && typeof plan.id === "string" && typeof plan.name === "string" && Number.isFinite(plan.price) && plan.price >= 0 && ["month", "quarter", "year"].includes(plan.interval) && /^\d{4}-\d{2}-\d{2}$/.test(plan.renewal)),
        settings: {
          currency: saved.settings?.currency ?? defaults.settings.currency,
          sound: typeof saved.settings?.sound === "boolean" ? saved.settings.sound : defaults.settings.sound,
          reminders: {
            enabled: saved.settings?.reminders?.enabled === true,
            lead: [0, 1, 3, 7, 14, 30].includes(saved.settings?.reminders?.lead) ? saved.settings.reminders.lead : 3,
            timezone: validZone(saved.settings?.reminders?.timezone) ? saved.settings.reminders.timezone : deviceZone,
            custom: Array.isArray(saved.settings?.reminders?.custom)
              ? saved.settings.reminders.custom.filter((item) => item && typeof item.id === "string" &&
                typeof item.message === "string" && item.message.length <= 120 && /^\d{4}-\d{2}-\d{2}$/.test(item.date)).slice(0, 20)
              : [],
          },
        },
      };
      if (!["INR", "USD", "EUR", "GBP"].includes(state.settings.currency)) state.settings.currency = "INR";
    }
  } catch {
    showStorageNotice();
  }
}
function showStorageNotice() {
  const banner = $("#storage-notice");
  banner.textContent = "Browser storage is unavailable. Changes will last only until this page closes. Export your workspace to keep a copy.";
  banner.hidden = false;
}
function saveState() {
  try { localStorage.setItem(storageKey, JSON.stringify(state)); }
  catch { showStorageNotice(); }
  if (cloudUser && cloudBlocked) {
    pending = true;
    try { localStorage.setItem(storageKey + ".pending", "1"); } catch {}
  }
  queueCloudSave();
}
function sound() {
  if (!state.settings.sound) return;
  try {
    audio ??= new (window.AudioContext || window.webkitAudioContext)();
    if (audio.state === "suspended") audio.resume();
    const oscillator = audio.createOscillator();
    const gain = audio.createGain();
    oscillator.type = "sine";
    oscillator.frequency.value = 540;
    gain.gain.setValueAtTime(.08, audio.currentTime);
    gain.gain.exponentialRampToValueAtTime(.0001, audio.currentTime + .09);
    oscillator.connect(gain); gain.connect(audio.destination);
    oscillator.start(); oscillator.stop(audio.currentTime + .1);
  } catch { /* Sound is optional. */ }
}
function escapeHTML(value) {
  return String(value ?? "").replace(/[&<>"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char]);
}
function money(amount) {
  return new Intl.NumberFormat(undefined, { style: "currency", currency: state.settings.currency, maximumFractionDigits: 2, minimumFractionDigits: 0 }).format(amount);
}
function localDate(date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}
function dateFrom(value) { return new Date(`${value}T12:00:00`); }
function today() { return dateFrom(localDate(new Date())); }
function dateLabel(date) { return new Intl.DateTimeFormat(undefined, { day: "numeric", month: "short", year: "numeric" }).format(date); }
function addMonths(date, count) {
  const target = new Date(date.getFullYear(), date.getMonth() + count, 1, 12);
  const lastDay = new Date(target.getFullYear(), target.getMonth() + 1, 0).getDate();
  target.setDate(Math.min(date.getDate(), lastDay));
  return target;
}
function cycleMonths(plan) { return plan.interval === "year" ? 12 : plan.interval === "quarter" ? 3 : 1; }
function monthly(plan) { return plan.price / cycleMonths(plan); }
function nextBilling(plan, from = today()) {
  const anchor = dateFrom(plan.renewal);
  if (Number.isNaN(anchor.getTime())) return null;
  if (anchor >= from) return anchor;
  if (plan.autoRenew === "off") return null;
  const step = cycleMonths(plan);
  const difference = (from.getFullYear() - anchor.getFullYear()) * 12 + from.getMonth() - anchor.getMonth();
  let count = Math.max(0, Math.floor(difference / step));
  let candidate = addMonths(anchor, count * step);
  while (candidate < from) { count += 1; candidate = addMonths(anchor, count * step); }
  return candidate;
}
function activePlans() { return state.plans.filter((plan) => plan.status === "active"); }
function empty(message, action = true) {
  return `<div class="empty-message"><span aria-hidden="true">✦</span><p>${escapeHTML(message)}</p>${action ? '<button class="secondary-action" type="button" data-add>＋ Add a plan</button>' : ""}</div>`;
}
function planRows(plans, compact = false) {
  if (!plans.length && compact) return `<div class="empty-message overview-empty">
    <svg class="empty-orbit-art" viewBox="0 0 160 86" aria-hidden="true">
      <ellipse cx="80" cy="44" rx="65" ry="22" transform="rotate(-15 80 44)" fill="none" stroke="#936da8" stroke-dasharray="4 4"/>
      <g class="empty-art-card"><rect x="48" y="24" width="56" height="36" rx="6" fill="#51345d" stroke="#aa79b3"/><rect x="55" y="18" width="56" height="36" rx="6" fill="#694268" stroke="#f3a4db" stroke-width="1.5"/><path d="M64 29h13m-13 7h30m-30 6h22" stroke="#f5c3e7" stroke-width="2" stroke-linecap="round"/></g>
      <path class="empty-art-spark" d="M124 12l2 6 6 2-6 2-2 6-2-6-6-2 6-2z" fill="#ffc2e8"/>
      <circle class="empty-art-dot" cx="24" cy="51" r="3" fill="#e9a3f5"/>
    </svg>
    <p>No plans here yet. Add one to start tracking.</p><button class="secondary-action" type="button" data-add>＋ Add a plan</button>
  </div>`;
  if (!plans.length) return empty("No plans here yet. Add one to start tracking.", true);
  return plans.map((plan) => `<div class="plan-row">
    <span class="plan-avatar" aria-hidden="true">${escapeHTML(plan.name.slice(0, 1).toUpperCase())}</span>
    <div class="plan-name"><b>${escapeHTML(plan.name)}</b><small>${escapeHTML(plan.tier || plan.category)} · ${escapeHTML(plan.status)}</small></div>
    <div class="plan-price"><b>${escapeHTML(money(plan.price))}</b><small>/ ${escapeHTML(plan.interval)}</small></div>
    ${compact ? "" : `<div class="row-actions"><button class="text-action" type="button" data-edit="${escapeHTML(plan.id)}">Edit</button><button class="text-action muted-action" type="button" data-remove="${escapeHTML(plan.id)}">Remove</button></div>`}
  </div>`).join("");
}
function renderPlans() {
  const query = $("#plan-search").value.trim().toLowerCase();
  const category = $("#plan-filter").value;
  const filtered = state.plans.filter((plan) => `${plan.name} ${plan.tier || ""} ${plan.category}`.toLowerCase().includes(query) && (category === "all" || plan.category === category));
  $("#plan-list").innerHTML = filtered.length ? planRows(filtered) : empty(state.plans.length ? "No plans match your search." : "No plans yet. Add your first subscription.", !state.plans.length);
  $("#overview-plans").innerHTML = planRows(state.plans.slice(0, 4), true);
}
function renderRenewals() {
  const dates = activePlans().map((plan) => ({ plan, date: nextBilling(plan) })).filter((entry) => entry.date).sort((a, b) => a.date - b.date);
  $("#renewal-list").innerHTML = dates.length ? dates.map(({ plan, date }) => `<div class="renewal-row"><span class="date-tile"><small>${escapeHTML(new Intl.DateTimeFormat(undefined, { month: "short" }).format(date))}</small><b>${date.getDate()}</b></span><div class="plan-name"><b>${escapeHTML(plan.name)}</b><small>${escapeHTML(dateLabel(date))}</small></div><strong>${escapeHTML(money(plan.price))}</strong><button class="text-action" type="button" data-edit="${escapeHTML(plan.id)}">Edit</button></div>`).join("") : empty("No upcoming billing dates yet.");
  const soon = dates.filter(({ date }) => date <= new Date(today().getFullYear(), today().getMonth(), today().getDate() + 7, 12));
  $("#overview-due").textContent = soon.length;
}
function renderAnalytics() {
  const active = activePlans();
  const total = active.reduce((sum, plan) => sum + monthly(plan), 0);
  $("#overview-monthly").textContent = $("#analytics-monthly").textContent = money(total);
  $("#overview-yearly").textContent = $("#analytics-yearly").textContent = money(total * 12);
  $("#analytics-seats").textContent = active.reduce((sum, plan) => sum + (Number(plan.seats) || 1), 0);
  const totals = new Map();
  active.forEach((plan) => totals.set(plan.category, (totals.get(plan.category) || 0) + monthly(plan)));
  const rows = [...totals.entries()].sort((a, b) => b[1] - a[1]);
  $("#category-chart").innerHTML = rows.length ? rows.map(([category, amount], index) => `<div class="chart-row"><div><b>${escapeHTML(category)}</b><span>${escapeHTML(money(amount))}</span></div><div class="chart-track"><i style="width:${total ? amount / total * 100 : 0}%;--bar:${index % 4}"></i></div></div>`).join("") : empty("Add plans to see category spending.", false);
  const start = today();
  const monthStart = new Date(start.getFullYear(), start.getMonth(), 1, 12);
  const forecast = Array.from({ length: 6 }, (_, index) => ({ date: addMonths(monthStart, index), amount: 0 }));
  const end = addMonths(monthStart, 6);
  active.forEach((plan) => {
    let date = nextBilling(plan, start);
    const anchor = dateFrom(plan.renewal);
    while (date && date < end) {
      const index = (date.getFullYear() - start.getFullYear()) * 12 + date.getMonth() - start.getMonth();
      if (index >= 0 && index < forecast.length) forecast[index].amount += plan.price;
      if (plan.autoRenew === "off") break;
      const months = (date.getFullYear() - anchor.getFullYear()) * 12 + date.getMonth() - anchor.getMonth();
      date = addMonths(anchor, months + cycleMonths(plan));
    }
  });
  const max = Math.max(1, ...forecast.map((entry) => entry.amount));
  $("#forecast-chart").innerHTML = forecast.map(({ date, amount }) => `<div class="forecast-column"><span>${escapeHTML(money(amount))}</span><div class="forecast-track"><i style="height:${amount / max * 100}%"></i></div><b>${escapeHTML(new Intl.DateTimeFormat(undefined, { month: "short" }).format(date))}</b></div>`).join("");
  const usage = active.filter((plan) => Number(plan.uses) > 0).sort((a, b) => monthly(b) / b.uses - monthly(a) / a.uses);
  $("#usage-list").innerHTML = usage.length ? usage.map((plan) => `<div class="usage-row"><div class="plan-name"><b>${escapeHTML(plan.name)}</b><small>${Number(plan.uses)} estimated uses / month</small></div><strong>${escapeHTML(money(monthly(plan) / plan.uses))} / use</strong></div>`).join("") : empty("Add monthly uses to a plan to calculate cost per use.", false);
}
function applySettings() {
  $("#setting-sound").checked = Boolean(state.settings.sound);
  $("#setting-currency").value = state.settings.currency;
  $("#setting-currency").disabled = state.plans.length > 0;
  const reminders = state.settings.reminders;
  $("#setting-reminders").checked = reminders.enabled;
  $("#setting-lead").value = String(reminders.lead);
  const zoneSelect = $("#setting-timezone");
  if (!zoneSelect.options.length) {
    const zones = new Set(["UTC", deviceZone, reminders.timezone, ...(Intl.supportedValuesOf?.("timeZone") || [])]);
    for (const zone of zones) zoneSelect.add(new Option(zone, zone));
  }
  if (![...zoneSelect.options].some((option) => option.value === reminders.timezone)) {
    zoneSelect.add(new Option(reminders.timezone, reminders.timezone));
  }
  zoneSelect.value = reminders.timezone;
}
function renderCustomReminders() {
  const list = state.settings.reminders.custom;
  $("#custom-reminders").innerHTML = list.length ? [...list].sort((a, b) => a.date.localeCompare(b.date))
    .map((item) => `<div class="setting-row"><span><b>${escapeHTML(item.message)}</b><small>${escapeHTML(item.date)}</small></span><button class="text-action" type="button" data-remove-reminder="${escapeHTML(item.id)}">Remove</button></div>`).join("")
    : '<p class="chart-note">No custom reminders yet.</p>';
}
function render() { renderPlans(); renderRenewals(); renderAnalytics(); applySettings(); renderCustomReminders(); }
function showView(view) {
  currentView = views.includes(view) ? view : "overview";
  $$("[data-page]").forEach((page) => { page.hidden = page.dataset.page !== currentView; });
  $$(".workspace-nav [data-view]").forEach((button) => {
    const active = button.dataset.view === currentView;
    button.classList.toggle("active", active);
    if (active) button.setAttribute("aria-current", "page"); else button.removeAttribute("aria-current");
  });
  document.title = `${currentView === "guide" ? "How to Operate" : currentView[0].toUpperCase() + currentView.slice(1)} · SubVerse`;
  window.scrollTo(0, 0);
}
function navigate(view) {
  if (!views.includes(view)) return;
  if (location.hash.slice(1) === view) showView(view); else location.hash = view;
}
function openPlan(id = null) {
  editingId = id;
  const form = $("#plan-form");
  form.reset();
  const more = form.querySelector(".plan-more");
  more.open = false;
  const plan = state.plans.find((item) => item.id === id);
  $("#plan-dialog-title").textContent = plan ? "Edit plan" : "Add a plan";
  if (plan) {
    for (const key of ["name", "tier", "price", "interval", "category", "renewal", "status", "autoRenew", "seats", "uses", "notes"]) {
      form.elements[key].value = plan[key] ?? "";
    }
    more.open = plan.status !== "active" || plan.autoRenew !== "unknown" ||
      Number(plan.seats) !== 1 || plan.uses != null || Boolean(plan.notes);
  } else form.elements.renewal.value = localDate(addMonths(today(), 1));
  $("#plan-dialog").showModal();
}
$("#plan-form").addEventListener("invalid", (event) => {
  const details = event.target.closest(".plan-more");
  if (details) details.open = true;
}, true);
document.addEventListener("click", (event) => {
  const button = event.target.closest("button");
  if (!button) {
    if (event.target.closest("a,select")) sound();
    return;
  }
  if (button.dataset.view) navigate(button.dataset.view);
  else if (button.hasAttribute("data-add")) openPlan();
  else if (button.dataset.edit) openPlan(button.dataset.edit);
  else if (button.dataset.removeReminder) {
    state.settings.reminders.custom = state.settings.reminders.custom.filter((item) => item.id !== button.dataset.removeReminder);
    saveState(); renderCustomReminders(); notice("Reminder removed.");
  }
  else if (button.dataset.remove) {
    const plan = state.plans.find((item) => item.id === button.dataset.remove);
    if (plan && window.confirm(`Remove ${plan.name} from your workspace?`)) {
      state.plans = state.plans.filter((item) => item.id !== plan.id);
      saveState(); render(); notice("Plan removed.");
    }
  }
  sound();
});
$("#plan-form").addEventListener("submit", (event) => {
  event.preventDefault();
  const data = new FormData(event.currentTarget);
  const name = String(data.get("name")).trim();
  if (!name) { notice("Enter a service name."); return; }
  const plan = {
    id: editingId || (globalThis.crypto?.randomUUID?.() || `plan-${Date.now()}-${Math.random().toString(36).slice(2)}`),
    name, tier: String(data.get("tier")).trim(), price: Number(data.get("price")),
    interval: String(data.get("interval")), category: String(data.get("category")),
    renewal: String(data.get("renewal")), status: String(data.get("status")),
    autoRenew: String(data.get("autoRenew")), seats: Number(data.get("seats")),
    uses: data.get("uses") === "" ? null : Number(data.get("uses")), notes: String(data.get("notes")).trim(),
  };
  if (editingId) state.plans = state.plans.map((item) => item.id === editingId ? plan : item);
  else state.plans.unshift(plan);
  saveState(); render(); $("#plan-dialog").close();
  notice(editingId ? "Plan updated." : "Plan added.");
  navigate("plans");
});
for (const selector of ["#close-plan", "#cancel-plan"]) $(selector).addEventListener("click", () => $("#plan-dialog").close());
$("#plan-search").addEventListener("input", renderPlans);
$("#plan-filter").addEventListener("change", renderPlans);
$("#setting-sound").addEventListener("change", (event) => { state.settings.sound = event.target.checked; saveState(); sound(); });
$("#setting-currency").addEventListener("change", (event) => {
  if (!state.plans.length) { state.settings.currency = event.target.value; saveState(); render(); }
});
$("#setting-reminders").addEventListener("change", (event) => {
  state.settings.reminders.enabled = event.target.checked;
  saveState();
  notice(event.target.checked && !cloudUser ? "Sign in to receive email reminders." : "Reminder preference saved.");
});
$("#setting-lead").addEventListener("change", (event) => {
  state.settings.reminders.lead = Number(event.target.value); saveState();
});
$("#setting-timezone").addEventListener("change", (event) => {
  if (validZone(event.target.value)) { state.settings.reminders.timezone = event.target.value; saveState(); }
});
$("#reminder-form").elements.date.min = localDate(today());
$("#reminder-form").addEventListener("submit", (event) => {
  event.preventDefault();
  const form = event.currentTarget;
  const message = form.elements.message.value.trim();
  const date = form.elements.date.value;
  if (!message || !date || date < localDate(today())) { notice("Enter a message and a current or future date."); return; }
  if (state.settings.reminders.custom.length >= 20) { notice("Remove an old reminder before adding another."); return; }
  state.settings.reminders.custom.push({
    id: globalThis.crypto?.randomUUID?.() || `reminder-${Date.now()}-${Math.random().toString(36).slice(2)}`, message, date
  });
  saveState(); renderCustomReminders(); form.reset(); notice("Reminder added.");
});
$("#export-data").addEventListener("click", () => {
  const url = URL.createObjectURL(new Blob([JSON.stringify(state, null, 2)], { type: "application/json" }));
  const link = document.createElement("a");
  link.href = url; link.download = `subverse-${localDate(today())}.json`; link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
});
window.addEventListener("hashchange", () => showView(location.hash.slice(1)));
window.addEventListener("storage", (event) => {
  if (!cloudUser && event.key === storageKey) { loadState(); render(); }
});
$("#cloud-action").addEventListener("click", async () => {
  if (cloudBlocked && cloudUser) {
    if (!confirm("Retrying reloads your workspace. Export a copy first if you have unsynced changes. Continue?")) return;
    location.reload();
    return;
  }
  try {
    if (!cloudUser) { await window.SubverseCloud.signIn(); return; }
    await cloudQueue;
    if (pending && !confirm("Some changes have not synced. Export a copy before signing out. Continue?")) return;
    await window.SubverseCloud.signOut();
    if (!pending) {
      try { localStorage.removeItem(storageKey); } catch {}
    }
    location.href = "index.html";
  } catch (error) { notice(error.message || "Account action failed."); }
});

async function initializeWorkspace() {
  const main = $(".workspace-main");
  let showGuideAfterLogin = false;
  let markReady;
  const ready = new Promise((resolve) => { markReady = resolve; });
  main.inert = true;
  try {
    const session = await window.SubverseCloud.session();
    if (window.SubverseCloud.takeGuideReturn()) {
      if (!session) {
        location.replace("index.html?signin=failed");
        return;
      }
      showGuideAfterLogin = true;
      // Keep the authenticated workspace on this page throughout the guide.
      history.replaceState(null, "", "workspace.html?view=overview");
      window.SubverseGuide.start("overview", async () => {
        await ready;
        main.inert = false;
      });
    }
    cloudUser = session?.user || null;
    if (!cloudUser) {
      cloudStatus("Guest mode · saved on this device.", "Sign in with Google");
    } else {
      storageKey = guestKey + ".user." + cloudUser.id;
      try {
        pending = localStorage.getItem(storageKey + ".pending") === "1";
        const remote = await window.SubverseCloud.load(cloudUser.id);
        cloudRevision = remote?.revision ?? null;
        if (pending) {
          const useLocal = confirm("This device has unsynced changes. Use the local copy? Choose Cancel to keep the cloud copy.");
          if (!useLocal) {
            if (remote?.state && Array.isArray(remote.state.plans)) localStorage.setItem(storageKey, JSON.stringify(remote.state));
            else localStorage.removeItem(storageKey);
            localStorage.removeItem(storageKey + ".pending");
            pending = false;
          }
        } else if (remote) {
          if (!remote.state || !Array.isArray(remote.state.plans)) throw new Error("Invalid cloud workspace.");
          localStorage.setItem(storageKey, JSON.stringify(remote.state));
        } else {
          localStorage.removeItem(storageKey);
          const guest = localStorage.getItem(guestKey);
          if (guest && confirm("Import the plans and preferences saved on this device into your Google account?")) {
            localStorage.setItem(storageKey, guest);
            pending = true;
          }
        }
        cloudStatus("Signed in · " + (cloudUser.email || "Google account"), "Sign out");
      } catch {
        cloudFailure();
      }
    }
  } catch {
    if (window.SubverseCloud.takeGuideReturn()) {
      location.replace("index.html?signin=failed");
      return;
    }
    cloudStatus("Cloud services unavailable. Guest mode is available.", "Sign in with Google", !window.SubverseCloud.available);
  }
  loadState();
  render();
  showView(location.hash.slice(1) || new URLSearchParams(location.search).get("view") || "overview");
  markReady();
  if (!showGuideAfterLogin) main.inert = false;
  if (cloudUser && pending && !cloudBlocked) queueCloudSave();
}
initializeWorkspace();
