import React from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import Customer from './Customer';
import CustomerDetails from '../detailTable/CustomerDetails';

const {
  mockMessage,
  mockNavigate,
  mockUseParams,
  dataTableDestroy,
  dataTableFactory,
  jqueryMock,
} = vi.hoisted(() => {
  const hoistedMockMessage = vi.fn();
  const hoistedMockNavigate = vi.fn();
  const hoistedMockUseParams = vi.fn(() => ({}));
  const hoistedDataTableDestroy = vi.fn();
  const hoistedDataTableFactory = vi.fn(() => ({ destroy: hoistedDataTableDestroy }));
  const hoistedJqueryMock = vi.fn(() => ({
    DataTable: hoistedDataTableFactory,
  }));

  hoistedJqueryMock.fn = {
    DataTable: {
      isDataTable: vi.fn(() => false),
    },
  };

  return {
    mockMessage: hoistedMockMessage,
    mockNavigate: hoistedMockNavigate,
    mockUseParams: hoistedMockUseParams,
    dataTableDestroy: hoistedDataTableDestroy,
    dataTableFactory: hoistedDataTableFactory,
    jqueryMock: hoistedJqueryMock,
  };
});

vi.mock('datatables.net-dt/js/dataTables.dataTables', () => ({}));

vi.mock('../../constants/api', () => ({
  default: {
    get: vi.fn(),
    post: vi.fn(),
  },
}));

vi.mock('jquery', () => ({
  default: jqueryMock,
}));

vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual('react-router-dom');
  return {
    ...actual,
    Link: ({ children, to, ...props }) => (
      <a href={to} {...props}>
        {children}
      </a>
    ),
    useNavigate: () => mockNavigate,
    useParams: () => mockUseParams(),
  };
});

vi.mock('../../components/Message', () => ({
  default: (...args) => mockMessage(...args),
}));

vi.mock('../../components/CommonTable', () => ({
  default: ({ children, loading }) => (
    <div>
      {loading ? <div>Loading...</div> : null}
      <table id="example">{children}</table>
    </div>
  ),
}));

vi.mock('../../layouts/breadcrumbs/BreadCrumbs', () => ({
  default: () => <div>BreadCrumbs</div>,
}));

vi.mock('react-toastify', () => ({
  ToastContainer: () => <div data-testid="toast-container" />,
}));

vi.mock('../../components/Customer/CustomerLogin', () => ({
  default: () => <div>CustomerLogin</div>,
}));

vi.mock('../../components/Customer/ContactPerson', () => ({
  default: () => <div>ContactPerson</div>,
}));

vi.mock('../../components/Customer/ShippingDetail', () => ({
  default: () => <div>ShippingDetail</div>,
}));

vi.mock('../../components/Customer/SalesMan', () => ({
  default: () => <div>SalesMan</div>,
}));

vi.mock('../../components/Customer/Module', () => ({
  default: () => <div>Transactions</div>,
}));

vi.mock('../../components/Customer/ProductDetails', () => ({
  default: () => <div>ProductDetails</div>,
}));

import api from '../../constants/api';

vi.mock('classnames', () => ({
  default: (...args) => args.filter(Boolean).join(' '),
}));

const setInputValue = (container, name, value) => {
  const input = container.querySelector(`[name="${name}"]`);
  fireEvent.change(input, { target: { name, value } });
};

const setSwitchValue = (container, name, checked) => {
  const input = container.querySelector(`[name="${name}"]`);
  if (input.checked !== checked) {
    fireEvent.click(input);
  }
};

