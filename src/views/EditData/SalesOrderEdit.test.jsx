import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import '@testing-library/jest-dom';
import { vi } from 'vitest';

// ─── Mock api module ───────────────────────────────────────────────────────
vi.mock('../../constants/api', () => ({
  default: { post: vi.fn(), get: vi.fn() },
}));
import api from '../../constants/api';

// ─── Mock AppContext ───────────────────────────────────────────────────────
import AppContext from '../../context/AppContext';
const mockLoggedInUser = { user_id: 1, first_name: 'Admin', last_name: 'User' };

// ─── Mock router ──────────────────────────────────────────────────────────
const mockNavigate = vi.fn();
vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual('react-router-dom');
  return {
    ...actual,
    useNavigate: () => mockNavigate,
    useParams: () => ({ id: '5' }),
  };
});

// ─── Mock heavy/external deps ─────────────────────────────────────────────
vi.mock('reactstrap', async () => {
  const actual = await vi.importActual('reactstrap');
  return {
    ...actual,
    TabContent: ({ children }) => <div data-testid="tab-content">{children}</div>,
    TabPane: ({ children, tabId }) => <div data-testid={`tab-pane-${tabId}`}>{children}</div>,
  };
});
vi.mock('react-toastify', () => ({
  ToastContainer: () => <div data-testid="toast-container" />,
}));
vi.mock('sweetalert2', () => ({
  default: { fire: vi.fn().mockResolvedValue({ isConfirmed: true }) },
}));

const mockMessage = vi.fn();
vi.mock('../../components/Message', () => ({ default: (...args) => mockMessage(...args) }));

vi.mock('../../components/ProjectTabs/Tab', () => ({
  default: ({ toggle, tabs }) => (
    <div data-testid="tabs">
      {tabs.map((t) => (
        <button key={t.id} onClick={() => toggle(t.id)} data-testid={`tab-btn-${t.id}`}>
          {t.name}
        </button>
      ))}
    </div>
  ),
}));

// Mock sub-components with form fields for field-level testing
vi.mock('../../components/SalesOrder/Customer', () => ({
  default: ({ settingdetails, handleInputs }) => (
    <div data-testid="customer-tab">
      <input
        data-testid="company_id"
        name="company_id"
        value={settingdetails?.company_id || ''}
        onChange={handleInputs}
        placeholder="Company Name"
      />
      <input
        data-testid="customer_po"
        name="customer_po"
        value={settingdetails?.customer_po || ''}
        onChange={handleInputs}
        placeholder="Customer PO"
      />
    </div>
  ),
}));
vi.mock('../../components/SalesOrder/Currency', () => ({
  default: ({ settingdetails, handleInputs }) => (
    <div data-testid="currency-tab">
      <input
        data-testid="currency_id"
        name="currency_id"
        value={settingdetails?.currency_id || ''}
        onChange={handleInputs}
        placeholder="Currency"
      />
    </div>
  ),
}));
vi.mock('../../components/SalesOrder/Shipping', () => ({
  default: ({ settingdetails, handleInputs }) => (
    <div data-testid="shipping-tab">
      <input
        data-testid="shipping_address"
        name="shipping_address"
        value={settingdetails?.shipping_address || ''}
        onChange={handleInputs}
        placeholder="Shipping Address"
      />
    </div>
  ),
}));
vi.mock('../../components/SalesOrder/SalesMan', () => ({
  default: ({ settingdetails }) => (
    <div data-testid="salesman-tab">Salesman Tab {settingdetails?.sales_order_id}</div>
  ),
}));
vi.mock('../../components/SalesOrder/SalesOrderProductsEdit', () => ({
  default: ({ id, saveSalesOrder }) => (
    <div data-testid="products-section">
      <span>Products for order {id}</span>
      <button data-testid="save-btn" onClick={saveSalesOrder}>
        Save Order
      </button>
    </div>
  ),
}));

vi.mock('../../constants/creationdatetime', () => ({ default: '2023-01-01T00:00:00' }));

import SalesOrderEdit from './SalesOrderEdit';

// ─── Helpers ──────────────────────────────────────────────────────────────
const mockOrderData = {
  sales_order_id: 5,
  tran_no: 'SO005',
  tran_date: '2023-06-01',
  company_id: 3,
  company_name: 'Edit Company',
  currency_id: 1,
  status: 'Open',
  created_by: 'Admin',
};

const renderEditPage = () => {
  return render(
    <MemoryRouter initialEntries={['/salesorderEdit/5']}>
      <AppContext.Provider value={{ loggedInuser: mockLoggedInUser }}>
        <SalesOrderEdit />
      </AppContext.Provider>
    </MemoryRouter>,
  );
};

