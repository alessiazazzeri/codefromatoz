import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
for (const width of [390, 1440]) {
  test(`motion e pausa a ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await page.goto("/");
    await expect(page.locator("html")).toHaveClass(/motion-enabled/);
    const letter = page.locator(".sculpture-a");
    const ring = page.locator(".sculpture-ring-secondary");
    await expect(letter).toHaveCSS("animation-name", "none");
    await expect(ring).toHaveCSS("animation-name", "ring-settle");
    await expect(page.locator("em.hero-word")).toHaveCSS("animation-delay", "0.16s");
    const toggle = page.getByRole("button", {
      name: "Metti in pausa le animazioni",
    });
    await expect(toggle).toBeVisible();
    await expect(page.locator(".sculpture-star")).toHaveCSS(
      "animation-name",
      "star-turn",
    );
    await expect(ring).toHaveCSS("animation-iteration-count", "1");
    await expect(letter).toHaveCSS("translate", "none");
    await expect(page.locator(".sculpture")).toHaveCSS("transform", "none");
    const card = page.locator(".project").first();
    await card.scrollIntoViewIfNeeded();
    await expect(card).toHaveClass(/is-revealed/);
    await expect(card).toHaveCSS("opacity", "1");
    await toggle.scrollIntoViewIfNeeded();
    await toggle.click();
    await expect(page.locator("html")).toHaveClass(/motion-paused/);
    await expect(page.locator(".sculpture-star")).toHaveCSS(
      "animation-name",
      "none",
    );
    await expect(letter).toHaveCSS("animation-name", "none");
    await expect(ring).toHaveCSS("animation-name", "none");
    await expect(page.locator(".marquee-track")).toHaveCSS(
      "animation-name",
      "none",
    );
    await page.getByRole("button", { name: "Riprendi le animazioni" }).click();
    await expect(page.locator("html")).toHaveClass(/motion-enabled/);
    await expect(letter).toHaveCSS("animation-name", "none");
    await expect(page.locator("em.hero-word")).toHaveCSS("animation-name", "none");
    await page.emulateMedia({ reducedMotion: "reduce" });
    await expect(toggle).toBeHidden();
    await expect(page.locator(".sculpture-star")).toHaveCSS(
      "animation-name",
      "none",
    );
    await expect(page.locator(".will-reveal")).toHaveCount(0);
    await expect(page.locator(".sculpture")).toHaveCSS("transform", "none");
    await page.emulateMedia({ reducedMotion: "no-preference" });
    for (const element of await page.locator(".will-reveal").all()) {
      await element.scrollIntoViewIfNeeded();
      await expect(element).toHaveCSS("opacity", "1");
    }
    await page.evaluate(async () => {
      await Promise.all(
        document
          .getAnimations()
          .filter((a) => a.effect?.getComputedTiming().iterations !== Infinity)
          .map((a) => a.finished.catch(() => {})),
      );
    });
    // About code is a deliberately low-contrast, aria-hidden decorative texture.
    const results = await new AxeBuilder({ page })
      .exclude('.about-code[aria-hidden="true"]')
      .withTags(["wcag2a", "wcag2aa", "wcag21aa"])
      .analyze();
    expect(results.violations).toEqual([]);
    await page.locator("#contact").focus();
    await expect(page.locator("#contact")).toBeFocused();
  });
}
test("contenuti disponibili senza JavaScript", async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  await page.goto("/");
  await expect(page.locator(".project").first()).toBeVisible();
  await expect(page.locator(".motion-toggle")).toBeHidden();
  await expect(page.locator(".will-reveal")).toHaveCount(0);
  await context.close();
});

test("hero interattiva e anteprima completa anche con tastiera", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/");
  const words = page.locator(".hero-word");
  await expect(words).toHaveCount(3);
  await expect(words.first()).toHaveCSS("animation-name", "word-rise");
  const art = page.locator(".hero-art");
  await art.hover({ position: { x: 90, y: 120 } });
  const sculpture = page.locator(".sculpture");
  const offset = () => sculpture.evaluate(e => e.style.getPropertyValue("--pointer-x"));
  await expect.poll(offset).not.toBe("");
  await page.mouse.move(10, 10);
  await expect.poll(offset).toBe("");

  const project = page.locator("#work .project").first();
  const image = project.locator("img");
  await project.hover();
  await expect(image).toHaveCSS("translate", "none");
  await expect(image).toHaveCSS("scale", "none");
  await expect(art.locator(".sculpture-a")).toHaveCSS("translate", "none");
  await project.locator("a").focus();
  await expect(image).toHaveCSS("translate", "none");
  expect(await image.evaluate(el => {
    const frame = el.parentElement!.getBoundingClientRect();
    const rect = el.getBoundingClientRect();
    return Math.abs(rect.top - frame.top) < 1 && rect.bottom >= frame.bottom - 1;
  })).toBe(true);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(image).toHaveCSS("translate", "none");
  await expect(words.first()).toHaveCSS("animation-name", "none");
});

for (const width of [390, 1440]) {
  test(`ingresso card e ritmo per riga a ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await page.goto("/");
    const projects = page.locator("#work .project");
    await projects.first().scrollIntoViewIfNeeded();
    await expect(projects.first()).toHaveCSS("transform", "none");
    await expect(projects.first().locator("img")).toHaveCSS("animation-name", "ink-in");
    const arrow = projects.first().locator(".project-caption > span");
    await arrow.scrollIntoViewIfNeeded();
    await expect(arrow).toHaveCSS("animation-name", "arrow-in");
    await projects.nth(1).scrollIntoViewIfNeeded();
    await expect(projects.nth(1).locator("img")).toHaveCSS("animation-delay", width === 390 ? "0s" : "0.065s");
    await projects.first().locator("a").focus();
    await expect(projects.first()).toHaveCSS("animation-name", "none");
    await page.goto("/work#add-group");
    await expect(page.locator("#add-group")).not.toHaveClass(/will-reveal/);
    await expect(page.locator("#add-group")).toBeInViewport();
  });
}

test("ingressi interni e movimento ridotto", async ({ page }) => {
  for (const [path, selector, effect] of [
    ["/work", ".editorial-grid .project img", "ink-in"],
    ["/work/elena-bianchi", ".visual-gallery .case-media img", "ink-in"],
    ["/services", ".srv-tool-symbol", "symbol-in"],
    ["/about", ".ap-offline-star", "star-turn"],
    ["/contact", ".cp-final-visual > span[aria-hidden]", "arrow-in"],
  ]) {
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await page.goto(path);
    const accent = page.locator(selector).first();
    await accent.scrollIntoViewIfNeeded();
    await expect(accent).toHaveCSS("animation-name", effect);
    await expect(accent).toHaveCSS("animation-iteration-count", "1");
    await expect(page.locator(".srv-price-row, .ap-principles li, .cp-next li")
      .evaluateAll(rows => rows.every(el => getComputedStyle(el).transform === "none"))).resolves.toBe(true);
    await page.emulateMedia({ reducedMotion: "reduce" });
    await expect(accent).toHaveCSS("animation-name", "none");
    await expect(page.locator(".will-reveal")).toHaveCount(0);
  }
});
