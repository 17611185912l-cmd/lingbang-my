import { expect, test } from "@playwright/test";

for (const creator of ["closed", "open"]) {
  test(`personal sections survive unavailable image requests (${creator})`, async ({ page }) => {
    await page.route("**/assets/invitation/**", async route => {
      if (route.request().resourceType() === "image") await route.abort("failed");
      else await route.continue();
    });
    await page.goto(`/?creator=${creator}`);
    const sections = page.locator(".source-section");
    await expect(sections).toHaveCount(creator === "closed" ? 5 : 4);
    await expect.poll(() => sections.locator("img").evaluateAll(images => images.every(image => {
      const img = image as HTMLImageElement;
      return img.complete && img.naturalWidth > 0;
    }))).toBe(true);

    for (const viewport of [{ width: 1100, height: 1100 }, { width: 390, height: 844 }]) {
      await page.setViewportSize(viewport);
      const before = await sections.evaluateAll(elements => elements.map(element => {
        const { top, height, width } = element.getBoundingClientRect();
        return { top, height, width };
      }));
      for (const section of before) expect(section.height).toBeGreaterThan(40);
      // Even a browser image decode error must not collapse whole cards.
      const originalSources = await sections.locator("img").evaluateAll(images => images.map(image => {
        const img = image as HTMLImageElement;
        const src = img.src;
        img.src = "data:image/png;base64,broken";
        return src;
      }));
      await expect.poll(() => sections.locator("img").evaluateAll(images => images.every(image => {
        const img = image as HTMLImageElement;
        return img.complete && img.naturalWidth === 0;
      }))).toBe(true);
      const after = await sections.evaluateAll(elements => elements.map(element => {
        const { top, height, width } = element.getBoundingClientRect();
        return { top, height, width };
      }));
      after.forEach((section, index) => {
        expect(section.height).toBeCloseTo(before[index].height, 1);
        expect(section.top).toBeCloseTo(before[index].top, 1);
      });
      await sections.locator("img").evaluateAll((images, sources) => images.forEach((image, index) => {
        (image as HTMLImageElement).src = sources[index];
      }), originalSources);
      await expect.poll(() => sections.locator("img").evaluateAll(images => images.every(image => (image as HTMLImageElement).naturalWidth > 0))).toBe(true);
    }
  });
}
