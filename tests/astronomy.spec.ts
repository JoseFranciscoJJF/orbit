import { test, expect } from '@playwright/test';

test.describe('Astronomy page', () => {
  test('redirects / to /astronomy', async ({ page }) => {
    await page.goto('/');
    await expect(page).toHaveURL(/\/astronomy/);
  });

  test('DateNavigator is visible with correct date and disabled Next at today', async ({ page }) => {
    await page.goto('/astronomy');

    const nav = page.locator('.orbit-date-nav');
    await expect(nav).toBeVisible();

    const today = new Date().toISOString().slice(0, 10);
    await expect(page.locator('.orbit-date-nav time')).toHaveAttribute('dateTime', today);

    const buttons = nav.locator('button');
    await expect(buttons.nth(1)).toBeDisabled();
  });

  test('Previous button navigates to prior date without requiring observation load', async ({ page }) => {
    await page.goto('/astronomy/2026-09-03');
    await expect(page.locator('.orbit-date-nav time')).toHaveAttribute('dateTime', '2026-09-03');

    await page.locator('.orbit-date-nav button').first().click();
    await expect(page).toHaveURL('/astronomy/2026-09-02');
    await expect(page.locator('.orbit-date-nav time')).toHaveAttribute('dateTime', '2026-09-02');
  });

  test('Next button navigates to next date (today uses canonical /astronomy URL)', async ({ page }) => {
    await page.goto('/astronomy/2026-09-03');
    await expect(page.locator('.orbit-date-nav time')).toHaveAttribute('dateTime', '2026-09-03');

    await page.locator('.orbit-date-nav button').nth(1).click();
    // 2026-09-04 is today — router navigates to canonical /astronomy
    await expect(page).toHaveURL(/\/astronomy(\/2026-09-04)?$/);
    const date = page.locator('.orbit-date-nav time');
    await expect(date).toHaveAttribute('dateTime', /2026-09-0[34]/);
  });

  test('page shows skeleton or observation or error — never blank', async ({ page }) => {
    await page.goto('/astronomy/2026-09-03');

    const skeleton = page.locator('orbit-skeleton').first();
    const obs = page.locator('.orbit-obs');
    const error = page.locator('[role="alert"]');
    const empty = page.locator('[role="status"]');

    await expect(skeleton.or(obs).or(error).or(empty)).toBeVisible({ timeout: 15000 });
  });

  test('when observation loads, SEO title and og tags are set', async ({ page, request }) => {
    // Requires the ORBIT API worker running on :8787 with a valid NASA API key (not DEMO_KEY)
    const apiCheck = await request.get('http://localhost:8787/apod?date=2026-09-03').catch(() => null);
    if (!apiCheck || !apiCheck.ok()) {
      test.skip(true, 'ORBIT API unavailable or NASA rate-limited — run with a valid NASA API key');
    }

    test.slow();
    await page.goto('/astronomy/2026-09-03');
    await expect(page.locator('h1')).toBeVisible({ timeout: 45000 });

    await expect(page).toHaveTitle(/^ORBIT — /);
    const ogTitle = await page.locator('meta[property="og:title"]').getAttribute('content');
    expect(ogTitle).toMatch(/^ORBIT — /);
    const ogImage = await page.locator('meta[property="og:image"]').getAttribute('content');
    expect(ogImage).toMatch(/^https:\/\//);
  });

  test('DateNavigator labels are translated to Portuguese', async ({ page }) => {
    await page.goto('/astronomy/2026-09-03');

    const buttons = page.locator('.orbit-date-nav button');
    await expect(buttons.first()).toContainText('Anterior');
    await expect(buttons.last()).toContainText('Seguinte');
  });

  // FR-004/FR-012, spec.md User Story 2 — reproduces the exact live incident caught during
  // the UI/UX audit (a 200 OK response whose image is really a 121x102 site logo).
  //
  // Note: this app does SSR — the FIRST fetch for a navigation happens in the Angular
  // Universal Node process, which `page.route()` cannot intercept (it only sees requests
  // made by the browser's own network stack). So every test here does a real initial
  // navigation first (hydrates normally), THEN installs the route mock, THEN triggers a
  // client-side re-fetch via the DateNavigator — only that second fetch is interceptable.
  test('a low-resolution 200 OK image is replaced by the Fallback Imagery Set, never shown raw', async ({ page }) => {
    await page.goto('/astronomy/2026-09-05');
    await expect(page.locator('.orbit-date-nav')).toBeVisible({ timeout: 15000 });

    await page.route('**/apod**', (route) =>
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          date: '2026-09-06',
          title: 'NASA Science',
          explanation: 'Test explanation.',
          url: 'https://science.nasa.gov/wp-content/themes/nasa-child/assets/images/nasa-logo@2x.png',
          hdurl: 'https://science.nasa.gov/wp-content/themes/nasa-child/assets/images/nasa-logo@2x.png',
          media_type: 'image',
          service_version: 'v1',
        }),
      }),
    );
    await page.locator('.orbit-date-nav button').nth(1).click(); // client-side nav → hits the mock

    const fallback = page.locator('orbit-fallback-image');
    await expect(fallback).toBeVisible({ timeout: 15000 });
    await expect(fallback.locator('.orbit-fallback-image__caption')).toBeVisible();
    // The broken logo must never be the rendered <img> inside MediaViewer.
    await expect(page.locator('.orbit-media-viewer__img')).toHaveCount(0);
  });

  // FR-012/FR-013 — total provider failure must show the Fallback Imagery Set as the
  // dominant visual, with a compact (not full-page) error indicator still available.
  test('a total provider failure (503) shows the Fallback Imagery Set, with a compact retry indicator', async ({ page }) => {
    await page.goto('/astronomy/2026-09-05');
    await expect(page.locator('.orbit-date-nav')).toBeVisible({ timeout: 15000 });

    await page.route('**/apod**', (route) => route.fulfill({ status: 503, body: '{}' }));
    await page.locator('.orbit-date-nav button').nth(1).click(); // client-side nav → hits the mock

    const fallback = page.locator('orbit-fallback-image');
    await expect(fallback).toBeVisible({ timeout: 15000 });

    const compactError = page.locator('.orbit-error-state--compact');
    await expect(compactError).toBeVisible();
    await expect(compactError.locator('button')).toBeVisible();
    // Must never regress to the old full-page takeover (no compact modifier).
    await expect(page.locator('.orbit-error-state:not(.orbit-error-state--compact)')).toHaveCount(0);
  });

  // FR-001/FR-002/FR-003/FR-004, spec.md User Story 1 — the Detail Drawer, real browser
  // (Escape/focus-trap rely on native <dialog>.showModal(), which jsdom doesn't implement —
  // confirmed during implementation — so this is the only place these are actually verified).
  test('clicking the daily image opens the Detail Drawer in place; Escape closes it and returns focus', async ({ page }) => {
    await page.goto('/astronomy/2026-09-03');
    const trigger = page.locator('.orbit-obs__media-trigger');
    await expect(trigger).toBeVisible({ timeout: 15000 });

    await trigger.click();
    const drawer = page.locator('.orbit-detail-drawer');
    await expect(drawer).toBeVisible();
    await expect(drawer.locator('.orbit-detail-drawer__title')).toBeVisible();
    await expect(drawer.locator('.orbit-detail-drawer__explanation')).toBeVisible();
    await expect(page).toHaveURL('/astronomy/2026-09-03'); // no full-page navigation

    await page.keyboard.press('Escape');
    await expect(drawer).toBeHidden();
    await expect(trigger).toBeFocused();
  });

  test('Detail Drawer shows exactly one action, Download or View source, never both', async ({ page }) => {
    await page.goto('/astronomy/2026-09-03');
    const trigger = page.locator('.orbit-obs__media-trigger');
    await expect(trigger).toBeVisible({ timeout: 15000 });
    await trigger.click();

    const actions = page.locator('.orbit-detail-drawer__action');
    await expect(actions).toHaveCount(1);
  });

  // FR-005/FR-006, spec.md User Story 3 — real APOD dates sampled live all carry a non-empty
  // copyright field (photographer credits are near-universal for astrophotography), so the
  // credited branch is verified against real data; the public-domain branch (genuinely rare
  // live) is verified via the same route-mock technique already used for the degraded-image
  // scenarios above.
  test('a credited real date shows View source/credit, never Download', async ({ page }) => {
    await page.goto('/astronomy/2026-09-01'); // real copyright: "Paulo Ferreira"
    const trigger = page.locator('.orbit-obs__media-trigger');
    await expect(trigger).toBeVisible({ timeout: 15000 });
    await trigger.click();

    const drawer = page.locator('.orbit-detail-drawer');
    await expect(drawer.locator('.orbit-detail-drawer__action')).toHaveCount(1);
    await expect(drawer.locator('.orbit-detail-drawer__action')).toContainText('Ver fonte/crédito');
    await expect(drawer.locator('.orbit-detail-drawer__credit')).toContainText('Paulo Ferreira');
  });

  test('an empty-copyright response shows a direct Download action, never View source', async ({ page }) => {
    await page.goto('/astronomy/2026-09-05');
    await expect(page.locator('.orbit-date-nav')).toBeVisible({ timeout: 15000 });

    await page.route('**/apod**', (route) =>
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          date: '2026-09-06',
          title: 'Public domain test image',
          explanation: 'Test explanation.',
          url: 'https://example.com/test.jpg',
          hdurl: 'https://example.com/test-hd.jpg',
          media_type: 'image',
          source_url: 'https://science.nasa.gov/apod/2026/09/06/test',
          service_version: 'v1',
        }),
      }),
    );
    await page.locator('.orbit-date-nav button').nth(1).click(); // client-side nav → hits the mock

    const trigger = page.locator('.orbit-obs__media-trigger');
    await expect(trigger).toBeVisible({ timeout: 15000 });
    await trigger.click();

    const drawer = page.locator('.orbit-detail-drawer');
    await expect(drawer.locator('.orbit-detail-drawer__action')).toHaveCount(1);
    await expect(drawer.locator('.orbit-detail-drawer__action')).toContainText('Descarregar');
    await expect(drawer.locator('.orbit-detail-drawer__credit')).toHaveCount(0);
  });

  test('browser back navigation while the Drawer is open does not leave the app broken', async ({ page }) => {
    // Needs a real second history entry (a plain page.goto() alone has nothing to go
    // "back" to within an isolated test context) — a client-side date navigation creates one.
    await page.goto('/astronomy/2026-09-02');
    await expect(page.locator('.orbit-date-nav')).toBeVisible({ timeout: 15000 });
    await page.locator('.orbit-date-nav button').nth(1).click();
    await expect(page).toHaveURL('/astronomy/2026-09-03');

    const trigger = page.locator('.orbit-obs__media-trigger');
    await expect(trigger).toBeVisible({ timeout: 15000 });
    await trigger.click();
    await expect(page.locator('.orbit-detail-drawer')).toBeVisible();

    await page.goBack();
    // The underlying page must still be intact and functional either way.
    await expect(page.locator('.orbit-date-nav')).toBeVisible({ timeout: 15000 });
  });
});
