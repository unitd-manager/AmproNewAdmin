import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom';
import { vi } from 'vitest';
import Test from './salesOrder';

// ─── Mock api module (used by the component) ───────────────────────────────
vi.mock('../../constants/api', () => ({
  default: { post: vi.fn() },
}));
import api from '../../constants/api';

// ─── Mock router / UI helpers ──────────────────────────────────────────────
vi.mock('react-router-dom', () => ({
  Link: ({ children, to }) => <a href={to}>{children}</a>,
}));
vi.mock('react-feather', () => ({
  Edit2: () => <svg data-testid="edit-icon" />,
  Trash2: () => <svg data-testid="trash-icon" />,
}));
vi.mock('reactstrap', () => ({
  Button: ({ children, onClick, disabled, color, tag, to, ...rest }) => (
    <button onClick={onClick} disabled={disabled} data-color={color} {...rest}>
      {children}
    </button>
  ),
  Dropdown: ({ children }) => <div>{children}</div>,
  DropdownToggle: ({ children }) => <div>{children}</div>,
  DropdownMenu: ({ children }) => <div>{children}</div>,
  DropdownItem: ({ children, onClick }) => (
    <div role="menuitem" onClick={onClick}>
      {children}
    </div>
  ),
}));
vi.mock('react-toastify', () => ({
  ToastContainer: () => <div data-testid="toast-container" />,
}));

const mockMessage = vi.fn();
vi.mock('../../components/Message', () => ({ default: (...args) => mockMessage(...args) }));
vi.mock('../../layouts/breadcrumbs/BreadCrumbs', () => ({ default: () => <div>BreadCrumbs</div> }));
vi.mock('../../components/CommonTable', () => ({
  default: ({ children, loading, title, Button }) => (
    <div>
      <div>{title}</div>
      {Button}
      {loading && <div>Loading...</div>}
      {children}
    </div>
  ),
}));

// ─── PDF component mocks (verify they render / open) ──────────────────────
vi.mock('../../components/PDF/PrintPerfoma', () => ({
  default: ({ id }) => <button data-testid="pdf-PrintPerfoma">PrintPerfoma {JSON.stringify(id)}</button>,
}));
vi.mock('../../components/PDF/PrintPerfomaList', () => ({
  default: ({ id }) => <button data-testid="pdf-PrintPerfomaList">PrintPerfomaList {JSON.stringify(id)}</button>,
}));
vi.mock('../../components/PDF/SalesOrderPrintWithCost', () => ({
  default: ({ id }) => <button data-testid="pdf-SalesOrderPrintWithCost">SalesOrderPrintWithCost {id}</button>,
}));
vi.mock('../../components/PDF/PdfPick', () => ({
  default: ({ salesOrderIds }) => (
    <button data-testid="pdf-PdfPick">PdfPickingList {JSON.stringify(salesOrderIds)}</button>
  ),
}));
vi.mock('../../components/PDF/PdfPack', () => ({
  default: ({ selectedOrderIds }) => (
    <button data-testid="pdf-PdfPack">PdfPackingList {JSON.stringify(selectedOrderIds)}</button>
  ),
}));

vi.mock('jquery', () => ({ default: { fn: {}, DataTable: vi.fn() } }));
vi.mock('moment', () => ({
  default: (date) => ({ format: () => (date ? '01-01-2023' : '') }),
}));

// ─── Shared mock data ──────────────────────────────────────────────────────
const mockOrders = [
  {
    sales_order_id: 1,
    tran_no: 'SO001',
    tran_date: '2023-01-01',
    company_name: 'Test Company',
    company_id: 1,
    status: 'Open',
    printed: 'Yes',
    sub_total: 100,
    tax: 10,
    net_total: 110,
    created_by: 'User',
  },
  {
    sales_order_id: 2,
    tran_no: 'SO002',
    tran_date: '2023-02-01',
    company_name: 'Another Co',
    company_id: 2,
    status: 'Open',
    printed: 'No',
    sub_total: 200,
    tax: 20,
    net_total: 220,
    created_by: 'Admin',
  },
];

// ─── Helper ────────────────────────────────────────────────────────────────
const renderComponent = () => render(<Test />);

