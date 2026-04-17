import { test, expect } from '@playwright/test';

const HASH_ROUTES = {
  dashboard: '/#/Dashboard',
  purchaseOrder: '/#/PurchaseOrder',
  purchaseOrderDetail: '/#/PurchaseOrderDetail',
};

const SUPPLIER = {
  supplier_id: 2,
  supplier_code: 'S-1002',
  supplier_name: 'Acme Supplies',
  contact_person: 'John Tan',
  address_flat: '101 Mock Tower',
  address_street: 'Main Street',
  address_state: 'Central',
  address_country: 'Singapore',
  address_po_code: '123456',
};

const PRODUCT = {
  product_id: 9396,
  product_code: 'PROC-225',
  product_name: 'Mushroom',
  wholesale_price: 10,
  unit_price: 10,
  carton_price: 100,
  pcs_per_carton: 10,
  pieces_per_carton: 10,
  qty: 50,
  qty_in_stock: 50,
  unit: '1',
};

const CURRENCY = {
  currency_id: 1,
  currency_code: 'SGD',
  currency_name: 'Singapore Dollar',
  currency_rate: '1',
};

function makeOrderById(id, overrides = {}) {
  return {
    purchase_order_id: Number(id),
    tran_no: `PO-${id}`,
    tran_date: '2026-04-15',
    supplier_id: SUPPLIER.supplier_id,
    supplier_name: SUPPLIER.supplier_name,
    company_name: SUPPLIER.supplier_name,
    contact_person: SUPPLIER.contact_person,
    contact_address1: SUPPLIER.address_flat,
    contact_address2: SUPPLIER.address_street,
    contact_address3: SUPPLIER.address_state,
    country: SUPPLIER.address_country,
    postal_code: SUPPLIER.address_po_code,
    remarks: `Initial remarks ${id}`,
    req_delivery_date: '2026-04-20',
    status: 'Open',
    currency_id: CURRENCY.currency_id,
    currency_code: CURRENCY.currency_code,
    currency_name: CURRENCY.currency_name,
    currency_rate: CURRENCY.currency_rate,
    sub_total: 100,
    tax_amount: 9,
    net_total: 109,
    ...overrides,
  };
}

function makeLineItem(orderId, overrides = {}) {
  return {
    po_product_id: 7001,
    purchase_order_id: Number(orderId),
    product_id: PRODUCT.product_id,
    product_code: PRODUCT.product_code,
    product_name: PRODUCT.product_name,
    carton_qty: 1,
    loose_qty: 0,
    qty: 10,
    carton_price: 100,
    price: 10,
    total: 100,
    discount_percentage: 0,
    discount_amount: 0,
    total_price: 100,
    grossTotal: 100,
    UOM: 'PCS',
    ...overrides,
  };
}

async function installPurchaseOrderMocks(page) {
  const state = {
    remarksById: {
      9001: 'Initial remarks 9001',
      9003: 'Initial remarks 9003',
      9004: 'Initial remarks 9004',
    },
  };

  await page.route('**/*', async (route) => {
    const request = route.request();
    const url = request.url();
    const method = request.method();

    if (!url.includes('amproadmin.zaitunsoftsolutions.com:2002')) {
      await route.continue();
      return;
    }

    const json = (body) =>
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(body),
      });

    const parseBody = () => {
      try {
        return request.postDataJSON();
      } catch {
        return {};
      }
    };

    if (method === 'GET' && url.includes('/purchaseorder/getFilteredPurchaseOrder')) {
      return json({
        data: [
          {
            purchase_order_id: 9001,
            tran_no: 'PO-9001',
            tran_date: '2026-04-15',
            company_name: SUPPLIER.supplier_name,
            status: 'Open',
            sub_total: 100,
            tax_amount: 9,
            net_total: 109,
          },
        ],
        total: 1,
      });
    }

    if (method === 'GET' && url.includes('/supplier/getSupplier')) {
      return json({ data: [SUPPLIER] });
    }

    if (method === 'GET' && url.includes('/product/getProducts')) {
      return json({ data: [PRODUCT] });
    }

    if (method === 'GET' && url.includes('/currency/getCurrency')) {
      return json({ data: [CURRENCY] });
    }

    if (method === 'GET' && url.includes('/setting/getSettingsForCompany')) {
      return json({ data: [] });
    }

    if (method === 'GET' && url.includes('/api/supplier-info')) {
      return json({ data: {} });
    }

    if (method === 'GET' && url.includes('/api/supplier-products')) {
      return json({ data: [] });
    }

    if (method === 'GET' && url.includes('/purchaseorder/getPoProductsByPurchaseOrderId/')) {
      return json({
        data: {
          tran_no: 'PO-9001',
          status: 'Open',
          company_name: SUPPLIER.supplier_name,
          items: [
            {
              item_title: PRODUCT.product_name,
              quantity: 10,
            },
          ],
        },
      });
    }

    if (method === 'POST' && url.includes('/commonApi/getCodeValues')) {
      return json({ data: 'PO-NEW-0001' });
    }

    if (method === 'POST' && url.includes('/purchaseorder/getPurchaseOrderById')) {
      const body = parseBody();
      const orderId = Number(body.purchase_order_id || 9001);

      if (orderId === 9004) {
        return json({ data: [makeOrderById(orderId, { supplier_id: '', supplier_name: '', company_name: '' })] });
      }

      return json({ data: [makeOrderById(orderId, { remarks: state.remarksById[orderId] || `Initial remarks ${orderId}` })] });
    }

    if (method === 'POST' && url.includes('/purchaseorder/TabPurchaseOrderLineItemById')) {
      const body = parseBody();
      const orderId = Number(body.purchase_order_id || 9001);

      if (orderId === 9003 || orderId === 9004) {
        return json({ data: [] });
      }

      return json({ data: [makeLineItem(orderId)] });
    }

    if (method === 'POST' && url.includes('/currency/getCuerrencyByPurchaseOrderId')) {
      return json({ data: [CURRENCY] });
    }

    if (method === 'POST' && url.includes('/purchaseorder/insertPurchaseOrder')) {
      return json({ data: { insertId: 9010 } });
    }

    if (method === 'POST' && url.includes('/purchaseorder/editPurchaseOrder')) {
      const body = parseBody();
      const orderId = Number(body.purchase_order_id || 9001);
      state.remarksById[orderId] = body.remarks || state.remarksById[orderId];
      return json({ data: { success: true } });
    }

    if (method === 'POST' && (url.includes('/purchaseorder/editPoProduct') || url.includes('/purchaseorder/insertPoProduct'))) {
      return json({ data: { success: true } });
    }

    return json({ data: {}, total: 0 });
  });
}

