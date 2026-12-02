import { test, expect } from '@playwright/test';

// InfoDrawer (shared/ui/info-drawer/) had zero E2E coverage — only DetailDrawer's
// mechanics (dialog/backdrop/Escape) were ever exercised in a real browser.
test.describe('Privacy drawer (footer)', () => {
  test('opens from the footer link, shows the privacy text, and closes on Escape', async ({ page }) => {
    await page.goto('/about');

    const trigger = page.getByRole('button', { name: 'Privacidade' });
    await trigger.click();

    const dialog = page.locator('.orbit-info-drawer');
    await expect(dialog).toBeVisible();
    await expect(dialog).toContainText('O ORBIT não recolhe dados pessoais.');

    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();
  });

  test('closes via the close button and via backdrop click', async ({ page }) => {
    await page.goto('/about');

    await page.getByRole('button', { name: 'Privacidade' }).click();
    const dialog = page.locator('.orbit-info-drawer');
    await expect(dialog).toBeVisible();

    await dialog.getByRole('button', { name: /Fechar/ }).click();
    await expect(dialog).toBeHidden();

    await page.getByRole('button', { name: 'Privacidade' }).click();
    await expect(dialog).toBeVisible();
    // Click the backdrop, not the content box, by targeting the dialog element itself
    // at a point outside its (flex-centered) content.
    await dialog.click({ position: { x: 2, y: 2 } });
    await expect(dialog).toBeHidden();
  });

  test('is reachable from every page via the shared footer', async ({ page }) => {
    for (const route of ['/astronomy', '/near-earth-objects', '/explore', '/search']) {
      await page.goto(route);
      await expect(page.getByRole('button', { name: 'Privacidade' })).toBeVisible();
    }
  });
});
