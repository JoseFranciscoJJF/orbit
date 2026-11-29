import { test, expect } from '@playwright/test';

// Found live (2026-11-29): the scroll-based mobile nav from 001-ui-ux-optimization no
// longer fit once a 5th item (Explore) was added — it visually overlapped the language
// switcher ("Explorar" faded mid-word into the scroll-affordance gradient). Replaced with
// a hamburger-triggered dropdown panel; SC-004's intent ("every nav item reachable on
// mobile") is preserved, the mechanism changed.
test.describe('Mobile header and navigation', () => {
  test('nav toggle and language switcher share one row at 390px (no wrap)', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/astronomy');

    const toggle = page.locator('.orbit-navigation__toggle');
    const switcher = page.locator('orbit-language-switcher');
    const toggleBox = await toggle.boundingBox();
    const switcherBox = await switcher.boundingBox();

    expect(Math.abs(toggleBox!.y - switcherBox!.y)).toBeLessThan(20);
  });

  test('nav links are hidden until the toggle is clicked, then every item is reachable (SC-004)', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/astronomy');

    const nav = page.locator('.orbit-navigation');
    const toggle = page.locator('.orbit-navigation__toggle');
    const sobre = page.getByRole('link', { name: 'Sobre' });

    await expect(nav).toBeHidden();
    await toggle.click();
    await expect(nav).toBeVisible();
    await expect(sobre).toBeVisible();

    // All 5 items present and visible, not clipped/overlapping anything.
    for (const name of ['Astronomia', 'Explorar', 'Objetos Próximos da Terra', 'Pesquisar', 'Sobre']) {
      await expect(page.getByRole('link', { name })).toBeVisible();
    }
  });

  test('clicking a nav link closes the menu', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/astronomy');

    await page.locator('.orbit-navigation__toggle').click();
    await page.getByRole('link', { name: 'Explorar' }).click();

    await expect(page).toHaveURL(/\/explore/);
    await expect(page.locator('.orbit-navigation')).toBeHidden();
  });

  test('Escape closes the menu', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/astronomy');

    await page.locator('.orbit-navigation__toggle').click();
    await expect(page.locator('.orbit-navigation')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.locator('.orbit-navigation')).toBeHidden();
  });

  test('desktop keeps the full horizontal nav, no toggle button', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/astronomy');

    await expect(page.locator('.orbit-navigation__toggle')).toBeHidden();
    await expect(page.locator('.orbit-navigation')).toBeVisible();
    await expect(page.getByRole('link', { name: 'Explorar' })).toBeVisible();
  });
});
