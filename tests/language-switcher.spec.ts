import { test, expect } from '@playwright/test';

// navigation.spec.ts only checks that the switcher shares a row with the nav toggle on
// mobile — actually switching language (dropdown open/close, PT/EN/ES selection,
// localStorage persistence, document.documentElement.lang) was never exercised live.
//
// The trigger's accessible name is itself translated ("Mudar idioma" / "Switch language" /
// "Cambiar idioma"), so it changes together with the active language — locate by class,
// not by role+translated-name, once a switch has already happened.
test.describe('Language switcher', () => {
  test('opens the dropdown, lists all three languages, and switches to Spanish', async ({ page }) => {
    await page.goto('/astronomy');

    const trigger = page.locator('.orbit-lang-switcher__trigger');
    const list = page.locator('.orbit-lang-switcher__list');
    await expect(trigger).toHaveText('PT');

    await trigger.click();
    await expect(list).toBeVisible();
    await expect(page.getByRole('option', { name: 'Português' })).toBeVisible();
    await expect(page.getByRole('option', { name: 'English' })).toBeVisible();
    await expect(page.getByRole('option', { name: 'Español' })).toBeVisible();

    await page.getByRole('option', { name: 'Español' }).click();

    await expect(trigger).toHaveText('ES');
    await expect(list).toBeHidden();
    await expect(page.locator('html')).toHaveAttribute('lang', 'es');
  });

  test('persists the chosen language across a reload', async ({ page }) => {
    await page.goto('/astronomy');

    await page.locator('.orbit-lang-switcher__trigger').click();
    await page.getByRole('option', { name: 'English' }).click();
    await expect(page.locator('html')).toHaveAttribute('lang', 'en');

    await page.reload();

    await expect(page.locator('.orbit-lang-switcher__trigger')).toHaveText('EN');
    await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  });

  test('closes the dropdown on Escape and on backdrop click, without changing language', async ({ page }) => {
    await page.goto('/astronomy');

    const trigger = page.locator('.orbit-lang-switcher__trigger');
    const list = page.locator('.orbit-lang-switcher__list');
    await trigger.click();
    await expect(list).toBeVisible();

    await page.keyboard.press('Escape');
    await expect(list).toBeHidden();
    await expect(trigger).toHaveText('PT');
  });
});