async function ensureAuthenticated(page) {
  await page.goto(HASH_ROUTES.dashboard, { waitUntil: 'domcontentloaded' });

  const loginButton = page.getByRole('button', { name: /login/i });
  const loginEmail = page.locator('input[name="email"]');
  const redirectedToLogin =
    (await loginButton.isVisible().catch(() => false)) ||
    (await loginEmail.isVisible().catch(() => false));

  if (redirectedToLogin) {
    await page.evaluate(() => {
      localStorage.setItem('token', '123');
      localStorage.setItem(
        'user',
        JSON.stringify({
          id: 30,
          first_name: 'Client',
          email: 'testing@gmail.com',
          user_group_id: 16,
        }),
      );
    });

    await page.goto(HASH_ROUTES.dashboard, { waitUntil: 'domcontentloaded' });
  }
}

async function openPurchaseOrderList(page) {
  await ensureAuthenticated(page);
  await page.goto(HASH_ROUTES.purchaseOrder, { waitUntil: 'domcontentloaded' });

  await expect(page.getByRole('heading', { name: /purchase order management/i })).toBeVisible();
  await expect(page.getByPlaceholder('Tran No')).toBeVisible();
}

async function openTabByText(page, tabText) {
  const tabCandidate = page.locator('li, a, .nav-link').filter({ hasText: new RegExp(`^${tabText}$`, 'i') }).first();
  await expect(tabCandidate).toBeVisible();
  await tabCandidate.click();
}

async function selectSupplierFromSupplierTab(page) {
  const supplierCombobox = page.getByRole('combobox').first();
  await supplierCombobox.click();
  await supplierCombobox.fill(SUPPLIER.supplier_code);
  await page.getByText(`${SUPPLIER.supplier_code} - ${SUPPLIER.supplier_name}`).click();
}

