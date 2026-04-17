import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import '@testing-library/jest-dom';
import { vi } from 'vitest';

// ─── Mock api ─────────────────────────────────────────────────────────────
vi.mock('../../../constants/api', () => ({
  default: { get: vi.fn(), post: vi.fn() },
}));
import api from '../../../constants/api';
import AppContext from '../../../context/AppContext';

// ─── Mock external deps ────────────────────────────────────────────────────
const mockedMessage = vi.fn();
vi.mock('../../../components/Message', () => ({
  __esModule: true,
  default: (text, type) => mockedMessage(text, type),
}));
vi.mock('../../../layouts/breadcrumbs/BreadCrumbs', () => ({
  default: () => <div data-testid="breadcrumbs">BreadCrumbs</div>,
}));
vi.mock('react-toastify', () => ({
  ToastContainer: () => <div data-testid="toast-container" />,
  toast: { success: vi.fn(), error: vi.fn(), warning: vi.fn() },
}));
vi.mock('sweetalert2', () => ({
  default: { fire: vi.fn().mockResolvedValue({ isConfirmed: true }) },
}));
vi.mock('../../../components/ProjectTabs/Tab', () => ({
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
vi.mock('../../../components/SalesOrder/Customer', () => ({
  default: ({ settingdetails, handleInputs }) => (
    <div data-testid="customer-tab">
      <input
        data-testid="company_id"
        name="company_id"
        value={settingdetails?.company_id || ''}
        onChange={handleInputs}
        placeholder="Company Name"
      />
    </div>
  ),
}));
vi.mock('../../../components/SalesOrder/Currency', () => ({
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
vi.mock('../../../components/SalesOrder/Shipping', () => ({
  default: () => <div data-testid="shipping-tab">Shipping</div>,
}));
vi.mock('../../../components/SalesOrder/SalesMan', () => ({
  default: () => <div data-testid="salesman-tab">SalesMan</div>,
}));
vi.mock('../../../components/SalesOrder/SalesOrderProducts', () => ({
  default: ({ saveSalesOrder }) => (
    <div data-testid="products-section">
      <button
        data-testid="submit-btn"
        onClick={() => Promise.resolve(saveSalesOrder()).catch(() => {})}
      >
        Submit
      </button>
    </div>
  ),
}));
vi.mock('../../../constants/creationdatetime', () => ({ default: '2023-01-01T00:00:00' }));

const mockNavigate = vi.fn();
vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual('react-router-dom');
  return {
    ...actual,
    useNavigate: () => mockNavigate,
    useParams: () => ({ id: undefined }),
  };
});

// ─── Test data ────────────────────────────────────────────────────────────
const mockSalesOrderData = {
  sales_order_id: 1,
  company_id: 1,
  currency_id: 1,
  company_name: 'Test Company 1',
  tran_no: 'SO001',
  tran_date: '2024-01-15',
  status: 'Open',
};
const mockLoggedInUser = { user_id: 1, first_name: 'John', last_name: 'Doe' };

const renderComponent = () =>
  render(
    <MemoryRouter initialEntries={['/SalesOrderDetails']}>
      <AppContext.Provider value={{ loggedInuser: mockLoggedInUser }}>
        <SalesOrderDetails />
      </AppContext.Provider>
    </MemoryRouter>,
  );

import SalesOrderDetails from '../SalesOrderDetails';

// ══════════════════════════════════════════════════════════════════════════
// DETAIL / CREATE PAGE TESTS
// ══════════════════════════════════════════════════════════════════════════
describe('SalesOrderDetails Component', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    api.get.mockResolvedValue({ data: { data: [] } });
    api.post.mockImplementation((url) => {
      if (url === '/salesorder/getSalesorderById')
        return Promise.resolve({ data: { data: [mockSalesOrderData] } });
      if (url === '/commonApi/getCodeValues')
        return Promise.resolve({ data: { data: 'SO002' } });
      if (url === '/salesOrder/insertSalesOrder')
        return Promise.resolve({ data: { data: { insertId: 123 } } });
      return Promise.resolve({ data: { data: [] } });
    });
  });

  test('renders Add/Edit Sales Order header', () => {
    renderComponent();
    expect(screen.getByText('Add/Edit Sales Order')).toBeInTheDocument();
  });

  test('renders Tran No and Tran Date labels', () => {
    renderComponent();
    expect(screen.getByText('Tran No')).toBeInTheDocument();
    expect(screen.getByText('Tran Date')).toBeInTheDocument();
  });

  test('renders Customer tab by default', () => {
    renderComponent();
    expect(screen.getByTestId('customer-tab')).toBeInTheDocument();
  });

  test('renders four navigation tabs (Customer/Currency/Shipping/SalesMan)', () => {
    renderComponent();
    expect(screen.getByTestId('tab-btn-1')).toBeInTheDocument();
    expect(screen.getByTestId('tab-btn-2')).toBeInTheDocument();
    expect(screen.getByTestId('tab-btn-3')).toBeInTheDocument();
    expect(screen.getByTestId('tab-btn-4')).toBeInTheDocument();
  });

  test('can switch to Currency tab', () => {
    renderComponent();
    fireEvent.click(screen.getByTestId('tab-btn-2'));
    expect(screen.getByTestId('currency-tab')).toBeInTheDocument();
  });

  test('can switch to Shipping tab', () => {
    renderComponent();
    fireEvent.click(screen.getByTestId('tab-btn-3'));
    expect(screen.getByTestId('shipping-tab')).toBeInTheDocument();
  });

  test('can switch to Sales Man tab', () => {
    renderComponent();
    fireEvent.click(screen.getByTestId('tab-btn-4'));
    expect(screen.getByTestId('salesman-tab')).toBeInTheDocument();
  });

  test('renders products/line items section', () => {
    renderComponent();
    expect(screen.getByTestId('products-section')).toBeInTheDocument();
  });

  test('handleInputs updates company_id field', () => {
    renderComponent();
    const companyInput = screen.getByTestId('company_id');
    fireEvent.change(companyInput, { target: { name: 'company_id', value: '5' } });
    expect(companyInput.value).toBe('5');
  });

  test('shows warning when company_id is empty on insert', async () => {
    renderComponent();
    // company_id is empty by default (new order)
    fireEvent.click(screen.getByTestId('submit-btn'));
    await waitFor(() => {
      expect(mockedMessage).toHaveBeenCalledWith('Please fill all required fields', 'warning');
    });
  });

  test('calls generateCode then insertSalesOrder when company_id is set', async () => {
    renderComponent();
    const companyInput = screen.getByTestId('company_id');
    fireEvent.change(companyInput, { target: { name: 'company_id', value: '1' } });
    fireEvent.click(screen.getByTestId('submit-btn'));
    await waitFor(() => {
      expect(api.post).toHaveBeenCalledWith('/commonApi/getCodeValues', { type: 'salesorder' });
    });
  });
});