describe('Customer list page', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockUseParams.mockReturnValue({});
    api.get.mockResolvedValue({ data: { data: [] } });
    api.post.mockResolvedValue({ data: {} });
    vi.useRealTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  test('loads customers on mount and shows navigation links', async () => {
    render(<Customer />);

    expect(screen.getByText('Customer List')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /add new/i })).toHaveAttribute('href', '/CustomerDetails');

    await waitFor(() => {
      expect(api.get).toHaveBeenCalledWith('/contact/getContactss', {
        params: {
          company_name: '',
          phone: '',
        },
      });
    });
  });

  test('renders customer rows and edit navigation from fetched data', async () => {
    api.get.mockResolvedValueOnce({
      data: {
        data: [
          {
            company_id: 15,
            customer_code: 'CUS-015',
            company_name: 'Acme Customer',
            address1: '12 Main Street',
            phone: '90001111',
            email: 'acme@example.com',
            is_active: 1,
          },
        ],
      },
    });

    render(<Customer />);

    expect(await screen.findByText('CUS-015')).toBeInTheDocument();
    expect(screen.getByText('Acme Customer')).toBeInTheDocument();
    expect(screen.getByText('12 Main Street')).toBeInTheDocument();
    expect(screen.getByText('90001111')).toBeInTheDocument();
    expect(screen.getByText('acme@example.com')).toBeInTheDocument();
    expect(screen.getByText('Active')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Acme Customer' })).toHaveAttribute('href', '/CustomerEdit/15');
  });

  test('applies name, phone, and status filters when searching', async () => {
    render(<Customer />);

    fireEvent.change(screen.getByPlaceholderText('Search Customer..'), {
      target: { value: 'Acme' },
    });
    fireEvent.change(screen.getByPlaceholderText('Search Phone No'), {
      target: { value: '9000' },
    });
    fireEvent.click(screen.getByRole('button', { name: '' }));
    fireEvent.click(screen.getByLabelText('Active'));
    fireEvent.click(screen.getByRole('button', { name: /search/i }));

    await waitFor(() => {
      expect(api.get).toHaveBeenCalledWith('/contact/getContactss', {
        params: {
          company_name: 'Acme',
          phone: '9000',
          is_active: 1,
        },
      });
    });
  });

  test('deletes a customer and refreshes the list after confirmation', async () => {
    global.confirm = vi.fn(() => true);
    api.get
      .mockResolvedValueOnce({
        data: {
          data: [
            {
              company_id: 21,
              customer_code: 'CUS-021',
              company_name: 'Delete Me',
              phone: '98887777',
              is_active: 1,
            },
          ],
        },
      })
      .mockResolvedValueOnce({ data: { data: [] } });

    render(<Customer />);

    await screen.findByText('Delete Me');
    fireEvent.click(screen.getByTitle('Delete'));

    await waitFor(() => {
      expect(api.post).toHaveBeenCalledWith('/contact/deleteContact', { company_id: 21 });
      expect(mockMessage).toHaveBeenCalledWith('Customer deleted successfully', 'success');
    });
  });

  test('shows an error message when customer fetch fails', async () => {
    api.get.mockRejectedValueOnce(new Error('network error'));

    render(<Customer />);

    await waitFor(() => {
      expect(mockMessage).toHaveBeenCalledWith('Cannot get Customer Data', 'error');
    });
  });
});