test.describe.serial('Purchase Order E2E', () => {
  test.beforeEach(async ({ page }) => {
    await installPurchaseOrderMocks(page);
  });

  test('list page: filter and row selection works', async ({ page }) => {
    await openPurchaseOrderList(page);

    const firstTranLink = page.locator('tbody tr td a[href*="PurchaseOrderEdit/"]').first();
    const firstCheckbox = page.locator('tbody tr td input[type="checkbox"]').first();
    await expect(firstTranLink).toBeVisible();
    await expect(firstCheckbox).toBeVisible();

    const tranNo = (await firstTranLink.innerText()).trim();

    await page.getByPlaceholder('Tran No').fill(tranNo);

    const actionButtons = page.locator('.p-4.bg-light .row.mb-3 .col-md-10 > button');
    await expect(actionButtons.first()).toBeVisible();

    await actionButtons.first().click();
    await expect(firstTranLink).toContainText(tranNo);

    await firstCheckbox.check();
    await expect(firstCheckbox).toBeChecked();
  });

  test('list page: standard PDF print button opens a new page', async ({ page }) => {
    await openPurchaseOrderList(page);

    const firstCheckbox = page.locator('tbody tr td input[type="checkbox"]').first();
    await firstCheckbox.check();

    const actionButtons = page.locator('.p-4.bg-light .row.mb-3 .col-md-10 > button');
    const popupPromise = page.context().waitForEvent('page');
    await actionButtons.nth(1).click();
    const popup = await popupPromise;
    await popup.waitForLoadState('domcontentloaded');
    await expect(popup).toBeTruthy();
    await popup.close();
  });

  test('list page: print without price opens a new page', async ({ page }) => {
    await openPurchaseOrderList(page);

    const firstCheckbox = page.locator('tbody tr td input[type="checkbox"]').first();
    await firstCheckbox.check();

    await page.locator('button.dropdown-toggle').first().click();
    const popupPromise = page.context().waitForEvent('page');
    await page.getByRole('button', { name: /print without price/i }).click();
    const popup = await popupPromise;
    await popup.waitForLoadState('domcontentloaded');
    await expect(popup).toBeTruthy();
    await popup.close();
  });

  test('detail page: tabs and fields are visible', async ({ page }) => {
    await openPurchaseOrderList(page);

    await page.getByRole('button', { name: /new transaction/i }).click();
    await expect(page.getByRole('heading', { name: /add\/edit purchase order/i })).toBeVisible();

    await expect(page.locator('input[name="tran_no"]')).toBeVisible();
    await expect(page.locator('input[name="tran_date"]')).toBeVisible();
    await expect(page.locator('input[name="contact_address1"]')).toBeVisible();
    await expect(page.locator('input[name="company_name"]')).toBeVisible();
    await expect(page.locator('input[name="contact_person"]')).toBeVisible();
    await expect(page.locator('input[name="remarks"]')).toBeVisible();
    await expect(page.locator('input[name="country"]')).toBeVisible();
    await expect(page.locator('input[name="postal_code"]')).toBeVisible();
    await expect(page.locator('input[name="req_delivery_date"]')).toBeVisible();

    await openTabByText(page, 'Currency');
    await expect(page.getByText(/currency details/i)).toBeVisible();
    await expect(page.locator('select[name="currency_id"]')).toBeVisible();
    await expect(page.locator('input[name="currency_name"]')).toBeVisible();
    await expect(page.locator('input[name="currency_rate"]')).toBeVisible();

    await openTabByText(page, 'Supplier');
    await expect(page.getByText(/supplier code/i)).toBeVisible();

    await expect(page.locator('table thead')).toContainText('Product Code');
    await expect(page.locator('table thead')).toContainText('Product Name');
    await expect(page.locator('table thead')).toContainText('Gross Total');
  });

  test('detail page: required field validations show exact error messages', async ({ page }) => {
    await openPurchaseOrderList(page);

    await page.getByRole('button', { name: /new transaction/i }).click();
    await expect(page.getByRole('heading', { name: /add\/edit purchase order/i })).toBeVisible();

    await page.getByRole('button', { name: /^save$/i }).click();
    await expect(page.getByText('Please Enter currency Details.')).toBeVisible();

    await openTabByText(page, 'Currency');
    await page.locator('select[name="currency_id"]').selectOption('1');

    await openTabByText(page, 'Supplier');
    await page.getByRole('button', { name: /^save$/i }).click();
    await expect(page.getByText('Please Select Supplier.')).toBeVisible();

    await selectSupplierFromSupplierTab(page);
    await page.getByRole('button', { name: /^save$/i }).click();
    await expect(page.getByText('Please create LineItems.')).toBeVisible();
  });

  test('edit page: required validations in deterministic cases', async ({ page }) => {
    await ensureAuthenticated(page);

    await page.goto('/#/PurchaseOrderEdit/9004', { waitUntil: 'domcontentloaded' });
    await expect(page.getByRole('button', { name: /^save$/i })).toBeVisible();
    await openTabByText(page, 'Currency');
    await page.locator('select[name="currency_id"]').selectOption('');
    await page.getByRole('button', { name: /^save$/i }).click();
    await expect(page.getByText('Please Enter currency Details.')).toBeVisible();

    await page.goto('/#/PurchaseOrderEdit/9003', { waitUntil: 'domcontentloaded' });
    await page.reload({ waitUntil: 'domcontentloaded' });
    await expect(page.getByRole('heading', { name: /add\/edit purchase order/i })).toBeVisible();
    await expect(page.locator('input[name="tran_no"]')).toHaveValue('PO-9003');
    await page.getByRole('button', { name: /^save$/i }).click();
    await expect(page.getByText('Please create LineItems.')).toBeVisible();
  });

  test('edit page: save persists remarks', async ({ page }) => {
    await openPurchaseOrderList(page);

    const firstTranLink = page.locator('tbody tr td a[href*="PurchaseOrderEdit/"]').first();
    await firstTranLink.click();
    await expect(page.getByRole('heading', { name: /add\/edit purchase order/i })).toBeVisible();

    await expect(page.locator('input[name="remarks"]')).toBeVisible();

    const remarksInput = page.locator('input[name="remarks"]');
    const uniqueRemarks = `E2E remarks ${Date.now()}`;
    await remarksInput.fill(uniqueRemarks);

    await page.getByRole('button', { name: /^save$/i }).click();

    const successToast = page.getByText(/record edited successfully\./i);
    await expect(successToast).toBeVisible({ timeout: 20000 });

    await expect(page).toHaveURL(/#\/PurchaseOrder$/i, { timeout: 20000 });

    await page.goto('/#/PurchaseOrderEdit/9001', { waitUntil: 'domcontentloaded' });
    await expect(page.locator('input[name="remarks"]')).toHaveValue(uniqueRemarks);
  });
});
