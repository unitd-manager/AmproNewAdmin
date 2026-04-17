import { expect } from '@playwright/test';
import { ADMIN_ROUTES } from './admin-routes';

async function waitForAppToSettle(page) {
  const loading = page.getByText('Loading...').first();
  await loading.waitFor({ state: 'hidden', timeout: 12000 }).catch(() => {});
}

export async function seedAdminSession(page, overrides = {}) {
  const user = {
    id: 30,
    first_name: 'Client',
    email: 'testing@gmail.com',
    user_group_id: 16,
    ...overrides,
  };

  await page.addInitScript((sessionUser) => {
    window.localStorage.setItem('token', '123');
    window.localStorage.setItem('user', JSON.stringify(sessionUser));
  }, user);
}

export async function ensureAdminSession(page) {
  await seedAdminSession(page);
  await page.goto(ADMIN_ROUTES.dashboard.path, { waitUntil: 'domcontentloaded' });
  await waitForAppToSettle(page);

  const loginButton = page.getByRole('button', { name: /login/i });
  const loginEmail = page.locator('input[name="email"]');
  const redirectedToLogin =
    (await loginButton.isVisible().catch(() => false)) ||
    (await loginEmail.isVisible().catch(() => false));

  if (redirectedToLogin) {
    await seedAdminSession(page);
    await page.goto(ADMIN_ROUTES.dashboard.path, { waitUntil: 'domcontentloaded' });
    await waitForAppToSettle(page);
  }
}

export async function gotoAdminRoute(page, routeConfig) {
  await ensureAdminSession(page);
  await page.goto(routeConfig.path, { waitUntil: 'domcontentloaded' });
  await waitForAppToSettle(page);

  const stillLoading = await page.getByText('Loading...').first().isVisible().catch(() => false);
  if (stillLoading) {
    await seedAdminSession(page);
    await page.goto(routeConfig.path, { waitUntil: 'domcontentloaded' });
    await waitForAppToSettle(page);
  }

  await expect(page).toHaveURL(new RegExp(`${routeConfig.path.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`));
}