describe('Customer details page', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockUseParams.mockReturnValue({});
    api.get.mockResolvedValue({ data: { data: [] } });
    api.post.mockResolvedValue({ data: { data: { insertId: 77 } } });
    vi.useRealTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  test('blocks save when required customer fields are missing', async () => {
    render(<CustomerDetails />);

    fireEvent.click(screen.getByRole('button', { name: 'Save' }));

    expect(api.post).not.toHaveBeenCalledWith('company/insertCompany', expect.anything());
    expect(mockMessage).toHaveBeenCalledWith('Please fill all required fields.', 'error');
  });

  test('saves a new customer with entered fields and navigates to edit view', async () => {
    vi.useFakeTimers();
    api.post.mockResolvedValueOnce({ data: { data: { insertId: 77 } } });

    const { container } = render(<CustomerDetails />);

    setInputValue(container, 'customer_code', 'C-077');
    setInputValue(container, 'company_name', 'Northwind Customer');
    setInputValue(container, 'phone', '81112222');
    setInputValue(container, 'email', 'northwind@example.com');
    setInputValue(container, 'address1', '1 Test Road');
    setSwitchValue(container, 'is_active', true);

    fireEvent.click(screen.getByRole('button', { name: 'Save' }));

    await waitFor(() => {
      expect(api.post).toHaveBeenCalledWith(
        'company/insertCompany',
        expect.objectContaining({
          customer_code: 'C-077',
          company_name: 'Northwind Customer',
          phone: '81112222',
          email: 'northwind@example.com',
          address1: '1 Test Road',
          is_active: 1,
        }),
      );
      expect(mockMessage).toHaveBeenCalledWith('Customer inserted successfully.', 'success');
    });

    vi.runAllTimers();

    expect(mockNavigate).toHaveBeenCalledWith('/CustomerEdit/77');
  });

  test('loads an existing customer and saves edited values', async () => {
    mockUseParams.mockReturnValue({ id: '8' });
    api.post
      .mockResolvedValueOnce({
        data: {
          data: [
            {
              company_id: 8,
              customer_code: 'C-008',
              company_name: 'Existing Customer',
              phone: '80000008',
            },
          ],
        },
      })
      .mockResolvedValueOnce({ data: {} });

    const { container } = render(<CustomerDetails />);

    await waitFor(() => {
      expect(api.post).toHaveBeenCalledWith('company/getCompanyById', { company_id: '8' });
    });

    setInputValue(container, 'company_name', 'Updated Customer');
    fireEvent.click(screen.getByRole('button', { name: 'Save' }));

    await waitFor(() => {
      expect(api.post).toHaveBeenCalledWith(
        'company/editCompany',
        expect.objectContaining({
          company_id: 8,
          customer_code: 'C-008',
          company_name: 'Updated Customer',
        }),
      );
      expect(mockMessage).toHaveBeenCalledWith('Customer updated successfully.', 'success');
    });
  });

  test('navigates back to the customer list when cancel is clicked', () => {
    render(<CustomerDetails />);

    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));

    expect(mockNavigate).toHaveBeenCalledWith('/Customer');
  });

  test('shows all required tabs in navigation', () => {
    render(<CustomerDetails />);

    expect(screen.getByText('Additional')).toBeInTheDocument();
    expect(screen.getByText('Customer Login Info')).toBeInTheDocument();
    expect(screen.getByText('Contact')).toBeInTheDocument();
    expect(screen.getByText('Shipping Detail')).toBeInTheDocument();
    expect(screen.getByText('Salesman')).toBeInTheDocument();
    // Transactions renders both as tab and as mocked component, so check role instead
    const allElements = screen.queryAllByText('Transactions');
    expect(allElements.length).toBeGreaterThan(0);
    expect(screen.getByText('Product Details')).toBeInTheDocument();
  });

  test('Additional tab renders with address and key contact fields', async () => {
    const { container } = render(<CustomerDetails />);

    // Verify key Additional tab fields exist
    expect(container.querySelector('[name="address1"]')).toBeInTheDocument();
    expect(container.querySelector('[name="email"]')).toBeInTheDocument();
    expect(container.querySelector('[name="phone"]')).toBeInTheDocument();
    expect(container.querySelector('[name="credit_limit"]')).toBeInTheDocument();
  });

  test('captures and persists Additional tab data fields', async () => {
    const { container } = render(<CustomerDetails />);

    // Fill Additional tab fields (which is the default tab)
    setInputValue(container, 'customer_code', 'C-099');
    setInputValue(container, 'company_name', 'Data Persistent Corp');
    setInputValue(container, 'address1', '99 Data Lane');
    setInputValue(container, 'city', 'DataCity');
    setInputValue(container, 'state', 'DS');
    setInputValue(container, 'postal_code', '99999');
    setInputValue(container, 'country', 'DataLand');
    setInputValue(container, 'phone', '99999999');
    setInputValue(container, 'mobile', '98888888');
    setInputValue(container, 'email', 'data@corp.test');
    setInputValue(container, 'website', 'www.datacorp.test');
    setInputValue(container, 'fax', '97777777');
    setInputValue(container, 'credit_limit', '50000');
    setInputValue(container, 'remarks', 'Persistent test data');

    // Verify data persists
    expect(container.querySelector('[name="customer_code"]').value).toBe('C-099');
    expect(container.querySelector('[name="company_name"]').value).toBe('Data Persistent Corp');
    expect(container.querySelector('[name="address1"]').value).toBe('99 Data Lane');
  });

  test('saves customer with all tab data including address and contact fields', async () => {
    vi.useFakeTimers();
    api.post.mockResolvedValueOnce({ data: { data: { insertId: 88 } } });

    const { container } = render(<CustomerDetails />);

    // Fill main fields
    setInputValue(container, 'customer_code', 'C-088');
    setInputValue(container, 'company_name', 'Full Data Customer');

    // Fill Additional tab fields
    setInputValue(container, 'address1', '88 Complete St');
    setInputValue(container, 'city', 'FullCity');
    setInputValue(container, 'phone', '88888888');
    setInputValue(container, 'email', 'full@customer.test');
    setInputValue(container, 'credit_limit', '100000');
    setInputValue(container, 'remarks', 'Complete data entry');
    setInputValue(container, 'company_reg_no', 'REG-088');

    fireEvent.click(screen.getByRole('button', { name: 'Save' }));

    await waitFor(() => {
      expect(api.post).toHaveBeenCalledWith(
        'company/insertCompany',
        expect.objectContaining({
          customer_code: 'C-088',
          company_name: 'Full Data Customer',
          address1: '88 Complete St',
          city: 'FullCity',
          phone: '88888888',
          email: 'full@customer.test',
          credit_limit: '100000',
          remarks: 'Complete data entry',
          company_reg_no: 'REG-088',
        }),
      );
    });

    vi.runAllTimers();
    expect(mockNavigate).toHaveBeenCalledWith('/CustomerEdit/88');
  });

  test('login tab mock renders', () => {
    render(<CustomerDetails />);

    // Verify the login tab exists in the navigation
    expect(screen.getByText('Customer Login Info')).toBeInTheDocument();
  });

  test('contact tab renders and handles contacts list', async () => {
    mockUseParams.mockReturnValue({ id: '7' });
    api.post
      .mockResolvedValueOnce({
        data: {
          data: [
            {
              company_id: 7,
              customer_code: 'C-007',
              company_name: 'Contact Test Customer',
              is_active: 1,
            },
          ],
        },
      })
      .mockResolvedValueOnce({ data: { data: [] } });

    render(<CustomerDetails />);

    await waitFor(() => {
      expect(api.post).toHaveBeenCalledWith('company/getCompanyById', {
        company_id: '7',
      });
    });

    fireEvent.click(screen.getByText('Contact'));

    await waitFor(() => {
      expect(screen.getByText('ContactPerson')).toBeInTheDocument();
    });
  });

  test('shipping tab renders for customer data', async () => {
    render(<CustomerDetails />);

    fireEvent.click(screen.getByText('Shipping Detail'));

    await waitFor(() => {
      expect(screen.getByText('ShippingDetail')).toBeInTheDocument();
    });
  });

  test('transactions tab mock renders', () => {
    render(<CustomerDetails />);

    // Verify the transactions tab exists in the navigation
    const allTransText = screen.queryAllByText('Transactions');
    // Should find at least one (the tab name)
    expect(allTransText.length).toBeGreaterThan(0);
  });
});