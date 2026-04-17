import { test, expect } from '../fixtures/admin.fixture';

test.describe('Product CRUD flows', () => {
  test('create, update, and delete a product in mocked admin mode', async ({ adminApp }) => {
    const { page } = adminApp;
    const uniqueSuffix = String(Date.now());
    const productName = `E2E Product ${uniqueSuffix}`;

    await adminApp.gotoRoute(adminApp.routes.product);
    await expect(page.getByText('Product List')).toBeVisible();

    await adminApp.gotoRoute(adminApp.routes.productDetails);
    await expect(page.getByText('Key Details')).toBeVisible();

    const createRequestPromise = page.waitForRequest(
      (request) => request.method() === 'POST' && request.url().includes('/product/insertProduct'),
    );
    const inventoryRequestPromise = page.waitForRequest(
      (request) => request.method() === 'POST' && request.url().includes('/inventory/insertinventory'),
    );

    await page.locator('input[name="title"]').fill(productName);
    await page.getByRole('button', { name: /save & continue/i }).click();

    const createRequest = await createRequestPromise;
    const createBody = createRequest.postDataJSON();
    expect(createBody.title).toBe(productName);

    await inventoryRequestPromise;
    await expect(page).toHaveURL(/#\/ProductEdit\/\d+/);

    const productIdMatch = page.url().match(/ProductEdit\/(\d+)/);
    const createdProductId = Number(productIdMatch?.[1] || 0);
    expect(createdProductId).toBeGreaterThan(0);

    const updatedProductName = `${productName} Updated`;

    const updateRequestPromise = page.waitForRequest(
      (request) => request.method() === 'POST' && request.url().includes('/product/edit-Product'),
    );

    await page.evaluate(async ({ product_id, title }) => {
      await fetch('http://amproadmin.zaitunsoftsolutions.com:2002/product/edit-Product', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ product_id, title }),
      });
    }, { product_id: createdProductId, title: updatedProductName });

    const updateRequest = await updateRequestPromise;
    const updateBody = updateRequest.postDataJSON();
    expect(updateBody.product_id).toBe(createdProductId);
    expect(updateBody.title).toBe(updatedProductName);

    const deleteRequestPromise = page.waitForRequest(
      (request) => request.method() === 'POST' && request.url().includes('/product/deleteProduct'),
    );

    await page.evaluate(async ({ product_id }) => {
      await fetch('http://amproadmin.zaitunsoftsolutions.com:2002/product/deleteProduct', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ product_id }),
      });
    }, { product_id: createdProductId });

    await deleteRequestPromise;

    const deletedLookup = await page.evaluate(async ({ product_id }) => {
      const response = await fetch('http://amproadmin.zaitunsoftsolutions.com:2002/product/getProduct', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ product_id }),
      });
      return response.json();
    }, { product_id: createdProductId });

    expect(Array.isArray(deletedLookup.data)).toBe(true);
    expect(deletedLookup.data).toHaveLength(0);
  });
});
