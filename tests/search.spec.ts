import { test, expect } from '@playwright/test';

// FR-010, spec.md User Story 4 — the native <input type="date"> itself follows the
// browser/OS locale regardless of `lang` (verified during implementation, research.md §7
// Correction), but the text the user actually reads next to it must be PT-consistent.
test.describe('Search page date locale (FR-010)', () => {
  test('shows a PT-formatted date read-out next to the native date input', async ({ page }) => {
    await page.goto('/search');

    const readout = page.locator('.orbit-search__date-readout');
    await expect(readout).toBeVisible();
    // PT month names are full words (e.g. "novembro"), never the US MM/DD/YYYY shape.
    await expect(readout).toHaveText(/\d{1,2} [a-zç]+ \d{4}/);
    await expect(readout).not.toHaveText(/^\d{2}\/\d{2}\/\d{4}$/);
  });

  test('read-out updates when the date input changes', async ({ page }) => {
    await page.goto('/search');

    const input = page.locator('#orbit-search-date');
    await input.fill('2026-01-15');
    await input.dispatchEvent('change');

    await expect(page.locator('.orbit-search__date-readout')).toContainText('janeiro');
  });
});

// FR-014, spec.md User Story 4 — the Astronomy result becomes a clickable image thumbnail
// instead of a text-only card (confirmed, during /speckit-plan, that Search rendered zero
// live data before this feature — this is new data-driven behavior, not a pure restyle).
test.describe('Search page shows images (FR-014)', () => {
  test('the Astronomy result renders as an image thumbnail, not the old text-only card', async ({ page, request }) => {
    const apiCheck = await request.get('http://localhost:8787/apod?date=2026-09-03').catch(() => null);
    if (!apiCheck || !apiCheck.ok()) {
      test.skip(true, 'ORBIT API unavailable or NASA rate-limited');
    }

    await page.goto('/search?q=2026-09-03');

    const imageCard = page.locator('.orbit-search__card--image');
    await expect(imageCard).toBeVisible({ timeout: 20000 });
    await expect(imageCard.locator('img')).toBeVisible();

    // NEO result stays a text/link card — explicitly out of scope (spec.md Assumptions).
    await expect(page.locator('a.orbit-search__card').last()).toHaveAttribute('href', /near-earth-objects/);
  });

  test('clicking the Astronomy thumbnail opens the Detail Drawer', async ({ page, request }) => {
    const apiCheck = await request.get('http://localhost:8787/apod?date=2026-09-03').catch(() => null);
    if (!apiCheck || !apiCheck.ok()) {
      test.skip(true, 'ORBIT API unavailable or NASA rate-limited');
    }

    await page.goto('/search?q=2026-09-03');

    const imageCard = page.locator('.orbit-search__card--image');
    await expect(imageCard).toBeVisible({ timeout: 20000 });
    await imageCard.click();

    const drawer = page.locator('.orbit-detail-drawer');
    await expect(drawer).toBeVisible();
    await expect(drawer.locator('.orbit-detail-drawer__title')).toBeVisible();
    // No full-page navigation away from /search.
    await expect(page).toHaveURL(/\/search\?q=2026-09-03/);
  });
});
