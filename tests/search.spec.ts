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
