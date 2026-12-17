const daysFromNow = (days) => {
  const date = new Date();
  date.setHours(12, 0, 0, 0);
  date.setDate(date.getDate() + days);
  return date.toISOString().slice(0, 10);
};

const subscriptions = [
  { name: "Netflix", plan: "Standard plan", price: 199, interval: "month", category: "Entertainment", renewal: daysFromNow(6), status: "active", autoRenew: "on", reminderDays: 3, reminderChannel: "email", icon: "N", color: "#442838", ink: "#ff8f91" },
  { name: "Spotify", plan: "Premium Individual", price: 119, interval: "month", category: "Music", renewal: daysFromNow(10), status: "active", autoRenew: "on", reminderDays: 3, reminderChannel: "email", icon: "♫", color: "#263e3a", ink: "#baf58c" },
  { name: "JioHotstar", plan: "Mobile plan", price: 149, interval: "month", category: "Entertainment", renewal: daysFromNow(16), status: "active", autoRenew: "unknown", reminderDays: 3, reminderChannel: "email", icon: "✦", color: "#293956", ink: "#91b4ff" },
  { name: "YouTube Premium", plan: "Individual", price: 149, interval: "month", category: "Entertainment", renewal: daysFromNow(23), status: "active", autoRenew: "on", reminderDays: 3, reminderChannel: "email", icon: "▶", color: "#472b47", ink: "#ff9ab8" },
  { name: "Google One", plan: "100 GB storage", price: 130, interval: "month", category: "Storage", renewal: daysFromNow(31), status: "active", autoRenew: "on", reminderDays: 3, reminderChannel: "email", icon: "✿", color: "#27354b", ink: "#92d2ff" },
  { name: "Notion", plan: "Plus · billed yearly", price: 800, interval: "year", category: "Productivity", renewal: daysFromNow(54), status: "active", autoRenew: "off", reminderDays: 3, reminderChannel: "email", icon: "N", color: "#373247", ink: "#e1d2ff" },
  { name: "Duolingo", plan: "Super · billed yearly", price: 1999, interval: "year", category: "Learning", renewal: daysFromNow(83), status: "active", autoRenew: "on", reminderDays: 3, reminderChannel: "email", icon: "◎", color: "#344531", ink: "#c7f18d" },
  { name: "iCloud+", plan: "50 GB storage", price: 75, interval: "month", category: "Storage", renewal: daysFromNow(91), status: "active", autoRenew: "unknown", reminderDays: 3, reminderChannel: "email", icon: "☁", color: "#273c4b", ink: "#9fe2ee" },
];

const list = document.querySelector("#subscription-list");
const renewalList = document.querySelector("#renewal-list");
const searchInput = document.querySelector("#search-input");
const categoryFilter = document.querySelector("#category-filter");
const emptyState = document.querySelector("#empty-state");
const dialog = document.querySelector("#subscription-dialog");
const form = document.querySelector("#subscription-form");
const money = new Intl.NumberFormat("en-IN", { maximumFractionDigits: 0 });
const dateLong = new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short" });
const dateParts = new Intl.DateTimeFormat("en-IN", { day: "2-digit", month: "short" });
let soundEnabled = true;
let soundContext;
let activeView = "dashboard";
let playerXp = 120;
let questComplete = false;
let launching = false;

