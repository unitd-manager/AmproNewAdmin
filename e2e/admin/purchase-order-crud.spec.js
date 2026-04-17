import { test, expect } from '../fixtures/admin.fixture';

test.describe('Purchase Order CRUD flows', () => {
  test('create path validation, update, and delete in purchase order module', async ({ adminApp }) => {
    const { page } = adminApp;

    await adminApp.gotoRoute(adminApp.routes.purchaseOrder);
    await expect(page.getByRole('heading', { name: /purchase order management/i })).toBeVisible();

    await page.getByRole('button', { name: /new transaction/i }).first().click();
    await expect(page.getByText('Add/Edit Purchase Order')).toBeVisible();

    const codeRequestPromise = page.waitForRequest(
      (request) => request.method() === 'POST' && request.url().includes('/commonApi/getCodeValues'),
    );

    await page.getByRole('button', { name: /^save$/i }).click();
    const codeRequest = await codeRequestPromise;
    const codeBody = codeRequest.postDataJSON();
    expect(String(codeBody.type).toLowerCase()).toBe('purchaseorder');

    await expect(page.getByText('Please Enter currency Details.')).toBeVisible();

    await adminApp.gotoRoute(adminApp.routes.purchaseOrder);
    const firstOrderLink = page.locator('tbody tr td a[href*="PurchaseOrderEdit/"]').first();
    await firstOrderLink.click();

    await expect(page.getByText('Add/Edit Purchase Order')).toBeVisible();

    const updatedRemarks = `Updated by Playwright ${Date.now()}`;
    await page.locator('input[name="remarks"]').fill(updatedRemarks);

    const updateRequestPromise = page.waitForRequest(
      (request) => request.method() === 'POST' && request.url().includes('/purchaseorder/editPurchaseOrder'),
    );

    await page.getByRole('button', { name: /^save$/i }).click();

    const updateRequest = await updateRequestPromise;
    const updateBody = updateRequest.postDataJSON();
    expect(updateBody.remarks).toBe(updatedRemarks);

    await adminApp.gotoRoute(adminApp.routes.purchaseOrder);
    const firstCheckbox = page.locator('tbody tr input[type="checkbox"]').first();
    await firstCheckbox.check();

    const deleteRequestPromise = page.waitForRequest(
      (request) => request.method() === 'POST' && request.url().includes('/purchaseorder/deletePurchaseorder'),
    );

    page.once('dialog', (dialog) => dialog.accept());
    await page.locator('.row.mb-3 button.btn-danger').first().click();

    await deleteRequestPromise;
    await expect(page.getByText('PO-9001')).toHaveCount(0);
  });
});
