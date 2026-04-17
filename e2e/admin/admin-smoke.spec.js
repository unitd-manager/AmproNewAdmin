import { test, expect } from '../fixtures/admin.fixture';

test.describe('Admin smoke coverage', () => {
  test('dashboard route loads without missing-page state', async ({ adminApp }) => {
    await adminApp.gotoRoute(adminApp.routes.dashboard);
    await adminApp.shell.expectReadyText(adminApp.routes.dashboard.readyText);
    await adminApp.shell.expectNoMissingPageState();
  });

  test('supplier list renders search controls', async ({ adminApp }) => {
    await adminApp.gotoRoute(adminApp.routes.supplier);
    await adminApp.supplier.expectLoaded();
    await adminApp.shell.expectNoMissingPageState();
  });

  test('sales order list renders main filters', async ({ adminApp }) => {
    await adminApp.gotoRoute(adminApp.routes.salesOrder);
    await adminApp.salesOrder.expectLoaded();
    await adminApp.shell.expectNoMissingPageState();
  });

  test('setting list renders seeded config row', async ({ adminApp }) => {
    await adminApp.gotoRoute(adminApp.routes.setting);
    await adminApp.setting.expectLoaded();
    await adminApp.shell.expectNoMissingPageState();
  });
});