function monthlyEquivalent(item) {
  if (item.interval === "year") return item.price / 12;
  if (item.interval === "quarter") return item.price / 3;
  return item.price;
}
function relativeDays(dateString) {
  const target = new Date(`${dateString}T12:00:00`);
  const today = new Date(); today.setHours(12, 0, 0, 0);
  return Math.max(0, Math.round((target - today) / 86400000));
}
function escapeText(value) {
  return String(value).replace(/[&<>"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char]);
}
function autoBadge(item) {
  if (item.autoRenew === "on") return '<span class="planet-status">AUTO-RENEW</span>';
  if (item.autoRenew === "off") return '<span class="planet-status manual">MANUAL</span>';
  return '<span class="planet-status unknown">UNKNOWN</span>';
}
function renderPlanet(item) {
  const days = relativeDays(item.renewal);
  const when = days === 0 ? "TODAY" : days === 1 ? "TOMORROW" : `IN ${days} DAYS`;
  const planSummary = item.status && item.status !== "active" ? `${item.plan} · ${item.status}` : item.plan;
  return `<div class="planet-row">
    <div class="planet-cell"><span class="planet-icon" style="background:${item.color};color:${item.ink}">${escapeText(item.icon)}</span><span class="planet-name"><strong>${escapeText(item.name)}</strong><small>${escapeText(planSummary)}</small></span></div>
    <span class="planet-zone">${escapeText(item.category.toUpperCase())}</span>
    <span class="planet-billing"><span class="planet-price">₹${money.format(item.price)}<small> / ${item.interval === "year" ? "YR" : item.interval === "quarter" ? "QTR" : "MO"}</small></span>${autoBadge(item)}</span>
    <span class="planet-date" title="${dateLong.format(new Date(`${item.renewal}T12:00:00`))}">${when}</span>
    <button class="row-more" type="button" data-remove="${escapeText(item.name)}" aria-label="Remove ${escapeText(item.name)} from this demo" title="Remove from demo">×</button>
  </div>`;
}
function renderPortals() {
  const upcoming = subscriptions.filter((item) => item.status !== "cancelled" && item.status !== "paused").sort((a, b) => a.renewal.localeCompare(b.renewal)).slice(0, 3);
  renewalList.innerHTML = upcoming.map((item) => {
    const [day, month] = dateParts.format(new Date(`${item.renewal}T12:00:00`)).split(" ");
    const count = relativeDays(item.renewal);
    const relative = count === 1 ? "Tomorrow" : count === 0 ? "Today" : `In ${count} days`;
    return `<div class="portal-item"><span class="portal-date"><small>${month.toUpperCase()}</small><strong>${day}</strong></span><span class="portal-info"><strong>${escapeText(item.name)}</strong><small>${relative} · ${escapeText(item.plan)}</small></span><span class="portal-cost">₹${money.format(item.price)}</span></div>`;
  }).join("");
}
function render() {
  const query = searchInput.value.trim().toLowerCase();
  const category = categoryFilter.value;
  const filtered = [...subscriptions].filter((item) => `${item.name} ${item.plan} ${item.category}`.toLowerCase().includes(query) && (category === "all" || item.category === category)).sort((a, b) => a.renewal.localeCompare(b.renewal));
  list.innerHTML = filtered.map(renderPlanet).join("");
  emptyState.classList.toggle("hidden", filtered.length > 0);
  list.classList.toggle("hidden", filtered.length === 0);
  const activePlans = subscriptions.filter((item) => item.status !== "cancelled" && item.status !== "paused");
  const monthly = activePlans.reduce((total, item) => total + monthlyEquivalent(item), 0);
  const categoryTotals = new Map();
  activePlans.forEach((item) => categoryTotals.set(item.category, (categoryTotals.get(item.category) || 0) + monthlyEquivalent(item)));
  const categoryRows = [...categoryTotals.entries()].sort((a, b) => b[1] - a[1]);
  const categoryMax = Math.max(...categoryRows.map(([, amount]) => amount), 1);
  document.querySelector("#category-breakdown").innerHTML = categoryRows.slice(0, 4).map(([categoryName, amount], index) => `<div class="category-row"><span>${escapeText(categoryName)}</span><span class="category-track"><i class="category-fill color-${index}" style="width:${Math.max(7, amount / categoryMax * 100)}%"></i></span><strong>₹${money.format(Math.round(amount))}</strong></div>`).join("");
  const ordered = [...subscriptions].sort((a, b) => a.renewal.localeCompare(b.renewal));
  const soon = ordered.filter((item) => item.status !== "cancelled" && item.status !== "paused" && relativeDays(item.renewal) <= 7);
  document.querySelector("#monthly-total").textContent = money.format(Math.round(monthly));
  document.querySelector("#annual-total").textContent = money.format(Math.round(monthly * 12));
  document.querySelector("#active-count").textContent = `${activePlans.length} active plans`;
  document.querySelector("#category-count").textContent = new Set(activePlans.map((item) => item.category)).size;
  document.querySelector("#nav-count").textContent = String(subscriptions.length).padStart(2, "0");
  document.querySelector("#list-count").textContent = String(subscriptions.length).padStart(2, "0");
  document.querySelector("#collection-count").textContent = String(subscriptions.length).padStart(2, "0");
  document.querySelector("#renewal-count").textContent = soon.length;
  const largest = [...activePlans].sort((a, b) => monthlyEquivalent(b) - monthlyEquivalent(a))[0];
  if (largest) {
    document.querySelector("#largest-service").textContent = largest.name;
    document.querySelector("#largest-price").textContent = `₹${money.format(Math.round(monthlyEquivalent(largest)))}`;
  }
  renderPortals();
}

function sfx(kind = "tap") {
  if (!soundEnabled) return;
  try {
    soundContext ??= new (window.AudioContext || window.webkitAudioContext)();
    if (soundContext.state === "suspended") soundContext.resume();
    const now = soundContext.currentTime;
    const notes = kind === "success" ? [660, 880, 1100] : kind === "open" ? [440, 660] : [kind === "nav" ? 350 : 520];
    notes.forEach((frequency, index) => {
      const oscillator = soundContext.createOscillator();
      const gain = soundContext.createGain();
      oscillator.type = "square";
      oscillator.frequency.value = frequency;
      gain.gain.setValueAtTime(0.0001, now + index * 0.055);
      gain.gain.exponentialRampToValueAtTime(kind === "success" ? 0.045 : 0.025, now + index * 0.055 + 0.009);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + index * 0.055 + 0.085);
      oscillator.connect(gain); gain.connect(soundContext.destination);
      oscillator.start(now + index * 0.055); oscillator.stop(now + index * 0.055 + 0.09);
    });
  } catch { /* Audio may be unavailable; visual feedback still works. */ }
}
function setSound(value) {
  soundEnabled = value;
  document.querySelectorAll("[data-sound-toggle]").forEach((button) => {
    button.setAttribute("aria-pressed", String(soundEnabled));
    const label = button.querySelector(".sound-label");
    if (label) label.textContent = soundEnabled ? "SOUND ON" : "SOUND OFF";
  });
  sfx("tap");
}
function toast(message) {
  document.querySelector(".toast")?.remove();
  const item = document.createElement("div"); item.className = "toast"; item.setAttribute("role", "status"); item.textContent = message;
  document.body.append(item); window.setTimeout(() => item.remove(), 2700);
}
function updateXp(amount) {
  playerXp = Math.min(300, playerXp + amount);
  document.querySelector("#xp-label").textContent = `${playerXp} / 300 XP`;
  document.querySelector("#xp-progress").style.width = `${(playerXp / 300) * 100}%`;
}
function openWorld() {
  if (launching) return;
  launching = true;
  sfx("open");
  const landing = document.querySelector("#landing");
  const portal = document.querySelector("#warp-overlay");
  portal.classList.add("is-active");
  portal.setAttribute("aria-hidden", "false");
  landing.classList.add("landing-launching");
  let revealed = false;
  const revealApp = () => {
    if (revealed) return;
    revealed = true;
    cancelAnimationFrame(animationFrame);
    cancelAnimationFrame(worldAnimationFrame);
    landing.classList.add("hidden");
    document.querySelector("#how-it-works")?.classList.add("hidden");
    document.querySelector("#game-app")?.classList.remove("hidden");
    document.body.classList.add("in-game");
    window.scrollTo(0, 0);
    try {
      render();
    } catch (error) {
      console.error("SubVerse dashboard render failed:", error);
      toast("The dashboard opened, but some demo details could not load.");
    } finally {
      window.setTimeout(() => {
      portal.classList.remove("is-active");
      portal.setAttribute("aria-hidden", "true");
      landing.classList.remove("landing-launching");
      launching = false;
      }, 350);
    }
  };
  window.setTimeout(revealApp, 1000);
  // Fallback protects the enter action if a rendering error interrupts the normal transition.
  window.setTimeout(revealApp, 2200);
}
function setView(view) {
  activeView = view;
  const pageText = {
    dashboard: ["OVERVIEW", "YOUR PLANS,<br /><span>ALL IN ONE PLACE.</span>", "Add a plan, keep its details current, and see what’s coming up."],
    subscriptions: ["MY PLANS", "YOUR PLANS,<br /><span>ALL IN ONE PLACE.</span>", "Every subscription you enter, with the details you want to track."],
    renewals: ["RENEWAL DATES", "RENEWALS,<br /><span>WITHOUT SURPRISES.</span>", "See which payments are coming up and when you asked to be reminded."],
    spending: ["SPENDING", "YOUR SPENDING,<br /><span>IN PERSPECTIVE.</span>", "A simple view of recurring costs across your subscriptions."],
  }[view];
  document.querySelector("#breadcrumb-current").textContent = pageText[0];
  document.querySelector("#page-title").innerHTML = pageText[1];
  document.querySelector("#page-intro").textContent = pageText[2];
  document.querySelectorAll(".game-nav-item").forEach((button) => button.classList.toggle("active", button.dataset.view === view));
  sfx("nav");
  const target = view === "renewals" ? "#renewals-section" : view === "spending" ? "#spending-section" : view === "subscriptions" ? "#subscriptions-section" : null;
  if (target) document.querySelector(target).scrollIntoView({ behavior: "smooth", block: "center" });
  else window.scrollTo({ top: 0, behavior: "smooth" });
}

document.querySelectorAll("[data-enter],#enter-world").forEach((button) => button.addEventListener("click", openWorld));
document.querySelector("#google-signin").addEventListener("click", () => {
  toast("Google sign-in is coming soon. Your demo plans are not saved yet.");
});
const heroUniverse = document.querySelector(".hero-universe");
if (window.matchMedia("(pointer: fine)").matches) {
  heroUniverse.addEventListener("pointermove", (event) => {
    const bounds = heroUniverse.getBoundingClientRect();
    const x = (event.clientX - bounds.left) / bounds.width - 0.5;
    const y = (event.clientY - bounds.top) / bounds.height - 0.5;
    heroUniverse.style.setProperty("--px", `${Math.round(x * 22)}px`);
    heroUniverse.style.setProperty("--py", `${Math.round(y * 22)}px`);
  });
  heroUniverse.addEventListener("pointerleave", () => {
    heroUniverse.style.setProperty("--px", "0px");
    heroUniverse.style.setProperty("--py", "0px");
  });
}
document.querySelectorAll("[data-view]").forEach((button) => button.addEventListener("click", () => setView(button.dataset.view)));
document.querySelectorAll("[data-sound-toggle]").forEach((button) => button.addEventListener("click", () => setSound(!soundEnabled)));
document.querySelectorAll("[data-home]").forEach((button) => button.addEventListener("click", () => setView("dashboard")));
document.querySelector("#quest-check").addEventListener("click", () => {
  setView("renewals");
  if (!questComplete) {
    questComplete = true;
    updateXp(25);
    document.querySelector("#quest-reward").textContent = "✓ DONE";
    document.querySelector(".quest-mini>strong").innerHTML = "Renewal dates<br />checked!";
    toast("Daily quest complete! +25 XP");
    sfx("success");
  } else {
    toast("Quest complete. Your renewal dates are ready to view.");
  }
});
searchInput.addEventListener("input", render);
categoryFilter.addEventListener("change", render);
document.querySelector("#dismiss-demo").addEventListener("click", (event) => { event.currentTarget.closest(".demo-banner").remove(); sfx(); });
document.querySelector("#add-subscription").addEventListener("click", () => { form.reset(); form.elements.renewal.value = daysFromNow(30); dialog.showModal(); sfx("open"); });
document.querySelector("#close-dialog").addEventListener("click", () => { dialog.close(); sfx(); });
document.querySelector("#cancel-dialog").addEventListener("click", () => { dialog.close(); sfx(); });
dialog.addEventListener("click", (event) => { if (event.target === dialog) dialog.close(); });
form.addEventListener("submit", (event) => {
  event.preventDefault();
  if (!form.reportValidity()) return;
  const data = new FormData(form); const name = String(data.get("name")).trim();
  if (subscriptions.some((item) => item.name.toLowerCase() === name.toLowerCase())) { toast("That subscription is already on your list."); sfx(); return; }
  subscriptions.push({ name, plan: String(data.get("plan") || "Subscription plan").trim(), price: Number(data.get("price")), interval: String(data.get("interval")), category: String(data.get("category")), renewal: String(data.get("renewal")), startDate: String(data.get("startDate") || ""), endDate: String(data.get("endDate") || ""), status: String(data.get("status")), autoRenew: String(data.get("autoRenew")), reminderDays: Number(data.get("reminderDays")), reminderChannel: String(data.get("reminderChannel")), paymentMethod: String(data.get("paymentMethod") || ""), notes: String(data.get("notes") || ""), icon: name.slice(0, 1).toUpperCase(), color: "#342c50", ink: "#d7b9ff" });
  dialog.close(); setView("subscriptions"); render(); updateXp(25); toast(`${name} added to your plans. +25 XP`); sfx("success");
});
list.addEventListener("click", (event) => {
  const button = event.target.closest("[data-remove]"); if (!button) return;
  const name = button.dataset.remove; const index = subscriptions.findIndex((item) => item.name === name);
  if (index >= 0) { subscriptions.splice(index, 1); render(); toast(`${name} removed from your plans.`); updateXp(0); sfx("tap"); }
});
document.addEventListener("keydown", (event) => {
  if (event.key === "Enter" && document.querySelector("#landing").isConnected && !document.querySelector("#landing").classList.contains("hidden") && !event.target.matches("button,a,input,select")) { event.preventDefault(); openWorld(); }
  if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") { event.preventDefault(); if (document.querySelector("#game-app").classList.contains("hidden")) openWorld(); window.setTimeout(() => searchInput.focus(), 280); }
});

// A tiny Web Audio synth gives clicks a soft, retro UI chirp without external sound files.
document.addEventListener("click", (event) => {
  const target = event.target.closest("button");
  if (!target || target.matches("[data-sound-toggle],#enter-world,[data-enter],#add-subscription,#cancel-dialog,#close-dialog")) return;
  if (target.matches("[data-view]")) return;
  sfx("tap");
});

// A soft rose-and-lilac starfield drifts behind the landing scene.
const starCanvas = document.querySelector("#star-canvas");
const starContext = starCanvas.getContext("2d");
let stars = [];
function seedStars() {
  const scale = Math.min(window.devicePixelRatio || 1, 2);
  starCanvas.width = Math.round(innerWidth * scale); starCanvas.height = Math.round(innerHeight * scale);
  starCanvas.style.width = `${innerWidth}px`; starCanvas.style.height = `${innerHeight}px`;
  starContext.setTransform(scale, 0, 0, scale, 0, 0);
  let seed = 91273;
  const random = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
  stars = Array.from({ length: Math.max(70, Math.round(innerWidth / 8)) }, () => ({ x: random() * innerWidth, y: random() * innerHeight, size: random() > .94 ? 3 : 1 + Math.floor(random() * 2), phase: random() * 6.28, speed: .004 + random() * .008, drift: .008 + random() * .026, color: ["#ffd1ee", "#f49bda", "#c6a9ff", "#ffffff", "#f9b4c8"][Math.floor(random() * 5)] }));
}
let animationFrame = 0;
let worldAnimationFrame = 0;
let shootingStars = [];
let nextShooterAt = 0;
function drawStars(time = 0) {
  const width = innerWidth, height = innerHeight;
  starContext.clearRect(0, 0, width, height);
  for (const star of stars) {
    star.y += star.drift;
    star.x += Math.sin(time * .00035 + star.phase) * .018;
    if (star.y > height + 2) { star.y = -2; star.x = Math.random() * width; }
    const blink = .36 + .64 * ((Math.sin(time * star.speed + star.phase) + 1) / 2);
    starContext.globalAlpha = blink; starContext.fillStyle = star.color; starContext.fillRect(Math.floor(star.x), Math.floor(star.y), star.size, star.size);
    if (star.size === 3 && blink > .82) { starContext.globalAlpha = blink * .55; starContext.fillRect(star.x - 2, star.y + 1, 7, 1); starContext.fillRect(star.x + 1, star.y - 2, 1, 7); }
  }
  if (time > nextShooterAt) {
    shootingStars.push({ x: Math.random() * width * .8, y: Math.random() * height * .55, vx: 5 + Math.random() * 4, vy: 2 + Math.random() * 2, life: 1 });
    nextShooterAt = time + 1800 + Math.random() * 2600;
  }
  shootingStars = shootingStars.filter((shooting) => shooting.life > 0);
  for (const shooting of shootingStars) {
    starContext.globalAlpha = shooting.life;
    const trail = starContext.createLinearGradient(shooting.x, shooting.y, shooting.x - shooting.vx * 12, shooting.y - shooting.vy * 12);
    trail.addColorStop(0, "#fff"); trail.addColorStop(1, "#f29cdc00");
    starContext.strokeStyle = trail; starContext.lineWidth = 2; starContext.beginPath(); starContext.moveTo(shooting.x, shooting.y); starContext.lineTo(shooting.x - shooting.vx * 12, shooting.y - shooting.vy * 12); starContext.stroke();
    shooting.x += shooting.vx; shooting.y += shooting.vy; shooting.life -= .025;
  }
  starContext.globalAlpha = 1;
  animationFrame = requestAnimationFrame(drawStars);
}

function startAmbient() { cancelAnimationFrame(animationFrame); seedStars(); drawStars(); }
window.addEventListener("resize", seedStars);
document.addEventListener("visibilitychange", () => { if (document.hidden) cancelAnimationFrame(animationFrame); else startAmbient(); });

render();
startAmbient();
