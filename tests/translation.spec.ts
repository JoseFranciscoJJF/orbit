import { test, expect } from '@playwright/test';

// User-initiated translation of NASA's own English explanation text (ObservationDetail,
// DetailDrawer) via the Worker's /translate route (MyMemory Translated API — genuinely
// free, no key, no card; replaced Azure Translator on 2026-11-30 after Azure's free tier
// turned out to require a card on file). Never automatic.
test.describe('Translatable text', () => {
  test('no Translate affordance shown in English (default source language)', async ({ page }) => {
    await page.goto('/astronomy/2026-09-03');
    await expect(page.locator('.orbit-obs__explanation')).toBeVisible({ timeout: 15000 });

    // Default UI language is pt — switch to en via the switcher to test the English case.
    await page.locator('.orbit-lang-switcher__trigger').click();
    await page.getByRole('option', { name: 'English' }).click();

    await expect(page.locator('.orbit-translatable-text__action')).toHaveCount(0);
  });

  test('Translate button appears in Portuguese (default language) for English NASA text', async ({ page }) => {
    await page.goto('/astronomy/2026-09-03');
    await expect(page.locator('.orbit-obs__explanation')).toBeVisible({ timeout: 15000 });

    await expect(page.locator('.orbit-translatable-text__action')).toBeVisible();
    await expect(page.locator('.orbit-translatable-text__action')).toContainText('Traduzir');
  });

  // Real live path — MyMemory needs zero configuration (no key, no card), so this is a
  // genuine end-to-end translation against the real provider, no mocking at all.
  test('clicking Translate performs a real translation (MyMemory needs no configuration), shows a disclosure, and can be reverted', async ({ page }) => {
    await page.goto('/astronomy/2026-09-03');
    await expect(page.locator('.orbit-obs__explanation')).toBeVisible({ timeout: 15000 });

    const originalText = await page.locator('.orbit-translatable-text__content').textContent();
    await page.locator('.orbit-translatable-text__action').click();

    await expect(page.locator('.orbit-translatable-text__disclosure')).toBeVisible({ timeout: 15000 });
    const translatedText = await page.locator('.orbit-translatable-text__content').textContent();
    expect(translatedText).not.toBe(originalText);

    await page.getByRole('button', { name: /original/i }).click();
    await expect(page.locator('.orbit-translatable-text__content')).toHaveText(originalText ?? '');
  });

  // Mocked failure path — verifies the UI contract (compact error, original text stays
  // readable) for a provider outage/quota-exceeded scenario, without waiting for the real
  // daily quota to actually run out.
  test('a provider failure shows a compact error, never blocking the original text', async ({ page }) => {
    await page.goto('/astronomy/2026-09-03');
    await expect(page.locator('.orbit-obs__explanation')).toBeVisible({ timeout: 15000 });

    const explanationText = await page.locator('.orbit-translatable-text__content').textContent();
    await page.route('**/translate', (route) =>
      route.fulfill({
        status: 429,
        contentType: 'application/problem+json',
        body: JSON.stringify({ code: 'PROVIDER_RATE_LIMITED', message: 'Translation provider daily quota exceeded' }),
      }),
    );

    await page.locator('.orbit-translatable-text__action').click();
    await expect(page.locator('.orbit-translatable-text__status--error')).toBeVisible({ timeout: 10000 });
    await expect(page.locator('.orbit-translatable-text__content')).toHaveText(explanationText ?? '');
  });

  // Mocked success path — verifies the UI contract in isolation (disclosure shown, toggle
  // back to original works) without depending on network/provider latency.
  test('a mocked successful translation shows the translated text with a disclosure, and can be reverted', async ({ page }) => {
    await page.goto('/astronomy/2026-09-03');
    await expect(page.locator('.orbit-obs__explanation')).toBeVisible({ timeout: 15000 });

    await page.route('**/translate', (route) =>
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ translatedText: 'TEXTO TRADUZIDO DE TESTE' }),
      }),
    );

    await page.locator('.orbit-translatable-text__action').click();
    await expect(page.locator('.orbit-translatable-text__content')).toContainText('TEXTO TRADUZIDO DE TESTE');
    await expect(page.locator('.orbit-translatable-text__disclosure')).toBeVisible();

    await page.getByRole('button', { name: /original/i }).click();
    await expect(page.locator('.orbit-translatable-text__content')).not.toContainText('TEXTO TRADUZIDO DE TESTE');
  });

  test('the Detail Drawer explanation also offers translation (shared component, second consumer)', async ({ page }) => {
    await page.goto('/astronomy/2026-09-03');
    await page.locator('.orbit-obs__media-trigger').click();
    await expect(page.locator('.orbit-detail-drawer')).toBeVisible();

    await expect(page.locator('.orbit-detail-drawer .orbit-translatable-text__action')).toBeVisible();
  });
});
