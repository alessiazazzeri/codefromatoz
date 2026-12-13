const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
const root = document.documentElement;
const toggle = document.querySelector<HTMLButtonElement>(".motion-toggle");
const visual = document.querySelector<HTMLElement>(".sculpture");
const hero = document.querySelector<HTMLElement>(".hero");
// Only play the entrance on initial load, never on resume.
root.classList.toggle("hero-intro", !!hero && !preference.matches && window.scrollY === 0);
let paused = false;
let cleanup = () => {};

function configureMotion() {
  cleanup();
  const enabled = !preference.matches && !paused;
  root.classList.toggle("motion-paused", !enabled);
  root.classList.toggle("motion-enabled", enabled);
  if (toggle) {
    toggle.hidden = preference.matches;
    toggle.setAttribute("aria-pressed", String(paused));
    toggle.setAttribute(
      "aria-label",
      paused ? "Riprendi le animazioni" : "Metti in pausa le animazioni",
    );
    toggle.querySelector("span")!.textContent = paused ? ">" : "||";
  }
  if (!enabled) {
    root.classList.remove("hero-intro");
    return;
  }

  const panel = visual?.closest<HTMLElement>(".hero-art");
  const finePointer = matchMedia("(hover: hover) and (pointer: fine)");
  const resetPointer = () => {
    visual?.style.removeProperty("--pointer-x");
    visual?.style.removeProperty("--pointer-y");
  };
  const followPointer = (event: PointerEvent) => {
    if (!panel || !visual || !finePointer.matches || event.pointerType === "touch") return;
    const rect = panel.getBoundingClientRect();
    const x = (event.clientX - rect.left) / rect.width - 0.5;
    const y = (event.clientY - rect.top) / rect.height - 0.5;
    visual.style.setProperty("--pointer-x", `${x * 60}px`);
    visual.style.setProperty("--pointer-y", `${y * 46}px`);
  };
  panel?.addEventListener("pointermove", followPointer);
  panel?.addEventListener("pointerleave", resetPointer);
  panel?.addEventListener("pointercancel", resetPointer);

  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        entry.target.classList.add("is-revealed");
        observer.unobserve(entry.target);
      }
    },
    { threshold: 0.08 },
  );
  document
    .querySelectorAll<HTMLElement>(
      ".section-top, .section-heading, .project, .services-intro, .service-grid article, .about-visual, .about-copy, .contact",
    )
    .forEach((element) => {
      // Leave initially visible content visible; animate only upcoming content.
      if (element.getBoundingClientRect().top < innerHeight) return;
      element.classList.add("will-reveal");
      observer.observe(element);
    });

  let frame = 0;
  function updateParallax() {
    frame = 0;
    if (!hero || !visual) return;
    const bounds = hero.getBoundingClientRect();
    if (bounds.bottom < 0 || bounds.top > innerHeight) return;
    const distance = Math.max(-12, Math.min(12, -bounds.top * 0.025));
    visual.style.setProperty("--parallax-y", `${distance}px`);
  }
  const onScroll = () => {
    if (!frame) frame = requestAnimationFrame(updateParallax);
  };
  window.addEventListener("scroll", onScroll, { passive: true });
  updateParallax();
  cleanup = () => {
    observer.disconnect();
    panel?.removeEventListener("pointermove", followPointer);
    panel?.removeEventListener("pointerleave", resetPointer);
    panel?.removeEventListener("pointercancel", resetPointer);
    resetPointer();
    window.removeEventListener("scroll", onScroll);
    cancelAnimationFrame(frame);
    visual?.style.removeProperty("--parallax-y");
    document
      .querySelectorAll(".will-reveal")
      .forEach((element) =>
        element.classList.remove("will-reveal", "is-revealed"),
      );
  };
}
toggle?.addEventListener("click", () => {
  paused = !paused;
  configureMotion();
});
preference.addEventListener("change", configureMotion);
configureMotion();
