function playInterfaceSound() {
  try {
    const saved = JSON.parse(localStorage.getItem("subverse.workspace.v1") || "null");
    if (saved?.settings?.sound === false) return;
    globalThis.subverseAudio ??= new (window.AudioContext || window.webkitAudioContext)();
    const audio = globalThis.subverseAudio;
    if (audio.state === "suspended") audio.resume();
    const oscillator = audio.createOscillator();
    const gain = audio.createGain();
    oscillator.type = "sine";
    oscillator.frequency.value = 540;
    gain.gain.setValueAtTime(.08, audio.currentTime);
    gain.gain.exponentialRampToValueAtTime(.0001, audio.currentTime + .09);
    oscillator.connect(gain); gain.connect(audio.destination);
    oscillator.start(); oscillator.stop(audio.currentTime + .1);
  } catch { /* Sound is optional when browser audio is unavailable. */ }
}

const startGuide = (view) => window.SubverseGuide.start(view);
document.querySelector("#enter-world").addEventListener("click", () => startGuide());
document.querySelectorAll("[data-start]").forEach((button) => button.addEventListener("click", () => startGuide(button.dataset.start)));
function homeNotice(message) {
  const toast = document.querySelector("#home-toast");
  toast.textContent = message;
  toast.hidden = false;
  window.clearTimeout(toast.hideTimer);
  toast.hideTimer = window.setTimeout(() => { toast.hidden = true; }, 5000);
}
if (new URLSearchParams(location.search).get("signin") === "failed") {
  homeNotice("Google sign-in was cancelled or could not finish. Please try again.");
  history.replaceState(null, "", location.pathname);
}
const googleButton = document.querySelector("#google-signin");
let homeSession = null;
window.SubverseCloud.session().then((session) => {
  homeSession = session;
  if (session) {
    googleButton.querySelector("span").textContent = "Open your workspace";
    googleButton.querySelector(".google-soon")?.remove();
  }
}).catch(() => {});
googleButton.addEventListener("click", async () => {
  if (homeSession) { startGuide(); return; }
  googleButton.disabled = true;
  try { await window.SubverseCloud.signIn({ guide: true }); }
  catch (error) { homeNotice(error.message || "Could not start Google sign-in."); }
  finally { googleButton.disabled = false; }
});
document.addEventListener("click", (event) => {
  if (event.target.closest("button,a,select")) playInterfaceSound();
});

const canvas = document.querySelector("#star-canvas");
const ctx = canvas.getContext("2d");
const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
let stars = [];
let frame = 0;
let lastDraw = 0;
function resizeStars() {
  const scale = 1;
  canvas.width = innerWidth * scale;
  canvas.height = innerHeight * scale;
  canvas.style.width = `${innerWidth}px`;
  canvas.style.height = `${innerHeight}px`;
  ctx.setTransform(scale, 0, 0, scale, 0, 0);
  stars = Array.from({ length: Math.min(90, Math.max(40, Math.round(innerWidth / 18))) }, () => ({
    x: Math.random() * innerWidth, y: Math.random() * innerHeight,
    size: Math.random() > .94 ? 3 : 1 + Math.floor(Math.random() * 2),
    phase: Math.random() * 6.28, color: ["#ffd1ee", "#f49bda", "#c6a9ff", "#ffffff"][Math.floor(Math.random() * 4)],
  }));
  drawStars(0);
}
function drawStars(time) {
  if (document.hidden || document.querySelector("#intro-dialog")?.open) { frame = 0; return; }
  if (!lastDraw || time - lastDraw >= 33) {
    ctx.clearRect(0, 0, innerWidth, innerHeight);
    for (const star of stars) {
      ctx.globalAlpha = .45 + .55 * (Math.sin(time * .002 + star.phase) + 1) / 2;
      ctx.fillStyle = star.color;
      ctx.fillRect(star.x, star.y, star.size, star.size);
    }
    ctx.globalAlpha = 1;
    lastDraw = time;
  }
  if (!motion.matches && !document.hidden) frame = requestAnimationFrame(drawStars);
}
window.addEventListener("resize", () => { cancelAnimationFrame(frame); resizeStars(); });
document.addEventListener("visibilitychange", () => { cancelAnimationFrame(frame); if (!document.hidden) drawStars(performance.now()); });
window.addEventListener("pageshow", () => { cancelAnimationFrame(frame); drawStars(performance.now()); });
resizeStars();
if (new URLSearchParams(window.location.search).get("guide") === "1") startGuide();
