export const ADMIN_ROUTES = {
  dashboard: {
    name: 'Dashboard',
    path: '/#/Dashboard',
    readyText: 'Dashboard',
  },
  customer: {
    name: 'Customer',
    path: '/#/Customer',
    readyText: 'Customer List',
  },
  customerDetails: {
    name: 'Customer Details',
    path: '/#/CustomerDetails',
    readyText: 'New Customer',
  },
  product: {
    name: 'Product',
    path: '/#/Product',
    readyText: 'Product List',
  },
  productCatalog: {
    name: 'Product Catalog',
    path: '/#/ProductCL',
    readyText: 'Product List',
  },
  productDetails: {
    name: 'Product Details',
    path: '/#/ProductDetails',
    readyText: 'Key Details',
  },
  purchaseOrder: {
    name: 'Purchase Order',
    path: '/#/PurchaseOrder',
    readyText: 'Purchase Order Management',
  },
  purchaseOrderDetails: {
    name: 'Purchase Order Details',
    path: '/#/PurchaseOrderDetails',
    readyText: 'Add/Edit Purchase Order',
  },
  supplier: {
    name: 'Supplier',
    path: '/#/Supplier',
    readyText: 'Supplier List',
  },
  salesOrder: {
    name: 'Sales Order',
    path: '/#/salesOrder',
    readyText: 'Sales Order List',
  },
  setting: {
    name: 'Setting',
    path: '/#/Setting',
    readyText: 'Setting List',
  },
  salesOrderDetails: {
    name: 'Sales Order Details',
    path: '/#/SalesOrderDetails',
    readyText: 'Add/Edit Sales Order',
  },
};

export const ADMIN_ROUTE_LIST = Object.values(ADMIN_ROUTES);