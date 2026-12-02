import { test, expect } from '@playwright/test';

test.describe('About page', () => {
  test('loads with the three sections (mission, data sources, creator)', async ({ page }) => {
    await page.goto('/about');

    await expect(page.getByRole('heading', { name: 'ORBIT', level: 1 })).toBeVisible();
    await expect(page.getByText('Astronomy Picture of the Day (APOD)')).toBeVisible();
    await expect(page.getByText('Near Earth Object Web Service (NeoWs)')).toBeVisible();
    await expect(page.getByRole('link', { name: 'LinkedIn' })).toBeVisible();
    await expect(page.getByRole('link', { name: 'GitHub' })).toBeVisible();
  });

  test('external creator links open in a new tab without a window.opener leak', async ({ page }) => {
    await page.goto('/about');

    for (const name of ['LinkedIn', 'GitHub']) {
      const link = page.getByRole('link', { name });
      await expect(link).toHaveAttribute('target', '_blank');
      await expect(link).toHaveAttribute('rel', /noopener/);
    }
  });

  test('sets SEO title and description', async ({ page }) => {
    await page.goto('/about');

    await expect(page).toHaveTitle(/ORBIT — Sobre/);
    const description = page.locator('meta[name="description"]');
    await expect(description).toHaveAttribute('content', /ORBIT/);
  });
});
