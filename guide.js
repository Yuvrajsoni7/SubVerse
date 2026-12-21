(() => {
const intro = document.querySelector("#intro-dialog");
const art = document.querySelector("#intro-art");
const next = document.querySelector("#intro-next");
const back = document.querySelector("#intro-back");
const skip = document.querySelector("#intro-skip");
const chapters = [
  {
    title: "Add your plans",
    description: "Choose Add a plan and enter the price, billing cycle and next renewal date. You can also record usage and seats.",
    scene: `<g class="scene-float"><rect x="30" y="29" width="132" height="87" rx="5" fill="#69456d"/><rect x="23" y="22" width="132" height="87" rx="5" fill="#30213e" stroke="#f7a8df" stroke-width="3"/><rect x="35" y="36" width="29" height="29" fill="#ef9bd3"/><path d="M43 50h14M50 43v14" stroke="#35213d" stroke-width="4"/><path d="M76 40h60M76 51h43M35 78h100M35 91h73" stroke="#c99fc7" stroke-width="4"/></g>`,
  },
  {
    title: "Review your spending",
    description: "Open Analytics to see monthly estimates, category totals and a forecast based on the billing dates you entered.",
    scene: `<rect x="20" y="19" width="145" height="99" rx="5" fill="#30213e" stroke="#c2a2ff" stroke-width="3"/><path d="M34 103h115M34 34v69" stroke="#9e7bac" stroke-width="2"/><g class="scene-bars"><rect x="46" y="72" width="17" height="29" fill="#f3a1da"/><rect x="73" y="56" width="17" height="45" fill="#bd9cf9"/><rect x="100" y="42" width="17" height="59" fill="#e2a7e9"/><rect x="127" y="63" width="17" height="38" fill="#a6b8ff"/></g>`,
  },
  {
    title: "Track renewal dates",
    description: "Open Renewal Dates to see upcoming payments. Edit a plan whenever its date or details change.",
    scene: `<g class="scene-float"><rect x="32" y="26" width="121" height="90" rx="5" fill="#30213e" stroke="#f2a3d8" stroke-width="3"/><rect x="32" y="26" width="121" height="22" fill="#a96fa5"/><path d="M53 19v16M132 19v16" stroke="#ffd1ef" stroke-width="5"/><g fill="#b892cd"><rect x="48" y="59" width="13" height="13"/><rect x="74" y="59" width="13" height="13"/><rect x="100" y="59" width="13" height="13"/><rect x="126" y="59" width="13" height="13"/><rect x="48" y="84" width="13" height="13"/><rect x="74" y="84" width="13" height="13"/><rect x="126" y="84" width="13" height="13"/></g><rect class="scene-spark" x="100" y="84" width="13" height="13" fill="#ffcb9e"/></g>`,
  },
  {
    title: "Set up email reminders",
    description: "Enable Email reminders in Settings and choose how early to hear about renewals. Add a custom date in Renewal Dates for an extra email.",
    scene: `<g class="scene-float"><path d="M27 53 92 17 158 53v57H27Z" fill="#664371" stroke="#db9ce7" stroke-width="3"/><rect x="43" y="25" width="99" height="65" rx="3" fill="#392545" stroke="#ffd1eb" stroke-width="3"/><path d="M55 39h53M55 50h73M55 61h43" stroke="#dca9dd" stroke-width="4"/><path d="M27 53 92 91 158 53v57H27Z" fill="#9e67a4" stroke="#f5b5df" stroke-width="3"/><path d="m28 109 48-28m81 28-48-28" stroke="#d899d4" stroke-width="3"/><rect x="84" y="83" width="17" height="16" fill="#ffc6a3"/></g><g class="scene-spark" fill="#ffd7b0"><path d="M149 13h3V8h3v5h5v3h-5v5h-3v-5h-3z"/><rect x="19" y="35" width="4" height="4"/></g>`,
  },
];

let chapter = 0;
let destination = "overview";
let launching = false;
let finish = null;
function showChapter() {
  const current = chapters[chapter];
  const copy = document.querySelector(".intro-copy");
  copy.classList.remove("chapter-enter");
  void copy.offsetWidth;
  copy.classList.add("chapter-enter");
  art.innerHTML = `<svg viewBox="0 0 185 140" shape-rendering="crispEdges"><g class="scene-stars" fill="#efaddd"><path d="M12 14h3v-4h3v4h4v3h-4v4h-3v-4h-3zM164 104h3v-4h3v4h4v3h-4v4h-3v-4h-3z"/><rect x="163" y="15" width="3" height="3"/><rect x="13" y="100" width="3" height="3"/></g>${current.scene}</svg>`;
  document.querySelector("#intro-chapter").textContent = `CHAPTER ${chapter + 1} OF ${chapters.length}`;
  document.querySelector("#intro-title").textContent = current.title;
  document.querySelector("#intro-description").textContent = current.description;
  document.querySelector("#intro-dots").innerHTML = chapters.map((_, index) => `<span class="${index === chapter ? "current" : ""}"></span>`).join("");
  back.hidden = chapter === 0;
  next.textContent = chapter === chapters.length - 1 ? "Open workspace →" : "Next chapter →";
}
function startGuide(view = "overview", onEnter = null) {
  finish = onEnter;
  launching = false;
  destination = view;
  chapter = 0;
  showChapter();
  intro.showModal();
}
function enterWorkspace() {
  if (launching) return;
  launching = true;
  intro.close();
  const portal = document.querySelector("#warp-overlay");
  portal.classList.add("is-active");
  portal.setAttribute("aria-hidden", "false");
  document.body.classList.add("portal-launching");
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  window.setTimeout(async () => {
    if (finish) await finish(destination);
    else window.location.href = "workspace.html?view=" + encodeURIComponent(destination);
    resetPortal();
  }, reduced ? 150 : 1400);
}
function resetPortal() {
  launching = false;
  document.body.classList.remove("portal-launching");
  const portal = document.querySelector("#warp-overlay");
  portal.classList.remove("is-active");
  portal.setAttribute("aria-hidden", "true");
}
window.addEventListener("pageshow", resetPortal);
next.addEventListener("click", () => {
  if (chapter === chapters.length - 1) enterWorkspace();
  else { chapter += 1; showChapter(); }
});
back.addEventListener("click", () => { if (chapter > 0) { chapter -= 1; showChapter(); } });
skip.addEventListener("click", enterWorkspace);
intro.addEventListener("cancel", (event) => { event.preventDefault(); enterWorkspace(); });
window.SubverseGuide = { start: startGuide };
})();
