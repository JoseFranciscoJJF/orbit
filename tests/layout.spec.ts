import { test, expect } from '@playwright/test';

// FR-001, SC-001 — content region must scale with viewport width, not stay fixed at the
// pre-feature ~900px/~620px/~960px baselines regardless of a 1440px viewport.
test.describe('Desktop layout width (SC-001)', () => {
  const routes = ['/astronomy', '/about', '/search', '/near-earth-objects'];

  for (const route of routes) {
    test(`${route} content region is proportionally wide at 1440px`, async ({ page }) => {
      await page.setViewportSize({ width: 1440, height: 900 });
      await page.goto(route);

      const container = page.locator('orbit-container').first();
      await expect(container).toBeVisible({ timeout: 15000 });
      const box = await container.boundingBox();

      // Pre-feature baseline was ~900-960px regardless of viewport; the widened
      // Container ("wide" = 1280px incl. padding) must now clearly exceed that.
      expect(box!.width).toBeGreaterThan(1100);
    });
  }
});
