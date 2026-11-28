import { test, expect } from '@playwright/test';

// FR-006/FR-007, spec.md User Story 3 — language switcher must stay in the same row as
// nav (no orphaned second line), and every nav item must be reachable by scrolling even
// though it's visually clipped at narrow widths.
test.describe('Mobile header and navigation', () => {
  test('language switcher shares one row with nav at 390px (no wrap)', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/astronomy');

    const nav = page.locator('.orbit-navigation');
    const switcher = page.locator('orbit-language-switcher');
    const navBox = await nav.boundingBox();
    const switcherBox = await switcher.boundingBox();

    // Same row = roughly the same vertical position (allow for baseline/padding alignment
    // slop between the nav links and the switcher buttons — a real wrap-to-second-row
    // regression would differ by a full row height, ~30-40px+, not a few px).
    expect(Math.abs(navBox!.y - switcherBox!.y)).toBeLessThan(20);
  });

  test('every nav item is reachable by scrolling the nav container at 390px (SC-004)', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/astronomy');

    const nav = page.locator('.orbit-navigation');
    const sobre = page.getByRole('link', { name: 'Sobre' });

    await expect(sobre).toBeAttached();
    await nav.evaluate((el) => { el.scrollLeft = el.scrollWidth; });
    await expect(sobre).toBeVisible();
  });
});
