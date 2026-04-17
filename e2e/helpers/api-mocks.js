const API_HOST = 'amproadmin.zaitunsoftsolutions.com:2002';

function toNumber(value, fallback = 0) {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
}

function json(route, body) {
  return route.fulfill({
    status: 200,
    contentType: 'application/json',
    headers: {
      'access-control-allow-origin': '*',
      'access-control-allow-methods': 'GET,POST,PUT,DELETE,OPTIONS',
      'access-control-allow-headers': '*',
    },
    body: JSON.stringify(body),
  });
}

function isApiRequest(url) {
  return url.includes(API_HOST);
}

function parseBody(request) {
  try {
    return request.postDataJSON() || {};
  } catch {
    return {};
  }
}

function nextCode(prefix, id) {
  return `${prefix}-${String(id).padStart(4, '0')}`;
}

export async function installAdminApiMocks(page) {
  const state = {
    ids: {
      customer: 120,
      product: 220,
      purchaseOrder: 320,
      poProduct: 420,
    },
    customers: [
      {
        company_id: 1,
        customer_code: 'CUST-0001',
        company_name: 'Acme Retail',
        first_name: 'Ava',
        mobile: '81234567',
        phone: '61234567',
        email: 'ops@acme.test',
        address1: '1 Alpha Street',
        address2: 'Suite 12',
        address_country: 'Singapore',
        address_po_code: '123456',
        is_active: 1,
      },
    ],
    suppliers: [
      {
        supplier_id: 2,
        supplier_code: 'S-1002',
        supplier_name: 'Acme Supplies',
        company_name: 'Acme Supplies',
        contact_person: 'John Tan',
        address_flat: '101 Mock Tower',
        address_street: 'Main Street',
        address_state: 'Central',
        address_country: 'Singapore',
        address_po_code: '123456',
        mobile: '81234567',
        email: 'sales@acme.test',
        is_active: 1,
      },
    ],
    products: [
      {
        product_id: 10,
        product_code: 'PRD-0010',
        product_name: 'Mushroom',
        title: 'Mushroom',
        department_id: 1,
        department_name: 'Produce',
        category_id: 1,
        sub_category_id: 1,
        brand: 'Generic',
        supplier_id: 2,
        purchase_unit_cost: 8,
        unit_price: 10,
        wholesale_price: 10,
        carton_price: 100,
        pcs_per_carton: 10,
        pieces_per_carton: 10,
        qty_in_stock: 50,
        unit: 'PCS',
      },
    ],
    purchaseOrders: [
      {
        purchase_order_id: 9001,
        tran_no: 'PO-9001',
        tran_date: '2026-04-15',
        supplier_id: 2,
        supplier_name: 'Acme Supplies',
        company_name: 'Acme Supplies',
        contact_person: 'John Tan',
        contact_address1: '101 Mock Tower',
        contact_address2: 'Main Street',
        contact_address3: 'Central',
        country: 'Singapore',
        postal_code: '123456',
        remarks: 'Initial remarks 9001',
        req_delivery_date: '2026-04-20',
        status: 'Open',
        currency_id: 1,
        currency_code: 'SGD',
        currency_name: 'Singapore Dollar',
        currency_rate: '1',
        sub_total: 100,
        tax_amount: 9,
        net_total: 109,
      },
    ],
    purchaseOrderLines: {
      9001: [
        {
          po_product_id: 7001,
          purchase_order_id: 9001,
          product_id: 10,
          product_code: 'PRD-0010',
          product_name: 'Mushroom',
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
        },
      ],
    },
    settings: [
      {
        setting_id: 1,
        key_text: 'company_name',
        description: 'Primary company name',
        value: 'Ampro Admin',
        published: 1,
      },
    ],
    salesOrders: [
      {
        sales_order_id: 1,
        tran_no: 'SO-1001',
        tran_date: '2026-04-15',
        company_id: 1,
        company_name: 'Acme Retail',
        status: 'Open',
        printed: 'No',
        sub_total: 100,
        tax: 9,
        net_total: 109,
        created_by: 'Client',
      },
    ],
  };

  await page.route('**/*', async (route) => {
    const request = route.request();
    const url = request.url();
    const method = request.method();
    const body = parseBody(request);

    if (!isApiRequest(url)) {
      await route.continue();
      return;
    }

    if (method === 'GET' && url.includes('/setting/getSetting')) {
      return json(route, { data: state.settings });
    }

    if (method === 'GET' && url.includes('/contact/getContactss')) {
      return json(route, { data: state.customers });
    }

    if (method === 'POST' && url.includes('/company/getCompanyById')) {
      const companyId = toNumber(body.company_id);
      const row = state.customers.find((c) => c.company_id === companyId);
      return json(route, { data: row ? [row] : [] });
    }

    if (method === 'POST' && url.includes('/contact/getContactssById')) {
      const companyId = toNumber(body.company_id);
      const row = state.customers.find((c) => c.company_id === companyId);
      return json(route, { data: row ? [row] : [] });
    }

    if (method === 'POST' && url.includes('/company/insertCompany')) {
      const nextId = ++state.ids.customer;
      const customer = {
        company_id: nextId,
        customer_code: body.customer_code || nextCode('CUST', nextId),
        company_name: body.company_name || '',
        first_name: body.first_name || body.company_name || '',
        mobile: body.mobile || '',
        phone: body.phone || '',
        email: body.email || '',
        is_active: body.is_active ?? 1,
        ...body,
      };
      state.customers.push(customer);
      return json(route, { data: { insertId: nextId } });
    }

    if (method === 'POST' && (url.includes('/company/editCompany') || url.includes('/contact/editContact'))) {
      const companyId = toNumber(body.company_id);
      const idx = state.customers.findIndex((c) => c.company_id === companyId);
      if (idx >= 0) {
        state.customers[idx] = { ...state.customers[idx], ...body };
      }
      return json(route, { data: { success: true } });
    }

    if (method === 'POST' && url.includes('/contact/deleteContact')) {
      const companyId = toNumber(body.company_id);
      state.customers = state.customers.filter((c) => c.company_id !== companyId);
      return json(route, { data: { success: true } });
    }

    if (method === 'GET' && url.includes('/supplier/getSupplierss')) {
      return json(route, { data: state.suppliers });
    }

    if (method === 'GET' && (url.includes('/supplier/getSupplier') || url.includes('/product/getSupplier'))) {
      return json(route, { data: state.suppliers });
    }

    if (method === 'GET' && url.includes('/product/getProductAdmin')) {
      return json(route, { data: state.products });
    }

    if (method === 'GET' && url.includes('/product/getProducts')) {
      return json(route, { data: state.products });
    }

    if (method === 'POST' && url.includes('/product/getProduct')) {
      const productId = toNumber(body.product_id);
      const row = state.products.find((p) => p.product_id === productId);
      return json(route, { data: row ? [row] : [] });
    }

    if (method === 'POST' && url.includes('/product/insertProduct')) {
      const nextId = ++state.ids.product;
      const product = {
        product_id: nextId,
        product_code: body.product_code || nextCode('PRD', nextId),
        product_name: body.title || body.product_name || `Product ${nextId}`,
        title: body.title || body.product_name || `Product ${nextId}`,
        unit: body.sales_uom || 'PCS',
        unit_price: toNumber(body.unit_price || body.wholesale_price || 10, 10),
        wholesale_price: toNumber(body.wholesale_price || 10, 10),
        carton_price: toNumber(body.carton_price || 100, 100),
        pcs_per_carton: toNumber(body.pcs_per_carton || 10, 10),
        pieces_per_carton: toNumber(body.pcs_per_carton || 10, 10),
        qty_in_stock: toNumber(body.qty_in_stock || 50, 50),
        ...body,
      };
      state.products.push(product);
      return json(route, { data: { insertId: nextId } });
    }

    if (method === 'POST' && url.includes('/product/edit-Product')) {
      const productId = toNumber(body.product_id);
      const idx = state.products.findIndex((p) => p.product_id === productId);
      if (idx >= 0) {
        state.products[idx] = {
          ...state.products[idx],
          ...body,
          product_name: body.title || state.products[idx].product_name,
          title: body.title || state.products[idx].title,
        };
      }
      return json(route, { data: { success: true } });
    }

    if (method === 'POST' && url.includes('/inventory/insertinventory')) {
      return json(route, { data: { insertId: 501 } });
    }

    if (method === 'GET' && url.includes('/product/getCategory')) {
      return json(route, { data: [{ category_id: 1, category_title: 'General' }] });
    }

    if (method === 'GET' && url.includes('/product/getSubCategory')) {
      return json(route, { data: [{ sub_category_id: 1, sub_category_title: 'Default' }] });
    }

    if (method === 'GET' && url.includes('/product/getBrand')) {
      return json(route, { data: [{ brand_id: 1, brand_name: 'Generic' }] });
    }

    if (method === 'GET' && url.includes('/product/getDepartment')) {
      return json(route, { data: [{ department_cli_id: 1, department_name: 'Produce' }] });
    }

    if (method === 'GET' && url.includes('/product/getDepartmentCli')) {
      return json(route, { data: [{ department_cli_id: 1, department_name: 'Produce' }] });
    }

    if (method === 'POST' && url.includes('/product/getProductSearchAdmin')) {
      return json(route, { data: state.products });
    }

    if (method === 'POST' && url.includes('/product/deleteProduct')) {
      const productId = toNumber(body.product_id);
      state.products = state.products.filter((p) => p.product_id !== productId);
      return json(route, { data: { success: true } });
    }

    if (method === 'GET' && url.includes('/purchaseorder/getFilteredPurchaseOrder')) {
      return json(route, { data: state.purchaseOrders, total: state.purchaseOrders.length });
    }

    if (method === 'GET' && url.includes('/purchaseorder/getPoProductsByPurchaseOrderId/')) {
      const orderId = toNumber(url.split('/').pop());
      const order = state.purchaseOrders.find((po) => po.purchase_order_id === orderId) || state.purchaseOrders[0];
      const lines = state.purchaseOrderLines[order?.purchase_order_id] || [];
      return json(route, {
        data: {
          tran_no: order?.tran_no,
          status: order?.status,
          company_name: order?.company_name,
          items: lines.map((line) => ({ item_title: line.product_name, quantity: line.qty })),
        },
      });
    }

    if (method === 'POST' && url.includes('/purchaseorder/getPurchaseOrderById')) {
      const orderId = toNumber(body.purchase_order_id);
      const row = state.purchaseOrders.find((po) => po.purchase_order_id === orderId);
      return json(route, { data: row ? [row] : [] });
    }

    if (method === 'POST' && url.includes('/purchaseorder/TabPurchaseOrderLineItemById')) {
      const orderId = toNumber(body.purchase_order_id);
      return json(route, { data: state.purchaseOrderLines[orderId] || [] });
    }

    if (method === 'POST' && url.includes('/purchaseorder/insertPurchaseOrder')) {
      const nextId = ++state.ids.purchaseOrder;
      const order = {
        purchase_order_id: nextId,
        tran_no: body.tran_no || nextCode('PO', nextId),
        tran_date: body.tran_date || '2026-04-15',
        status: body.status || 'Open',
        company_name: body.company_name || 'Acme Supplies',
        supplier_name: body.supplier_name || body.company_name || 'Acme Supplies',
        supplier_id: toNumber(body.supplier_id, 2),
        sub_total: toNumber(body.sub_total, 0),
        tax_amount: toNumber(body.tax_amount, 0),
        net_total: toNumber(body.net_total, 0),
        ...body,
      };
      state.purchaseOrders.push(order);
      state.purchaseOrderLines[nextId] = [];
      return json(route, { data: { insertId: nextId } });
    }

    if (method === 'POST' && url.includes('/purchaseorder/editPurchaseOrder')) {
      const orderId = toNumber(body.purchase_order_id);
      const idx = state.purchaseOrders.findIndex((po) => po.purchase_order_id === orderId);
      if (idx >= 0) {
        state.purchaseOrders[idx] = { ...state.purchaseOrders[idx], ...body };
      }
      return json(route, { data: { success: true } });
    }

    if (method === 'POST' && url.includes('/purchaseorder/deletePurchaseorder')) {
      const orderId = toNumber(body.purchase_order_id);
      state.purchaseOrders = state.purchaseOrders.filter((po) => po.purchase_order_id !== orderId);
      delete state.purchaseOrderLines[orderId];
      return json(route, { data: { success: true } });
    }

    if (method === 'POST' && url.includes('/purchaseorder/insertPoProduct')) {
      const orderId = toNumber(body.purchase_order_id);
      const line = {
        po_product_id: ++state.ids.poProduct,
        purchase_order_id: orderId,
        ...body,
      };
      if (!state.purchaseOrderLines[orderId]) {
        state.purchaseOrderLines[orderId] = [];
      }
      state.purchaseOrderLines[orderId].push(line);
      return json(route, { data: { success: true, insertId: line.po_product_id } });
    }

    if (method === 'POST' && url.includes('/purchaseorder/editPoProduct')) {
      const poProductId = toNumber(body.po_product_id);
      Object.keys(state.purchaseOrderLines).forEach((orderId) => {
        state.purchaseOrderLines[orderId] = state.purchaseOrderLines[orderId].map((line) =>
          line.po_product_id === poProductId ? { ...line, ...body } : line,
        );
      });
      return json(route, { data: { success: true } });
    }

    if (method === 'POST' && url.includes('/purchaseorder/deletePoProduct')) {
      const poProductId = toNumber(body.po_product_id);
      Object.keys(state.purchaseOrderLines).forEach((orderId) => {
        state.purchaseOrderLines[orderId] = state.purchaseOrderLines[orderId].filter(
          (line) => line.po_product_id !== poProductId,
        );
      });
      return json(route, { data: { success: true } });
    }

    if (method === 'GET' && url.includes('/currency/getCurrency')) {
      return json(route, {
        data: [{ currency_id: 1, currency_code: 'SGD', currency_name: 'Singapore Dollar', currency_rate: '1' }],
      });
    }

    if (method === 'POST' && url.includes('/currency/getCuerrencyByPurchaseOrderId')) {
      return json(route, {
        data: [{ currency_id: 1, currency_code: 'SGD', currency_name: 'Singapore Dollar', currency_rate: '1' }],
      });
    }

    if (method === 'GET' && url.includes('/api/supplier-info')) {
      return json(route, { data: {} });
    }

    if (method === 'GET' && url.includes('/api/supplier-products')) {
      return json(route, { data: [] });
    }

    if (method === 'POST' && url.includes('/purchaseorder/changeStatus')) {
      const orderId = toNumber(body.purchase_order_ids);
      const idx = state.purchaseOrders.findIndex((po) => po.purchase_order_id === orderId);
      if (idx >= 0) {
        state.purchaseOrders[idx].status = body.status || state.purchaseOrders[idx].status;
      }
      return json(route, { data: { success: true } });
    }

    if (method === 'POST' && (url.includes('/purchaseorder/repeatPurchaseOrder') || url.includes('/purchaseorder/ConvertToGra') || url.includes('/purchaseorder/convertToGRA'))) {
      return json(route, { data: { success: true } });
    }

    if (method === 'GET' && url.includes('/salesOrder/getSalesAnalysis')) {
      return json(route, { data: [{ total_sales: 1000 }] });
    }

    if (method === 'GET' && url.includes('/salesOrder/getWeeklySalesReport')) {
      return json(route, { data: [{ day: 'Mon', total: 100 }] });
    }

    if (method === 'GET' && url.includes('/salesOrder/getLast12WeeksSales')) {
      return json(route, { data: [{ week: 'Week 1', sales: 100 }] });
    }

    if (method === 'GET' && url.includes('/salesOrder/getSalesTotalOutstanding')) {
      return json(route, { data: [{ total_outstanding: 100 }] });
    }

    if (method === 'GET' && url.includes('/purchaseorder/getPurchaseTotalOutstanding')) {
      return json(route, { data: [{ total_outstanding: 50 }] });
    }

    if (method === 'POST' && url.includes('/invoice/getMainInvoice')) {
      return json(route, { data: [] });
    }

    if (method === 'POST' && url.includes('/salesOrder/getSalesOrderDashboard')) {
      return json(route, { data: state.salesOrders });
    }

    if (method === 'POST' && url.includes('/purchaseorder/getPurchaseInvoiceDashboard')) {
      return json(route, { data: [] });
    }

    if (method === 'POST' && url.includes('/salesOrder/getsalesorder')) {
      return json(route, { data: state.salesOrders });
    }

    if (method === 'POST' && url.includes('/salesorder/getSalesorderById')) {
      return json(route, { data: [state.salesOrders[0]] });
    }

    if (method === 'POST' && url.includes('/salesOrder/insertSalesOrder')) {
      return json(route, { data: { insertId: 101 } });
    }

    if (method === 'GET' && url.includes('/valuelist/')) {
      return json(route, { data: [] });
    }

    if (method === 'POST' && url.includes('/commonApi/getCodeValues')) {
      const type = String(body.type || '').toLowerCase();
      if (type === 'purchaseorder') {
        return json(route, { data: nextCode('PO', state.ids.purchaseOrder + 1) });
      }
      if (type === 'product') {
        return json(route, { data: nextCode('PRD', state.ids.product + 1) });
      }
      if (type === 'inventory') {
        return json(route, { data: nextCode('INV', 1) });
      }
      if (type === 'salesorder') {
        return json(route, { data: 'SO-2001' });
      }
      return json(route, { data: nextCode('CODE', 1) });
    }

    return json(route, { data: [], total: 0 });
  });
}