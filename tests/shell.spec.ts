import { test, expect } from '@playwright/test';

test('app shell loads with ORBIT brand and primary navigation', async ({ page }) => {
  await page.goto('/');

  await expect(page.locator('.orbit-header__brand')).toHaveText('ORBIT');
  await expect(page.getByRole('navigation', { name: 'Primary' })).toBeVisible();
  await expect(page.locator('.orbit-footer')).toBeVisible();
});