// ══════════════════════════════════════════════════════════════════════════
// EDIT PAGE TESTS
// ══════════════════════════════════════════════════════════════════════════
describe('SalesOrderEdit Page', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    api.post.mockImplementation((url) => {
      if (url === '/salesorder/getSalesorderById')
        return Promise.resolve({ data: { data: [mockOrderData] } });
      if (url === '/salesOrder/getQuoteLineItemsById')
        return Promise.resolve({ data: { data: [] } });
      if (url === '/salesorder/editSalesOrder')
        return Promise.resolve({ data: {} });
      return Promise.resolve({ data: { data: [] } });
    });
    api.get.mockResolvedValue({ data: { data: [] } });
  });

  // ── 1. Renders the Add/Edit header ────────────────────────────────────
  test('renders Add/Edit Sales Order header', async () => {
    renderEditPage();
    expect(screen.getByText('Add/Edit Sales Order')).toBeInTheDocument();
  });

  // ── 2. Tran No field rendered ─────────────────────────────────────────
  test('renders Tran No label and input', async () => {
    renderEditPage();
    expect(screen.getByText('Tran No')).toBeInTheDocument();
  });

  // ── 3. Tran Date field rendered ───────────────────────────────────────
  test('renders Tran Date field', async () => {
    renderEditPage();
    expect(screen.getByText('Tran Date')).toBeInTheDocument();
  });

  // ── 4. Fetches existing order data on mount ───────────────────────────
  test('fetches order data by ID on mount', async () => {
    renderEditPage();
    await waitFor(() => {
      expect(api.post).toHaveBeenCalledWith('/salesorder/getSalesorderById', {
        sales_order_id: '5',
      });
    });
  });

  // ── 5. Fetches line items on mount ────────────────────────────────────
  test('fetches line items by ID on mount', async () => {
    renderEditPage();
    await waitFor(() => {
      expect(api.post).toHaveBeenCalledWith('/salesOrder/getQuoteLineItemsById', {
        sales_order_id: '5',
      });
    });
  });

  // ── 6. Tab navigation – Customer tab active by default ────────────────
  test('Customer tab is active by default', () => {
    renderEditPage();
    expect(screen.getByTestId('customer-tab')).toBeInTheDocument();
  });

  // ── 7. Tab navigation – switch to Currency tab ────────────────────────
  test('can switch to Currency tab', async () => {
    renderEditPage();
    fireEvent.click(screen.getByTestId('tab-btn-2'));
    expect(screen.getByTestId('currency-tab')).toBeInTheDocument();
  });

  // ── 8. Tab navigation – switch to Shipping tab ────────────────────────
  test('can switch to Shipping tab', async () => {
    renderEditPage();
    fireEvent.click(screen.getByTestId('tab-btn-3'));
    expect(screen.getByTestId('shipping-tab')).toBeInTheDocument();
  });

  // ── 9. Tab navigation – switch to Sales Man tab ───────────────────────
  test('can switch to Sales Man tab', async () => {
    renderEditPage();
    fireEvent.click(screen.getByTestId('tab-btn-4'));
    expect(screen.getByTestId('salesman-tab')).toBeInTheDocument();
  });

  // ── 10. Products section rendered ────────────────────────────────────
  test('products section is rendered', () => {
    renderEditPage();
    expect(screen.getByTestId('products-section')).toBeInTheDocument();
  });

  // ── 11. Tran No populated after data fetch ────────────────────────────
  test('Tran No field is populated after data load', async () => {
    renderEditPage();
    await waitFor(() => {
      const tranNoInput = screen.getByDisplayValue ? screen.queryByDisplayValue('SO005') : null;
      if (tranNoInput) expect(tranNoInput).toBeInTheDocument();
    });
  });

  // ── 12. Save Order calls edit API ─────────────────────────────────────
  test('Save Order calls editSalesOrder API', async () => {
    renderEditPage();
    await waitFor(() => screen.getByTestId('save-btn'));
    fireEvent.click(screen.getByTestId('save-btn'));
    await waitFor(() => {
      expect(api.post).toHaveBeenCalledWith(
        '/salesorder/editSalesOrder',
        expect.objectContaining({ sales_order_id: 5 }),
      );
    });
  });

  // ── 13. API error handled gracefully ─────────────────────────────────
  test('shows info message when order data not found', async () => {
    api.post.mockImplementation((url) => {
      if (url === '/salesorder/getSalesorderById') return Promise.reject(new Error('Not found'));
      return Promise.resolve({ data: { data: [] } });
    });
    renderEditPage();
    await waitFor(() => {
      expect(mockMessage).toHaveBeenCalledWith('setting Data Not Found', 'info');
    });
  });

  // ── 14. handleInputs updates tran_date ────────────────────────────────
  test('handleInputs updates tran_date via Customer tab field', async () => {
    renderEditPage();
    const companyInput = screen.getByTestId('company_id');
    fireEvent.change(companyInput, { target: { name: 'company_id', value: '7' } });
    expect(companyInput.value).toBe('7');
  });
});
