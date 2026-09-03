import { test, expect } from '@playwright/test';

test('app shell loads with ORBIT brand and primary navigation', async ({ page }) => {
  await page.goto('/');

  await expect(page.locator('.orbit-header__brand')).toHaveText('ORBIT');
  await expect(page.getByRole('navigation', { name: 'Primary' })).toBeVisible();
  await expect(page.locator('.orbit-footer')).toBeVisible();
});

test('i18n (Transloco) renders real Portuguese translations by default (BR-052)', async ({ page }) => {
  await page.goto('/');

  await expect(page.getByRole('link', { name: 'Astronomia' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Objetos Próximos da Terra' })).toBeVisible();
  await expect(page.locator('.orbit-footer')).toContainText('Dados científicos cortesia da NASA.');
});
