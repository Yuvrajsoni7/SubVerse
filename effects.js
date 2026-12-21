(() => {
  const finePointer = matchMedia("(pointer: fine) and (hover: hover)");
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
  if (!Element.prototype.animate) return;

  // The browser draws the actual cursor. These small, pooled sparks add motion
  // without hiding it or repainting a full-screen canvas.
  const sparks = Array.from({ length: 6 }, () => {
    const spark = document.createElement("span");
    spark.className = "cursor-spark";
    spark.setAttribute("aria-hidden", "true");
    document.body.append(spark);
    return spark;
  });
  let index = 0;
  let last = 0;
  function emit(x, y, burst = false) {
    const spark = sparks[index++ % sparks.length];
    spark.getAnimations().forEach((animation) => animation.cancel());
    const dx = (Math.random() - .5) * (burst ? 40 : 15);
    const dy = (Math.random() - .5) * (burst ? 40 : 15) + 8;
    spark.animate([
      { transform: `translate3d(${x}px,${y}px,0) scale(1)`, opacity: .9 },
      { transform: `translate3d(${x + dx}px,${y + dy}px,0) scale(.1)`, opacity: 0 }
    ], { duration: burst ? 380 : 260, easing: "ease-out", fill: "none" });
  }
  function enabled(event) {
    return finePointer.matches && !reducedMotion.matches && event.pointerType === "mouse";
  }
  document.addEventListener("pointermove", (event) => {
    if (!enabled(event) || performance.now() - last < 45) return;
    last = performance.now();
    emit(event.clientX + 9, event.clientY + 12);
  }, { passive: true });
  document.addEventListener("pointerdown", (event) => {
    if (!enabled(event)) return;
    for (let i = 0; i < 3; i++) emit(event.clientX + 7, event.clientY + 8, true);
  }, { passive: true });
  function clear() {
    sparks.forEach((spark) => spark.getAnimations().forEach((animation) => animation.cancel()));
  }
  window.addEventListener("blur", clear);
  reducedMotion.addEventListener("change", clear);
})();
