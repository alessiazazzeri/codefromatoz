const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
const root = document.documentElement;
const toggle = document.querySelector<HTMLButtonElement>(".motion-toggle");
const visual = document.querySelector<HTMLElement>(".sculpture");
const hero = document.querySelector<HTMLElement>(".hero");
// Only play the entrance on initial load, never on resume.
root.classList.toggle("hero-intro", !!hero && !preference.matches && window.scrollY === 0);
let paused = false;
let initialLoad = true;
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

  const cards = [
    ".project", ".service-grid article", ".quest-visual", ".case-media",
    ".srv-tool-row", ".srv-price-row", ".srv-timeline li",
    ".cp-next li", ".cp-final-visual", ".ap-principles li",
  ].join(",");
  const headings = [
    ".section-heading h2", ".services-intro h2", ".about-copy h2",
    ".quest-copy h2", ".contact h2", ".work-index h2", ".case-section h2",
    ".case-next h2", ".services-page h2", ".contact-page h2", ".about-page h2",
    ".index-hero h1", ".case-hero h1", ".srv-hero h1", ".cp-hero h1",
  ].join(",");
  const observer = new IntersectionObserver(
    (entries) => {
      // Only stagger siblings crossing together in the same visual row.
      // Measure before applying transforms, including after a breakpoint change.
      const rows = new Map<Element, { top: number; column: number }>();
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        const element = entry.target as HTMLElement;
        observer.unobserve(element);
        if (!element.classList.contains("will-reveal")) continue;
        const parent = element.parentElement;
        if (parent && element.classList.contains("motion-card")) {
          const top = entry.boundingClientRect.top;
          const previous = rows.get(parent);
          const column = previous && Math.abs(top - previous.top) < 2
            ? previous.column + 1 : 0;
          rows.set(parent, { top, column });
          element.style.setProperty("--card-delay", Math.min(column, 4) * 90 + "ms");
        }
        element.classList.add("is-revealed");
      }
    },
    { threshold: 0 },
  );

  const clearReveal = (element: HTMLElement) => {
    observer.unobserve(element);
    element.classList.remove("will-reveal", "is-revealed", "motion-card", "motion-title");
    element.style.removeProperty("--card-delay");
  };
  // Never mask a focused link or a destination reached from a project card.
  const showDestination = () => {
    document.querySelectorAll<HTMLElement>(
      ".will-reveal:is(:target, :focus-within), :target .will-reveal",
    ).forEach(clearReveal);
  };
  const atStart = initialLoad && !location.hash && window.scrollY === 0;
  const targets = document.querySelectorAll<HTMLElement>(
    [cards, headings, ".section-top", ".about-visual"].join(","),
  );
  for (const element of targets) {
    const card = element.matches(cards);
    const title = element.matches(headings);
    if ((!atStart || (!card && !title)) && element.getBoundingClientRect().top < innerHeight) continue;
    element.classList.add("will-reveal");
    if (card) element.classList.add("motion-card");
    if (title) element.classList.add("motion-title");
    observer.observe(element);
  }
  showDestination();
  document.addEventListener("focusin", showDestination);
  window.addEventListener("hashchange", showDestination);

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
    document.removeEventListener("focusin", showDestination);
    window.removeEventListener("hashchange", showDestination);
    targets.forEach(clearReveal);
  };
}
toggle?.addEventListener("click", () => {
  paused = !paused;
  configureMotion();
});
preference.addEventListener("change", configureMotion);
configureMotion();
initialLoad = false;
