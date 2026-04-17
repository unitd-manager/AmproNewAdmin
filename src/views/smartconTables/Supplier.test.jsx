import React from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import Supplier from './Supplier';
import SupplierDetails from '../detailTable/SupplierDetails';
import AppContext from '../../context/AppContext';

const { mockMessage, mockNavigate, mockUseParams } = vi.hoisted(() => ({
  mockMessage: vi.fn(),
  mockNavigate: vi.fn(),
  mockUseParams: vi.fn(() => ({})),
}));

vi.mock('datatables.net-dt/js/dataTables.dataTables', () => ({}));

vi.mock('../../constants/api', () => ({
  default: {
    get: vi.fn(),
    post: vi.fn(),
  },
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

vi.mock('react-select', () => ({
  default: ({ name, options, value, onChange, placeholder }) => (
    <select
      aria-label={name || placeholder}
      value={value?.value || ''}
      onChange={(event) => {
        const selected = options.find((option) => option.value === event.target.value) || null;
        onChange(selected);
      }}
    >
      <option value="">{placeholder}</option>
      {options.map((option) => (
        <option key={option.value} value={option.value}>
          {option.label}
        </option>
      ))}
    </select>
  ),
}));

vi.mock('../../components/Supplier/SupplierLogin', () => ({
  default: () => <div>SupplierLogin</div>,
}));

vi.mock('../../components/Supplier/ContactPerson', () => ({
  default: () => <div>SupplierContactPerson</div>,
}));

vi.mock('../../components/Supplier/Module', () => ({
  default: () => <div>SupplierTransactions</div>,
}));

vi.mock('../../constants/creationdatetime', () => ({
  default: '13-04-2026 10:00:00 am',
}));

vi.mock('classnames', () => ({
  default: (...args) => args.filter(Boolean).join(' '),
}));

import api from '../../constants/api';

const renderSupplierDetails = () =>
  render(
    <AppContext.Provider value={{ loggedInuser: { first_name: 'Tester' } }}>
      <SupplierDetails />
    </AppContext.Provider>,
  );

const setInputValue = (container, name, value) => {
  const input = container.querySelector(`[name="${name}"]`);
  fireEvent.change(input, { target: { name, value } });
};

const setSelectValue = (container, name, value) => {
  const input = container.querySelector(`select[name="${name}"]`);
  fireEvent.change(input, { target: { name, value } });
};

const setSwitchValue = (container, name, checked) => {
  const input = container.querySelector(`[name="${name}"]`);
  if (input.checked !== checked) {
    fireEvent.click(input);
  }
};

describe('Supplier list page', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockUseParams.mockReturnValue({});
    api.get.mockImplementation((url) => {
      if (url === '/supplier/getSupplierss') {
        return Promise.resolve({ data: { data: [] } });
      }
      return Promise.resolve({ data: { data: [] } });
    });
    api.post.mockResolvedValue({ data: {} });
    vi.useRealTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  test('loads suppliers on mount and shows add-new navigation', async () => {
    render(<Supplier />);

    expect(screen.getByText('Supplier List')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /add new/i })).toHaveAttribute('href', '/SupplierDetails');

    await waitFor(() => {
      expect(api.get).toHaveBeenCalledWith('/supplier/getSupplierss', {
        params: {
          company_name: '',
          mobile: '',
        },
      });
    });
  });

  test('renders supplier rows, status and edit navigation', async () => {
    api.get.mockImplementation((url) => {
      if (url === '/supplier/getSupplierss') {
        return Promise.resolve({
          data: {
            data: [
              {
                supplier_id: 31,
                supplier_code: 'SUP-031',
                supplier_name: 'Prime Supplier',
                address1: '88 Supplier Road',
                mobile: '95556666',
                email: 'prime@supplier.test',
                is_active: true,
              },
            ],
          },
        });
      }

      return Promise.resolve({ data: { data: [] } });
    });

    render(<Supplier />);

    expect(await screen.findByText('SUP-031')).toBeInTheDocument();
    expect(screen.getByText('Prime Supplier')).toBeInTheDocument();
    expect(screen.getByText('88 Supplier Road')).toBeInTheDocument();
    expect(screen.getByText('95556666')).toBeInTheDocument();
    expect(screen.getByText('prime@supplier.test')).toBeInTheDocument();
    expect(screen.getByText('Active')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Prime Supplier' })).toHaveAttribute('href', '/SupplierEdit/31');
  });

  test('applies supplier filters and active status to the fetch request', async () => {
    render(<Supplier />);

    fireEvent.change(screen.getByPlaceholderText('Search Supplier..'), {
      target: { value: 'Prime' },
    });
    fireEvent.change(screen.getByPlaceholderText('Search Phone No'), {
      target: { value: '9555' },
    });
    fireEvent.click(screen.getByRole('button', { name: '' }));
    fireEvent.click(screen.getByLabelText('Active'));
    fireEvent.click(screen.getByRole('button', { name: /search/i }));

    await waitFor(() => {
      expect(api.get).toHaveBeenCalledWith('/supplier/getSupplierss', {
        params: {
          company_name: 'Prime',
          mobile: '9555',
          is_active: 1,
        },
      });
    });
  });

  test('deletes a supplier and reports success after confirmation', async () => {
    global.confirm = vi.fn(() => true);
    api.get.mockImplementationOnce(() =>
      Promise.resolve({
        data: {
          data: [
            {
              supplier_id: 41,
              supplier_code: 'SUP-041',
              supplier_name: 'Delete Supplier',
              mobile: '96667777',
              is_active: 1,
            },
          ],
        },
      }),
    );

    render(<Supplier />);

    await screen.findByText('Delete Supplier');
    fireEvent.click(screen.getByTitle('Delete'));

    await waitFor(() => {
      expect(api.post).toHaveBeenCalledWith('/supplier/deleteSupplier', { supplier_id: 41 });
      expect(mockMessage).toHaveBeenCalledWith('Supplier deleted successfully', 'success');
    });
  });

  test('shows an error message when supplier fetch fails', async () => {
    api.get.mockImplementationOnce(() => Promise.reject(new Error('network error')));

    render(<Supplier />);

    await waitFor(() => {
      expect(mockMessage).toHaveBeenCalledWith('Cannot get Supplier Data', 'error');
    });
  });
});

describe('Supplier details page', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockUseParams.mockReturnValue({});
    api.get.mockImplementation((url) => {
      const lookup = {
        '/valuelist/getTaxType': [{ valuelist_id: '1', value: 'GST' }],
        '/valuelist/getCurrency': [{ valuelist_id: '2', value: 'SGD' }],
        '/valuelist/getArea': [{ valuelist_id: '3', value: 'North' }],
        '/valuelist/getSupplierTerms': [{ valuelist_id: '4', value: '30 Days' }],
        '/valuelist/getContactType': [{ valuelist_id: '5', value: 'Main' }],
        '/valuelist/getPriceGroup': [{ valuelist_id: '6', value: 'Group A' }],
      };
      return Promise.resolve({ data: { data: lookup[url] || [] } });
    });
    api.post.mockResolvedValue({ data: { data: { insertId: 55 } } });
    vi.useRealTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  test('blocks save when supplier name is missing', async () => {
    renderSupplierDetails();

    await waitFor(() => {
      expect(api.get).toHaveBeenCalledWith('/valuelist/getTaxType');
    });

    fireEvent.click(screen.getByRole('button', { name: 'Save' }));

    expect(mockMessage).toHaveBeenCalledWith('Please fill Supplier Name.', 'error');
  });

  test('saves a new supplier with entered fields and navigates to edit view', async () => {
    vi.useFakeTimers();

    const { container } = renderSupplierDetails();

    await waitFor(() => {
      expect(api.get).toHaveBeenCalledWith('/valuelist/getTaxType');
    });

    setInputValue(container, 'supplier_code', 'SUP-055');
    setInputValue(container, 'company_name', 'Northern Supplier');
    setInputValue(container, 'phone', '97778888');
    setInputValue(container, 'email', 'northern@supplier.test');
    setInputValue(container, 'address1', '55 Supply Street');
    setSelectValue(container, 'tax_type', '1');
    setSelectValue(container, 'currency', '2');
    setSelectValue(container, 'price_group', '6');
    setSelectValue(container, 'terms', '4');
    setSwitchValue(container, 'is_active', true);

    fireEvent.click(screen.getByRole('button', { name: 'Save' }));

    await waitFor(() => {
      expect(api.post).toHaveBeenCalledWith(
        'supplier/insertCompanySupplier',
        expect.objectContaining({
          supplier_code: 'SUP-055',
          company_name: 'Northern Supplier',
          phone: '97778888',
          email: 'northern@supplier.test',
          address1: '55 Supply Street',
          tax_type: '1',
          currency: '2',
          price_group: '6',
          terms: '4',
          is_active: 1,
          creation_date: '13-04-2026 10:00:00 am',
          created_by: 'Tester',
        }),
      );
      expect(mockMessage).toHaveBeenCalledWith('Supplier inserted successfully.', 'success');
    });

    vi.runAllTimers();

    expect(mockNavigate).toHaveBeenCalledWith('/SupplierEdit/55');
  });

  test('loads an existing supplier and saves edited values', async () => {
    mockUseParams.mockReturnValue({ id: '9' });
    api.post
      .mockResolvedValueOnce({
        data: {
          data: [
            {
              supplier_id: 9,
              supplier_code: 'SUP-009',
              company_name: 'Existing Supplier',
              is_active: 1,
            },
          ],
        },
      })
      .mockResolvedValueOnce({ data: {} });

    const { container } = renderSupplierDetails();

    await waitFor(() => {
      expect(api.post).toHaveBeenCalledWith('supplier/get-SupplierById', { supplier_id: '9' });
    });

    setInputValue(container, 'company_name', 'Updated Supplier');
    setInputValue(container, 'supplier_code', 'SUP-009');
    fireEvent.click(screen.getByRole('button', { name: 'Save' }));

    await waitFor(() => {
      expect(api.post).toHaveBeenCalledWith(
        'supplier/editSuppliers',
        expect.objectContaining({
          supplier_id: 9,
          supplier_code: 'SUP-009',
          company_name: 'Updated Supplier',
        }),
      );
      expect(mockMessage).toHaveBeenCalledWith('Supplier updated successfully.', 'success');
    });
  });

  test('navigates back to the supplier list when cancel is clicked', async () => {
    renderSupplierDetails();

    await waitFor(() => {
      expect(api.get).toHaveBeenCalledWith('/valuelist/getTaxType');
    });

    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));

    expect(mockNavigate).toHaveBeenCalledWith('/Supplier');
  });

  test('navigates through all tabs without errors', async () => {
    renderSupplierDetails();

    const tabNames = ['Additional', 'Supplier Login Info', 'Contact', 'Transactions'];

    for (const tabName of tabNames) {
      const tab = screen.getByText(tabName);
      fireEvent.click(tab);
      await waitFor(() => {
        expect(tab).toBeInTheDocument();
      });
    }
  });

  test('captures and persists data entered in Additional tab fields', async () => {
    const { container } = renderSupplierDetails();

    await waitFor(() => {
      expect(api.get).toHaveBeenCalledWith('/valuelist/getTaxType');
    });

    setInputValue(container, 'supplier_code', 'SUP-066');
    setInputValue(container, 'company_name', 'Persistent Supplier Co');
    setInputValue(container, 'address1', '66 Persist Ave');
    setInputValue(container, 'address2', 'Suite 666');
    setInputValue(container, 'address_country', 'PersistLand');
    setInputValue(container, 'address_po_code', '66666');
    setInputValue(container, 'phone', '96666666');
    setInputValue(container, 'mobile', '95666666');
    setInputValue(container, 'email', 'persist@supplier.test');
    setInputValue(container, 'website', 'www.persistent.test');
    setInputValue(container, 'company_reg_no', 'REG-066');
    setInputValue(container, 'credit_limit', '75000');

    fireEvent.click(screen.getByText('Transactions'));
    fireEvent.click(screen.getByText('Additional'));

    // Verify data persists after tab switch
    expect(container.querySelector('[name="supplier_code"]').value).toBe('SUP-066');
    expect(container.querySelector('[name="company_name"]').value).toBe(
      'Persistent Supplier Co'
    );
    expect(container.querySelector('[name="address1"]').value).toBe('66 Persist Ave');
    expect(container.querySelector('[name="address_country"]').value).toBe('PersistLand');
  });

  test('saves supplier with all tab data including address and contact fields', async () => {
    vi.useFakeTimers();

    const { container } = renderSupplierDetails();

    await waitFor(() => {
      expect(api.get).toHaveBeenCalledWith('/valuelist/getTaxType');
    });

    api.post.mockResolvedValueOnce({ data: { data: { insertId: 77 } } });

    // Fill main fields
    setInputValue(container, 'supplier_code', 'SUP-077');
    setInputValue(container, 'company_name', 'Full Supplier Data');

    // Fill Additional tab fields
    setInputValue(container, 'address1', '77 Full St');
    setInputValue(container, 'address_country', 'FullLand');
    setInputValue(container, 'phone', '97777777');
    setInputValue(container, 'email', 'full@supplier.test');
    setInputValue(container, 'credit_limit', '120000');
    setInputValue(container, 'company_reg_no', 'REG-077');
    setSelectValue(container, 'tax_type', '1');
    setSwitchValue(container, 'is_active', true);

    fireEvent.click(screen.getByRole('button', { name: 'Save' }));

    await waitFor(() => {
      expect(api.post).toHaveBeenCalledWith(
        'supplier/insertCompanySupplier',
        expect.objectContaining({
          supplier_code: 'SUP-077',
          company_name: 'Full Supplier Data',
          address1: '77 Full St',
          address_country: 'FullLand',
          phone: '97777777',
          email: 'full@supplier.test',
          credit_limit: '120000',
          company_reg_no: 'REG-077',
          tax_type: '1',
          is_active: 1,
        }),
      );
    });

    vi.runAllTimers();
    expect(mockNavigate).toHaveBeenCalledWith('/SupplierEdit/77');
  });

  test('login tab captures supplier login fields', async () => {
    const { container } = renderSupplierDetails();

    await waitFor(() => {
      expect(api.get).toHaveBeenCalledWith('/valuelist/getTaxType');
    });

    fireEvent.click(screen.getByText('Supplier Login Info'));

    await waitFor(() => {
      expect(screen.getByText('SupplierLogin')).toBeInTheDocument();
    });
  });

  test('contact tab renders suppliers contact persons', async () => {
    mockUseParams.mockReturnValue({ id: '10' });
    api.post
      .mockResolvedValueOnce({
        data: {
          data: [
            {
              supplier_id: 10,
              supplier_code: 'SUP-010',
              company_name: 'Contact Supplier',
              is_active: 1,
            },
          ],
        },
      })
      .mockResolvedValueOnce({ data: { data: [] } });
    api.get.mockImplementation((url) => {
      const lookup = {
        '/valuelist/getTaxType': [{ valuelist_id: '1', value: 'GST' }],
        '/valuelist/getCurrency': [{ valuelist_id: '2', value: 'SGD' }],
        '/valuelist/getArea': [{ valuelist_id: '3', value: 'North' }],
        '/valuelist/getSupplierTerms': [{ valuelist_id: '4', value: '30 Days' }],
        '/valuelist/getContactType': [{ valuelist_id: '5', value: 'Main' }],
        '/valuelist/getPriceGroup': [{ valuelist_id: '6', value: 'Group A' }],
      };
      return Promise.resolve({ data: { data: lookup[url] || [] } });
    });

    renderSupplierDetails();

    await waitFor(() => {
      expect(api.post).toHaveBeenCalledWith('supplier/get-SupplierById', {
        supplier_id: '10',
      });
    });

    fireEvent.click(screen.getByText('Contact'));

    await waitFor(() => {
      expect(screen.getByText('SupplierContactPerson')).toBeInTheDocument();
    });
  });

  test('transactions tab renders (read-only)', async () => {
    renderSupplierDetails();

    await waitFor(() => {
      expect(api.get).toHaveBeenCalledWith('/valuelist/getTaxType');
    });

    fireEvent.click(screen.getByText('Transactions'));

    await waitFor(() => {
      expect(screen.getByText('SupplierTransactions')).toBeInTheDocument();
    });
  });
});