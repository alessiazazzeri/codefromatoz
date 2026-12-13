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

// Keep the original breaks, emphasis, links and spacing in the heading.
function prepareWords(heading: HTMLElement) {
  const walker = document.createTreeWalker(heading, NodeFilter.SHOW_TEXT);
  const nodes: Text[] = [];
  while (walker.nextNode()) {
    const node = walker.currentNode as Text;
    if (!node.parentElement?.closest('[aria-hidden="true"]')) nodes.push(node);
  }
  let index = 0;
  for (const node of nodes) {
    const pieces = node.data.split(/(\s+)/).map(part => {
      if (!part.trim()) return part;
      const word = document.createElement("span");
      word.className = "rise-word";
      word.textContent = part;
      word.style.setProperty("--word-delay", Math.min(index++, 8) * 55 + "ms");
      return word;
    });
    node.replaceWith(...pieces);
  }
}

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
  const cursor = panel?.querySelector<HTMLElement>(".design-cursor");
  const resetPointer = () => {
    if (cursor) cursor.hidden = true;
    visual?.style.removeProperty("--pointer-x");
    visual?.style.removeProperty("--pointer-y");
  };
  const followPointer = (event: PointerEvent) => {
    if (!panel || !visual || !finePointer.matches || event.pointerType === "touch") return;
    const rect = panel.getBoundingClientRect();
    if (cursor) {
      cursor.hidden = !!(event.target as Element).closest("button");
      cursor.style.translate = `${event.clientX - rect.left + 13}px ${event.clientY - rect.top + 13}px`;
    }
    const x = (event.clientX - rect.left) / rect.width - 0.5;
    const y = (event.clientY - rect.top) / rect.height - 0.5;
    visual.style.setProperty("--pointer-x", `${x * 22}px`);
    visual.style.setProperty("--pointer-y", `${y * 16}px`);
  };
  panel?.addEventListener("pointermove", followPointer);
  panel?.addEventListener("pointerleave", resetPointer);
  panel?.addEventListener("pointercancel", resetPointer);

  const cards = ".project, .service-grid article, .quest-visual, .case-media, .srv-tool-row";
  const headings = "main:not(.legal-page) :is(h1:not(#hero-title), h2)";
  const copy = [
    ".hero-bottom p", ".section-heading p", ".services-intro p", ".service-grid h3",
    ".service-grid article > p", ".about-copy p", ".contact-bottom p", ".quest-headline",
    ".project-caption p", ".project-caption a > span", ".index-intro p",
    ".case-hero-bottom p", ".case-prose p", "p.case-prose", ".story-columns p",
    ".srv-hero-bottom p", ".srv-prose p", ".srv-lead", ".srv-tool-row h3",
    ".srv-timeline li p", ".srv-price-description", ".ap-prose p", ".ap-lead",
    ".ap-principles h3", ".ap-principles p", ".cp-intro p", ".cp-lead", ".cp-next li h3", ".cp-next li p",
    ".cp-form-intro p", "main:not(.legal-page) .eyebrow",
  ].join(",");
  // A caption can be well below the top of a tall image. Animate its arrow
  // only when the arrow itself reaches the viewport.
  const accents = [
    ".project-caption > span", ".heading-arrow", ".quest-corner", ".big-star",
    ".contact-top > span", ".contact-arrow", ".index-intro > span",
    ".quests-heading > span", ".visual-gallery-top > span", ".ap-portrait-star",
    ".ap-offline-star", ".cp-final-visual > span[aria-hidden]",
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
          element.style.setProperty("--card-delay", Math.min(column, 4) * 65 + "ms");
        }
        if (element.classList.contains("motion-title")) prepareWords(element);
        element.classList.add("is-revealed");
      }
    },
    { threshold: 0, rootMargin: "0px 0px 12px" },
  );

  const clearReveal = (element: HTMLElement) => {
    observer.unobserve(element);
    if (element.classList.contains("motion-title")) {
      element.querySelectorAll(".rise-word").forEach(word => word.replaceWith(word.textContent ?? ""));
      element.normalize();
    }
    element.classList.remove("will-reveal", "is-revealed", "motion-card", "motion-title", "motion-copy");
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
    [cards, headings, copy, accents, ".about-visual"].join(","),
  );
  for (const element of targets) {
    const card = element.matches(cards);
    const title = element.matches(headings);
    if ((!atStart || element.matches(".about-visual")) && element.getBoundingClientRect().top < innerHeight) continue;
    element.classList.add("will-reveal");
    if (card) element.classList.add("motion-card");
    if (title) element.classList.add("motion-title");
    if (element.matches(copy)) element.classList.add("motion-copy");
    observer.observe(element);
  }
  showDestination();
  document.addEventListener("focusin", showDestination);
  window.addEventListener("hashchange", showDestination);

  cleanup = () => {
    observer.disconnect();
    panel?.removeEventListener("pointermove", followPointer);
    panel?.removeEventListener("pointerleave", resetPointer);
    panel?.removeEventListener("pointercancel", resetPointer);
    resetPointer();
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
