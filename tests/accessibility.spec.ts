import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

// The real accessibility audit (SESSION-016, 2026-12-01) ran as a one-off Node script
// against these same 5 routes + 4 interactive states and found 2 real WCAG violations
// (invalid ARIA listbox structure, aria-label overriding visible text). That script was
// never committed, so neither the audit nor its regression protection survived past that
// session. This file makes the same coverage permanent, as part of the Playwright suite.
const WCAG_TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'];
const ROUTES = ['/astronomy', '/near-earth-objects', '/explore', '/search', '/about'];

async function expectNoViolations(page: import('@playwright/test').Page): Promise<void> {
  const results = await new AxeBuilder({ page }).withTags(WCAG_TAGS).analyze();
  expect(results.violations, JSON.stringify(results.violations, null, 2)).toEqual([]);
}

test.describe('Accessibility (axe-core, WCAG 2.0/2.1 A+AA)', () => {
  for (const route of ROUTES) {
    test(`${route} has zero violations`, async ({ page }) => {
      await page.goto(route);
      await expectNoViolations(page);
    });
  }

  test('Detail Drawer open (Astronomy) has zero violations', async ({ page }) => {
    await page.goto('/astronomy/2026-09-03');
    const trigger = page.locator('.orbit-obs__media-trigger');
    await expect(trigger).toBeVisible({ timeout: 15000 });
    await trigger.click();
    await expect(page.locator('.orbit-detail-drawer')).toBeVisible();
    await expectNoViolations(page);
  });

  test('mobile nav menu open has zero violations', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/astronomy');
    await page.locator('.orbit-navigation__toggle').click();
    await expectNoViolations(page);
  });

  test('language switcher dropdown open has zero violations', async ({ page }) => {
    await page.goto('/astronomy');
    await page.locator('.orbit-lang-switcher__trigger').click();
    await expectNoViolations(page);
  });

  test('privacy drawer open has zero violations', async ({ page }) => {
    await page.goto('/about');
    await page.getByRole('button', { name: 'Privacidade' }).click();
    await expectNoViolations(page);
  });
});
