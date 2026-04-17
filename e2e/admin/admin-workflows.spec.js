import { test, expect } from '../fixtures/admin.fixture';

test.describe('Admin workflows', () => {
  test('supplier search accepts filter input', async ({ adminApp }) => {
    await adminApp.gotoRoute(adminApp.routes.supplier);
    await adminApp.supplier.expectLoaded();
    await adminApp.supplier.searchInput.fill('Acme');
    await expect(adminApp.supplier.searchInput).toHaveValue('Acme');
  });

  test('sales order filter accepts tran number', async ({ adminApp }) => {
    await adminApp.gotoRoute(adminApp.routes.salesOrder);
    await expect(adminApp.page).toHaveURL(/#\/salesOrder$/);
    await adminApp.salesOrder.expectLoaded();
    await adminApp.salesOrder.tranNoFilter.fill('SO-1001');
    await expect(adminApp.salesOrder.tranNoFilter).toHaveValue('SO-1001');
  });

  test('sales order details route opens create form', async ({ adminApp }) => {
    await adminApp.gotoRoute(adminApp.routes.salesOrderDetails);
    await expect(adminApp.page).toHaveURL(/#\/SalesOrderDetails/);

    await adminApp.page
      .getByText('Loading...')
      .first()
      .waitFor({ state: 'hidden', timeout: 45000 })
      .catch(() => {});

    await expect(
      adminApp.page
        .locator('input[name="tran_no"], input[placeholder="Tran No"], input[name="tran_date"]')
        .first(),
    ).toBeVisible({ timeout: 45000 });
  });
});