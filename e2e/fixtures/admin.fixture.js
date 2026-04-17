import { test as base } from '@playwright/test';
import { ensureAdminSession, gotoAdminRoute } from '../helpers/auth';
import { ADMIN_ROUTES } from '../helpers/admin-routes';
import { installAdminApiMocks } from '../helpers/api-mocks';
import { AdminShellPage } from '../pages/AdminShellPage';
import { SupplierPage } from '../pages/SupplierPage';
import { SalesOrderPage } from '../pages/SalesOrderPage';
import { SettingPage } from '../pages/SettingPage';

export const test = base.extend({
  adminApp: async ({ page }, use, testInfo) => {
    const backendMode = testInfo.project.metadata?.backend || 'mocked';
    if (backendMode === 'mocked') {
      await installAdminApiMocks(page);
    }

    await ensureAdminSession(page);

    await use({
      page,
      backendMode,
      routes: ADMIN_ROUTES,
      shell: new AdminShellPage(page),
      supplier: new SupplierPage(page),
      salesOrder: new SalesOrderPage(page),
      setting: new SettingPage(page),
      gotoRoute: async (routeConfig) => gotoAdminRoute(page, routeConfig),
    });
  },
});

export { expect } from '@playwright/test';