import { test, expect } from '@playwright/test';
import { ensureAdminSession } from '../helpers/auth';

test.describe('Admin live backend contract @live', () => {
  test('dashboard and key routes resolve against live backend @live', async ({ page }) => {
    await ensureAdminSession(page);

    await page.goto('/#/Dashboard', { waitUntil: 'domcontentloaded' });
    await expect(page).toHaveURL(/#\/Dashboard$/);

    await page.goto('/#/Customer', { waitUntil: 'domcontentloaded' });
    await expect(page).toHaveURL(/#\/Customer$/);

    await page.goto('/#/PurchaseOrder', { waitUntil: 'domcontentloaded' });
    await expect(page).toHaveURL(/#\/PurchaseOrder$/);
  });
});
