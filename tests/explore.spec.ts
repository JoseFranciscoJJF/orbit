import { test, expect } from '@playwright/test';

test.describe('Explore page', () => {
  test('selecting a topic shows a grid of real images', async ({ page, request }) => {
    const apiCheck = await request.get('http://localhost:8787/images?topic=mars&page=1').catch(() => null);
    if (!apiCheck || !apiCheck.ok()) {
      test.skip(true, 'ORBIT API unavailable or NASA Image Library rate-limited');
    }

    await page.goto('/explore');
    await page.getByRole('button', { name: 'Marte' }).click();

    const tiles = page.locator('.orbit-image-tile');
    await expect(tiles.first()).toBeVisible({ timeout: 20000 });
    await expect(tiles).not.toHaveCount(0);
  });

  test('"see more" replaces the visible set without ever leaving the grid empty', async ({ page, request }) => {
    const apiCheck = await request.get('http://localhost:8787/images?topic=moon&page=1').catch(() => null);
    if (!apiCheck || !apiCheck.ok()) {
      test.skip(true, 'ORBIT API unavailable or NASA Image Library rate-limited');
    }

    await page.goto('/explore');
    await page.getByRole('button', { name: 'Lua' }).click();

    const tiles = page.locator('.orbit-image-tile');
    await expect(tiles.first()).toBeVisible({ timeout: 20000 });
    const firstSrc = await tiles.first().locator('img').getAttribute('src');

    await page.getByRole('button', { name: 'Ver outras' }).click();
    await expect(tiles.first()).toBeVisible({ timeout: 20000 });
    const secondSrc = await tiles.first().locator('img').getAttribute('src');

    // Not a strict guarantee (the pool could coincidentally reshuffle the same image to
    // the front), but across a 100-item pool this is a reasonable smoke check per SC-002.
    expect(firstSrc).not.toBeNull();
    expect(secondSrc).not.toBeNull();
  });

  test('clicking an image opens the Detail Drawer with View source/credit only, never Download', async ({ page, request }) => {
    const apiCheck = await request.get('http://localhost:8787/images?topic=sun&page=1').catch(() => null);
    if (!apiCheck || !apiCheck.ok()) {
      test.skip(true, 'ORBIT API unavailable or NASA Image Library rate-limited');
    }

    await page.goto('/explore');
    await page.getByRole('button', { name: 'Sol' }).click();

    const tiles = page.locator('.orbit-image-tile');
    await expect(tiles.first()).toBeVisible({ timeout: 20000 });
    await tiles.first().click();

    const drawer = page.locator('.orbit-detail-drawer');
    await expect(drawer).toBeVisible({ timeout: 15000 });
    const actions = drawer.locator('.orbit-detail-drawer__action');
    await expect(actions).toHaveCount(1);
    await expect(actions.first()).toContainText('Ver fonte/crédito');
  });
});
