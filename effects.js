(() => {
  const finePointer = window.matchMedia("(pointer: fine) and (hover: hover)");
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const atmosphere = document.querySelector(".workspace-atmosphere");
  const root = document.documentElement;
  const pointer = document.createElement("div");
  pointer.className = "cosmic-pointer";
  pointer.setAttribute("aria-hidden", "true");
  pointer.innerHTML = `<svg viewBox="0 0 38 44">
    <defs><linearGradient id="cursor-crystal" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#fff0fb"/><stop offset=".38" stop-color="#ff9bdf"/><stop offset=".72" stop-color="#bc8aff"/><stop offset="1" stop-color="#7955cf"/></linearGradient></defs>
    <ellipse class="pointer-ring" cx="14" cy="17" rx="12" ry="7" fill="none" stroke="#f5a6e3" stroke-width="1.2" stroke-dasharray="3 2"/>
    <path d="M2 2 11 30 15 20 27 17Z" fill="url(#cursor-crystal)" stroke="#ffe7f9" stroke-width="1.5" stroke-linejoin="round"/>
    <path d="M2 2 15 20 11 30Z" fill="#a86ce6" opacity=".8"/>
    <path d="M26 4h2V1h2v3h3v2h-3v3h-2V6h-2zM30 25h2v-2h2v2h2v2h-2v2h-2v-2h-2z" fill="#ffe2f6"/>
  </svg>`;
  const trail = document.createElement("canvas");
  trail.className = "cosmic-trail";
  trail.setAttribute("aria-hidden", "true");
  const ctx = trail.getContext("2d");
  if (!ctx) return;
  document.body.append(trail, pointer);
  let particles = [];
  let frame = 0;
  let lastTime = 0;
  let lastSpawn = 0;
  let scale = 1;
  const colors = ["#ffabe4", "#c69aff", "#ffe1f5", "#a9baff", "#ffcf9d"];
  const enabled = () => finePointer.matches && !reducedMotion.matches;
  function resize() {
    scale = Math.min(window.devicePixelRatio || 1, 2);
    trail.width = Math.round(innerWidth * scale);
    trail.height = Math.round(innerHeight * scale);
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
  }
  function hide() {
    root.classList.remove("cosmic-pointer-active");
    pointer.classList.remove("is-pressed", "is-interactive");
    particles = [];
    cancelAnimationFrame(frame);
    frame = 0; lastTime = 0;
    ctx.clearRect(0, 0, innerWidth, innerHeight);
  }
  function addParticles(x, y, count, burst = false) {
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = burst ? 1.5 + Math.random() * 3.5 : .25 + Math.random() * 1.2;
      particles.push({
        x: x + Math.random() * 5, y: y + Math.random() * 5,
        vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed + .2,
        life: 1, decay: .018 + Math.random() * .022,
        size: 1.5 + Math.random() * 3, star: Math.random() > .65,
        color: colors[Math.floor(Math.random() * colors.length)],
      });
    }
    if (particles.length > 75) particles.splice(0, particles.length - 75);
    if (!frame) { lastTime = 0; frame = requestAnimationFrame(draw); }
  }
  function draw(time) {
    const delta = lastTime ? Math.min(2, (time - lastTime) / 16.67) : 1;
    lastTime = time;
    ctx.clearRect(0, 0, innerWidth, innerHeight);
    particles = particles.filter((particle) => particle.life > 0);
    for (const particle of particles) {
      particle.x += particle.vx * delta; particle.y += particle.vy * delta;
      particle.life -= particle.decay * delta;
      ctx.globalAlpha = Math.max(0, particle.life);
      ctx.fillStyle = particle.color;
      const size = particle.size * (.5 + particle.life * .5);
      ctx.fillRect(Math.round(particle.x), Math.round(particle.y), size, size);
      if (particle.star) {
        ctx.fillRect(Math.round(particle.x - size), Math.round(particle.y + size / 3), size * 3, Math.max(1, size / 3));
        ctx.fillRect(Math.round(particle.x + size / 3), Math.round(particle.y - size), Math.max(1, size / 3), size * 3);
      }
    }
    ctx.globalAlpha = 1;
    if (particles.length) frame = requestAnimationFrame(draw);
    else { frame = 0; lastTime = 0; }
  }
  function nativeTarget(target) {
    return target instanceof Element && Boolean(target.closest("input,textarea,select,option,[contenteditable]:not([contenteditable=false])"));
  }
  function syncLayer() {
    const dialog = [...document.querySelectorAll("dialog[open]")].at(-1);
    const parent = dialog || document.body;
    if (pointer.parentElement !== parent) parent.append(trail, pointer);
  }
  new MutationObserver(syncLayer).observe(document.body, { subtree: true, attributes: true, attributeFilter: ["open"] });
  document.addEventListener("pointermove", (event) => {
    if (!enabled() || event.pointerType !== "mouse" || nativeTarget(event.target)) { hide(); return; }
    root.classList.add("cosmic-pointer-active");
    pointer.style.transform = `translate3d(${event.clientX}px,${event.clientY}px,0)`;
    pointer.classList.toggle("is-interactive", Boolean(event.target.closest("button,a,[role=button],label")));
    if (atmosphere) {
      atmosphere.style.setProperty("--ambient-x", `${(event.clientX / innerWidth - .5) * -18}px`);
      atmosphere.style.setProperty("--ambient-y", `${(event.clientY / innerHeight - .5) * -18}px`);
    }
    const now = performance.now();
    if (now - lastSpawn > 18) { addParticles(event.clientX + 7, event.clientY + 10, 2); lastSpawn = now; }
  }, { passive: true });
  document.addEventListener("pointerdown", (event) => {
    if (!enabled() || event.pointerType !== "mouse" || nativeTarget(event.target)) return;
    pointer.classList.add("is-pressed");
    addParticles(event.clientX, event.clientY, 14, true);
  }, { passive: true });
  document.addEventListener("pointerup", () => pointer.classList.remove("is-pressed"), { passive: true });
  document.addEventListener("pointerout", (event) => { if (!event.relatedTarget) hide(); });
  document.addEventListener("keydown", (event) => { if (event.key === "Tab" || event.key === "Escape") hide(); });
  window.addEventListener("blur", hide);
  window.addEventListener("resize", resize);
  finePointer.addEventListener("change", hide);
  reducedMotion.addEventListener("change", hide);
  resize();
})();
