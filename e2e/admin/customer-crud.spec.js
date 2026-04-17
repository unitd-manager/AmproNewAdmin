import { test, expect } from '../fixtures/admin.fixture';

test.describe('Customer CRUD flows', () => {
  test('create, update, and delete a customer from admin routes', async ({ adminApp }) => {
    const { page } = adminApp;
    const uniqueSuffix = String(Date.now());
    const customerCode = `CUST-${uniqueSuffix.slice(-6)}`;
    const customerName = `E2E Customer ${uniqueSuffix}`;
    const updatedName = `${customerName} Updated`;

    await adminApp.gotoRoute(adminApp.routes.customerDetails);
    await page
      .getByText('Loading...')
      .first()
      .waitFor({ state: 'hidden', timeout: 45000 })
      .catch(() => {});

    await expect(page.locator('input[name="customer_code"]')).toBeVisible({ timeout: 45000 });
    await expect(page.locator('input[name="company_name"]')).toBeVisible({ timeout: 45000 });

    await page.locator('input[name="customer_code"]').fill(customerCode);
    await page.locator('input[name="company_name"]').fill(customerName);

    const createRequestPromise = page.waitForRequest(
      (request) => request.method() === 'POST' && request.url().includes('/company/insertCompany'),
    );

    await page.getByRole('button', { name: /^save$/i }).click();

    const createRequest = await createRequestPromise;
    const createBody = createRequest.postDataJSON();
    expect(createBody.customer_code).toBe(customerCode);
    expect(createBody.company_name).toBe(customerName);

    await expect(page).toHaveURL(/#\/CustomerEdit\/\d+/);

    await page.locator('input[name="company_name"]').fill(updatedName);
    await page.locator('input[name="mobile"]').first().fill('81234567');
    await page.locator('input[name="email"]').first().fill('e2e.customer@test.local');

    const updateRequestPromise = page.waitForRequest(
      (request) => request.method() === 'POST' && request.url().includes('/contact/editContact'),
    );

    await page.getByRole('button', { name: /^save$/i }).click();

    const updateRequest = await updateRequestPromise;
    const updateBody = updateRequest.postDataJSON();
    expect(updateBody.company_name).toBe(updatedName);
    expect(updateBody.mobile).toBe('81234567');
    expect(updateBody.email).toBe('e2e.customer@test.local');

    await adminApp.gotoRoute(adminApp.routes.customer);
    const targetRow = page.locator('tbody tr').filter({ hasText: updatedName }).first();
    await expect(targetRow).toBeVisible();

    const deleteRequestPromise = page.waitForRequest(
      (request) => request.method() === 'POST' && request.url().includes('/contact/deleteContact'),
    );

    page.once('dialog', (dialog) => dialog.accept());
    await targetRow.locator('button[title="Delete"]').click();

    const deleteRequest = await deleteRequestPromise;
    const deleteBody = deleteRequest.postDataJSON();
    expect(Number(deleteBody.company_id)).toBeGreaterThan(0);

    await expect(page.getByText(updatedName)).toHaveCount(0);
  });
});
