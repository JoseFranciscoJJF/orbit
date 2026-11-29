import { test, expect } from '@playwright/test';

// On mobile, nav links live behind a hamburger toggle (navigation.spec.ts covers that
// behavior directly) — open it here too since this file's intent is "the links exist and
// are reachable", not "they're visible with zero interaction" on every viewport.
async function openMobileNavIfPresent(page: import('@playwright/test').Page): Promise<void> {
  const toggle = page.locator('.orbit-navigation__toggle');
  if (await toggle.isVisible()) {
    await toggle.click();
  }
}

test('app shell loads with ORBIT brand and primary navigation', async ({ page }) => {
  await page.goto('/');

  await expect(page.locator('.orbit-header__brand')).toHaveText('ORBIT');
  await openMobileNavIfPresent(page);
  await expect(page.getByRole('navigation', { name: 'Primary' })).toBeVisible();
  await expect(page.locator('.orbit-footer')).toBeVisible();
});

test('i18n (Transloco) renders real Portuguese translations by default (BR-052)', async ({ page }) => {
  await page.goto('/');

  await openMobileNavIfPresent(page);
  await expect(page.getByRole('link', { name: 'Astronomia' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Objetos Próximos da Terra' })).toBeVisible();
  await expect(page.locator('.orbit-footer')).toContainText('Dados científicos cortesia da NASA.');
});
