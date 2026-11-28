import { test, expect } from '@playwright/test';

test.describe('Near-Earth Objects page', () => {
  test('loads NEO page with week navigator', async ({ page }) => {
    await page.goto('/near-earth-objects');

    await expect(page).toHaveTitle(/ORBIT — Objetos Próximos da Terra/);
    await expect(page.locator('.orbit-neo-week-nav')).toBeVisible();
  });

  test('shows current week by default', async ({ page }) => {
    await page.goto('/near-earth-objects');

    const range = page.locator('.orbit-neo-week-nav__range');
    await expect(range).toBeVisible();
    await expect(range).toContainText('2026');
  });

  test('week navigator prev button updates URL', async ({ page }) => {
    await page.goto('/near-earth-objects?start=2026-09-04');
    await page.locator('.orbit-neo-week-nav__btn').first().click();
    await expect(page).toHaveURL(/start=2026-08-28/);
  });

  test('week navigator next button updates URL', async ({ page }) => {
    await page.goto('/near-earth-objects?start=2026-08-01');
    await page.locator('.orbit-neo-week-nav__btn').last().click();
    await expect(page).toHaveURL(/start=2026-08-08/);
  });

  test('shows NEO cards or empty/error state — never blank', async ({ page }) => {
    await page.goto('/near-earth-objects');

    const cards = page.locator('.orbit-neo-card');
    const empty = page.locator('[role="status"]');
    const error = page.locator('[role="alert"]');
    const skeleton = page.locator('orbit-skeleton').first();

    await expect(cards.first().or(empty).or(error).or(skeleton)).toBeVisible({ timeout: 20000 });
  });

  test('loads NEO data and shows cards with real API', async ({ page, request }) => {
    const apiCheck = await request.get('http://localhost:8787/neo/feed?start=2026-09-04&end=2026-09-10').catch(() => null);
    if (!apiCheck || !apiCheck.ok()) {
      test.skip(true, 'ORBIT API unavailable — requires live worker');
    }

    test.slow();
    await page.goto('/near-earth-objects');

    await expect(page.locator('.orbit-neo-card').first()).toBeVisible({ timeout: 30000 });
    const cards = page.locator('.orbit-neo-card');
    expect(await cards.count()).toBeGreaterThan(0);
  });

  test('URL state persists on direct navigation', async ({ page }) => {
    await page.goto('/near-earth-objects?start=2026-08-15');

    const range = page.locator('.orbit-neo-week-nav__range');
    await expect(range).toContainText('ago');
  });

  // FR-002, SC-002 — the grid must actually use desktop width, not stay single-column.
  test('cards form a multi-column grid at desktop width (SC-002)', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/near-earth-objects');

    const cards = page.locator('.orbit-neo-card');
    await expect(cards.first()).toBeVisible({ timeout: 20000 });
    const count = await cards.count();
    test.skip(count < 3, 'Not enough NEOs returned this week to assert column count');

    const lefts = new Set<number>();
    for (let i = 0; i < Math.min(count, 6); i++) {
      const box = await cards.nth(i).boundingBox();
      if (box) lefts.add(Math.round(box.x));
    }
    expect(lefts.size).toBeGreaterThanOrEqual(3);
  });

  test('cards stay single-column at mobile width (390px)', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/near-earth-objects');

    const cards = page.locator('.orbit-neo-card');
    await expect(cards.first()).toBeVisible({ timeout: 20000 });
    const count = await cards.count();
    test.skip(count < 2, 'Not enough NEOs returned this week to assert column count');

    const firstBox = await cards.nth(0).boundingBox();
    const secondBox = await cards.nth(1).boundingBox();
    expect(Math.round(firstBox!.x)).toBe(Math.round(secondBox!.x));
  });

  // FR-008 — the week-range label must never collide with prev/next at mobile widths.
  test('week-range label fits within two lines and never overlaps prev/next at 390px', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/near-earth-objects');

    const range = page.locator('.orbit-neo-week-nav__range');
    const prevBtn = page.locator('.orbit-neo-week-nav__btn').first();
    const nextBtn = page.locator('.orbit-neo-week-nav__btn').last();
    await expect(range).toBeVisible();

    const rangeBox = await range.boundingBox();
    const prevBox = await prevBtn.boundingBox();
    const nextBox = await nextBtn.boundingBox();

    // Roughly two lines max: a single line of this font is ~20px tall: allow up to ~48px.
    expect(rangeBox!.height).toBeLessThan(48);
    // No vertical overlap with either button (range must be on its own line below them).
    expect(rangeBox!.y).toBeGreaterThanOrEqual(prevBox!.y + prevBox!.height - 2);
    expect(rangeBox!.y).toBeGreaterThanOrEqual(nextBox!.y + nextBox!.height - 2);
  });
});