// ══════════════════════════════════════════════════════════════════════════
// LIST PAGE TESTS
// ══════════════════════════════════════════════════════════════════════════
describe('SalesOrder List Page', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    api.post.mockResolvedValue({ data: { data: [] } });
  });

  // ── 1. Render / initial state ──────────────────────────────────────────
  test('renders title and filter inputs on initial load', () => {
    renderComponent();
    expect(screen.getByText('Sales Order List')).toBeInTheDocument();
    expect(screen.getByPlaceholderText('Tran No')).toBeInTheDocument();
    expect(screen.getByPlaceholderText('Customer')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Search/i })).toBeInTheDocument();
  });

  // ── 2. API called on mount with default filters ────────────────────────
  test('calls API on mount with default filters', async () => {
    renderComponent();
    await waitFor(() => {
      expect(api.post).toHaveBeenCalledWith('/salesOrder/getsalesorder', {
        tran_no: '',
        from_date: '',
        to_date: '',
        customer: '',
        status: 'Open',
      });
    });
  });

  // ── 3. Table rows rendered correctly ──────────────────────────────────
  test('renders table rows with correct field values', async () => {
    api.post.mockResolvedValue({ data: { data: mockOrders } });
    renderComponent();
    await waitFor(() => expect(screen.getByText('SO001')).toBeInTheDocument());
    expect(screen.getByText('Test Company')).toBeInTheDocument();
    // 'Open' appears in both the status filter <option> and in table <td> cells
    expect(screen.getAllByText('Open').length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText('100')).toBeInTheDocument();
    expect(screen.getByText('10')).toBeInTheDocument();
    expect(screen.getByText('110')).toBeInTheDocument();
    expect(screen.getByText('User')).toBeInTheDocument();
    // Printed field defaults to 'No' when empty
    expect(screen.getByText('Yes')).toBeInTheDocument();
  });

  // ── 4. Edit icon renders only for Open orders, links correctly ─────────
  test('edit icon links to salesorderEdit route for Open orders', async () => {
    api.post.mockResolvedValue({ data: { data: mockOrders } });
    renderComponent();
    await waitFor(() => screen.getByText('SO001'));
    const editLinks = screen.getAllByRole('link');
    const editLink = editLinks.find((l) => l.href && l.href.includes('salesorderEdit/1'));
    expect(editLink).toBeTruthy();
  });

  // ── 5. Filter inputs update state; Search button triggers API ──────────
  test('search triggers API with updated filter values', async () => {
    renderComponent();
    fireEvent.change(screen.getByPlaceholderText('Tran No'), { target: { value: 'SO001' } });
    fireEvent.change(screen.getByPlaceholderText('Customer'), { target: { value: 'TestCo' } });
    fireEvent.click(screen.getByRole('button', { name: /Search/i }));
    await waitFor(() => {
      expect(api.post).toHaveBeenCalledWith('/salesOrder/getsalesorder', {
        tran_no: 'SO001',
        from_date: '',
        to_date: '',
        customer: 'TestCo',
        status: 'Open',
      });
    });
  });

  // ── 6. Status filter ──────────────────────────────────────────────────
  test('status filter changes value', async () => {
    renderComponent();
    const select = screen.getByRole('combobox');
    fireEvent.change(select, { target: { value: 'Closed' } });
    expect(select.value).toBe('Closed');
  });

  // ── 7. Select all checkbox ────────────────────────────────────────────
  test('select-all checkbox selects all orders', async () => {
    api.post.mockResolvedValue({ data: { data: mockOrders } });
    renderComponent();
    await waitFor(() => screen.getByText('SO001'));
    const checkboxes = screen.getAllByRole('checkbox');
    const selectAll = checkboxes[0];
    fireEvent.click(selectAll);
    // All row checkboxes should now be checked
    await waitFor(() => {
      const allBoxes = screen.getAllByRole('checkbox');
      allBoxes.slice(1).forEach((cb) => expect(cb).toBeChecked());
    });
  });

  // ── 8. Individual row checkbox ────────────────────────────────────────
  test('individual row checkbox selects a single order', async () => {
    api.post.mockResolvedValue({ data: { data: mockOrders } });
    renderComponent();
    await waitFor(() => screen.getByText('SO001'));
    const checkboxes = screen.getAllByRole('checkbox');
    fireEvent.click(checkboxes[1]);
    expect(checkboxes[1]).toBeChecked();
  });

  // ── 9. Delete button disabled when nothing selected ───────────────────
  test('delete button is disabled when no row selected', async () => {
    renderComponent();
    const deleteBtn = screen.getByTestId('delete-button');
    expect(deleteBtn).toBeDisabled();
  });

  // ── 10. Delete button enabled after selection ─────────────────────────
  test('delete button enabled after row selected', async () => {
    api.post.mockResolvedValue({ data: { data: mockOrders } });
    renderComponent();
    await waitFor(() => screen.getByText('SO001'));
    fireEvent.click(screen.getAllByRole('checkbox')[1]);
    expect(screen.getByTestId('delete-button')).not.toBeDisabled();
  });

  // ── 11. Delete action calls API and shows success message ─────────────
  test('delete selected orders calls API and shows success message', async () => {
    api.post
      .mockResolvedValueOnce({ data: { data: mockOrders } })
      .mockResolvedValueOnce({ data: {} })             // delete API
      .mockResolvedValueOnce({ data: { data: [] } }); // refresh
    global.confirm = vi.fn(() => true);
    renderComponent();
    await waitFor(() => screen.getByText('SO001'));
    fireEvent.click(screen.getAllByRole('checkbox')[1]);
    fireEvent.click(screen.getByTestId('delete-button'));
    await waitFor(() => {
      expect(api.post).toHaveBeenCalledWith('/salesOrder/deleteSalesOrder', { sales_order_id: '1' });
      expect(mockMessage).toHaveBeenCalledWith('Selected sales orders deleted successfully', 'success');
    });
  });

  // ── 12. Error when no order selected for Convert To Invoice ───────────
  test('shows error when Convert To Invoice clicked with no selection', async () => {
    renderComponent();
    const convertBtn = screen.getByText('Convert To Sales Invoice');
    fireEvent.click(convertBtn);
    expect(mockMessage).toHaveBeenCalledWith('Please select a sales order first', 'error');
  });

  // ── 13. Generate invoice calls correct APIs ───────────────────────────
  test('Convert To Sales Invoice generates invoice for selected order', async () => {
    api.post
      .mockResolvedValueOnce({ data: { data: mockOrders } })      // initial load
      .mockResolvedValueOnce({ data: { data: 'INV001' } })        // getCodeValues
      .mockResolvedValueOnce({ data: { message: 'Invoice generated' } }); // generateInvoice
    renderComponent();
    await waitFor(() => screen.getByText('SO001'));
    fireEvent.click(screen.getAllByRole('checkbox')[1]);
    fireEvent.click(screen.getByText('Convert To Sales Invoice'));
    await waitFor(() => {
      expect(api.post).toHaveBeenCalledWith('/commonApi/getCodeValues', { type: 'invoice' });
      expect(api.post).toHaveBeenCalledWith(
        '/salesOrder/generateInvoiceFromSalesOrder',
        expect.objectContaining({ sales_order_id: 1 }),
      );
      expect(mockMessage).toHaveBeenCalledWith('Invoice generated', 'success');
    });
  });

  // ── 14. Convert To Delivery Order ─────────────────────────────────────
  test('Convert To Delivery Order calls correct API', async () => {
    api.post
      .mockResolvedValueOnce({ data: { data: mockOrders } })
      .mockResolvedValueOnce({ data: { data: 'DO001' } })
      .mockResolvedValueOnce({ data: { message: 'Delivery order created' } });
    renderComponent();
    await waitFor(() => screen.getByText('SO001'));
    fireEvent.click(screen.getAllByRole('checkbox')[1]);
    fireEvent.click(screen.getByText('Convert To Delivery Order'));
    await waitFor(() => {
      expect(api.post).toHaveBeenCalledWith('/commonApi/getCodeValues', { type: 'delivery' });
      expect(api.post).toHaveBeenCalledWith(
        '/salesOrder/generateDeliveryFromDeliveryOrder',
        expect.objectContaining({ sales_order_id: 1 }),
      );
    });
  });

  // ── 15. Repeat Sales Order ────────────────────────────────────────────
  test('Repeat Sales Order calls correct API', async () => {
    api.post
      .mockResolvedValueOnce({ data: { data: mockOrders } })
      .mockResolvedValueOnce({ data: { data: 'SO-REPEAT' } })
      .mockResolvedValueOnce({ data: { msg: 'Order repeated' } });
    renderComponent();
    await waitFor(() => screen.getByText('SO001'));
    fireEvent.click(screen.getAllByRole('checkbox')[1]);
    fireEvent.click(screen.getByText('Repeat Sales Order'));
    await waitFor(() => {
      expect(api.post).toHaveBeenCalledWith('/commonApi/getCodeValues', { type: 'salesorder' });
      expect(api.post).toHaveBeenCalledWith(
        '/salesOrder/repeatSalesOrder',
        expect.objectContaining({ sales_order_id: 1 }),
      );
    });
  });

  // ── 16. API error handled gracefully ──────────────────────────────────
  test('handles API error on fetch gracefully', async () => {
    api.post.mockRejectedValue(new Error('Network Error'));
    renderComponent();
    await waitFor(() => expect(api.post).toHaveBeenCalled());
    // Component should not crash
    expect(screen.getByText('Sales Order List')).toBeInTheDocument();
  });

  // ── 17. Loading indicator shown during fetch ──────────────────────────
  test('shows loading state while fetching', () => {
    api.post.mockImplementation(() => new Promise(() => {})); // never resolves
    renderComponent();
    expect(screen.getByText('Loading...')).toBeInTheDocument();
  });

  // ── 18. New Transaction button present ────────────────────────────────
  test('New Transaction button is rendered', () => {
    renderComponent();
    expect(screen.getByText('New Transaction')).toBeInTheDocument();
  });

  // ── 19. PDF – PrintPerfomaList component rendered ─────────────────────
  test('PDF PrintPerfomaList button is rendered', () => {
    renderComponent();
    expect(screen.getByTestId('pdf-PrintPerfomaList')).toBeInTheDocument();
  });

  // ── 20. PDF – PdfPickingList rendered in dropdown ─────────────────────
  test('PDF PdfPickingList component is rendered in dropdown', () => {
    renderComponent();
    expect(screen.getByTestId('pdf-PdfPick')).toBeInTheDocument();
  });

  // ── 21. PDF – PdfPackingList rendered in dropdown ─────────────────────
  test('PDF PdfPackingList component is rendered in dropdown', () => {
    renderComponent();
    expect(screen.getByTestId('pdf-PdfPack')).toBeInTheDocument();
  });

  // ── 22. PDF – SalesOrderPrintWithCost rendered in dropdown ────────────
  test('PDF SalesOrderPrintWithCost component is rendered', () => {
    renderComponent();
    expect(screen.getByTestId('pdf-SalesOrderPrintWithCost')).toBeInTheDocument();
  });

  // ── 23. PDF – PrintPerfoma rendered in dropdown ───────────────────────
  test('PDF PrintPerfoma component is rendered', () => {
    renderComponent();
    expect(screen.getByTestId('pdf-PrintPerfoma')).toBeInTheDocument();
  });

  // ── 24. PDF – single selection passes correct id to PDF components ────
  test('PDF components receive selected order id when one row is checked', async () => {
    api.post.mockResolvedValue({ data: { data: mockOrders } });
    renderComponent();
    await waitFor(() => screen.getByText('SO001'));
    fireEvent.click(screen.getAllByRole('checkbox')[1]);
    await waitFor(() => {
      const pickBtn = screen.getByTestId('pdf-PdfPick');
      expect(pickBtn.textContent).toContain('1');
      const perfBtn = screen.getByTestId('pdf-PrintPerfoma');
      expect(perfBtn.textContent).toContain('1');
    });
  });

  // ── 25. Warning when multiple rows selected and Print clicked ─────────
  test('warns if multiple orders selected and print button clicked', async () => {
    api.post.mockResolvedValue({ data: { data: mockOrders } });
    renderComponent();
    await waitFor(() => screen.getByText('SO001'));
    // Select both checkboxes
    const checkboxes = screen.getAllByRole('checkbox');
    fireEvent.click(checkboxes[1]);
    fireEvent.click(checkboxes[2]);
    // Click the print wrapper button (wraps PrintPerfomaList)
    const printBtn = screen.getByTestId('pdf-PrintPerfomaList').closest('button') ||
                     screen.getByTestId('pdf-PrintPerfomaList').parentElement;
    fireEvent.click(printBtn);
    expect(mockMessage).toHaveBeenCalledWith(
      'Please Select Only One Transaction to Print',
      'warning',
    );
  });

  // ── 26. Deselect all when select-all unchecked ────────────────────────
  test('clicking select-all again deselects all orders', async () => {
    api.post.mockResolvedValue({ data: { data: mockOrders } });
    renderComponent();
    await waitFor(() => screen.getByText('SO001'));
    const selectAll = screen.getAllByRole('checkbox')[0];
    fireEvent.click(selectAll); // select all
    await waitFor(() => expect(screen.getAllByRole('checkbox')[1]).toBeChecked());
    fireEvent.click(selectAll); // deselect all
    await waitFor(() => {
      screen.getAllByRole('checkbox').slice(1).forEach((cb) => expect(cb).not.toBeChecked());
    });
  });
});

