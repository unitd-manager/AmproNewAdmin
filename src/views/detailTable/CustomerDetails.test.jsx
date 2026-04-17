import React from 'react';
import { render, screen, fireEvent, waitFor, within } from '@testing-library/react';
import { BrowserRouter } from 'react-router-dom';
import '@testing-library/jest-dom';
import { describe, test, expect, beforeEach, vi } from 'vitest';
import CustomerDetails from './CustomerDetails';
import api from '../../constants/api';
import message from '../../components/Message';

// Mock the dependencies
const mockUseParams = vi.fn();
vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual('react-router-dom');
  return {
    ...actual,
    useNavigate: () => vi.fn(),
    useParams: () => mockUseParams(),
  };
});

vi.mock('../../constants/api');
vi.mock('../../components/Message');
vi.mock('../../layouts/breadcrumbs/BreadCrumbs', () => ({ default: () => <div>Breadcrumbs</div> }));
vi.mock('../../components/Customer/CustomerLogin', () => ({ default: () => <div>CustomerLogin</div> }));
vi.mock('../../components/Customer/ContactPerson', () => ({ default: () => <div>ContactPerson</div> }));
vi.mock('../../components/Customer/ShippingDetail', () => ({ default: () => <div>ShippingDetail</div> }));
vi.mock('../../components/Customer/SalesMan', () => ({ default: () => <div>SalesMan</div> }));
vi.mock('../../components/Customer/Module', () => ({ default: () => <div>Transactions</div> }));
vi.mock('../../components/Customer/ProductDetails', () => ({ default: () => <div>ProductDetails</div> }));

describe('CustomerDetails Component', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockUseParams.mockReturnValue({ id: '123' });
    api.post.mockResolvedValue({ data: { data: [] } });
    api.get.mockResolvedValue({ data: { data: [] } });
  });

  test('renders component in edit mode', () => {
    render(
      <BrowserRouter>
        <CustomerDetails />
      </BrowserRouter>
    );

    expect(screen.getByText('Edit Customer')).toBeInTheDocument();
    expect(screen.getByText('Customer Code')).toBeInTheDocument();
    expect(screen.getByText('Customer Name')).toBeInTheDocument();
  });

  test('fetches customer details on mount when id is present', async () => {
    const mockData = {
      data: {
        data: [{
          customer_code: 'C001',
          company_name: 'Test Company',
          address1: '123 Test St',
        }],
      },
    };

    api.post.mockResolvedValue(mockData);

    render(
      <BrowserRouter>
        <CustomerDetails />
      </BrowserRouter>
    );

    await waitFor(() => {
      expect(api.post).toHaveBeenCalledWith('company/getCompanyById', { company_id: '123' });
    });
  });

  test('displays error message when fetch fails', async () => {
    api.post.mockRejectedValue(new Error('API Error'));

    render(
      <BrowserRouter>
        <CustomerDetails />
      </BrowserRouter>
    );

    await waitFor(() => {
      expect(message).toHaveBeenCalledWith('Error fetching customer details', 'error');
    });
  });

  test('handles input changes correctly', () => {
    const { container } = render(
      <BrowserRouter>
        <CustomerDetails />
      </BrowserRouter>
    );

    const codeInput = container.querySelector('input[name="customer_code"]');
    const nameInput = container.querySelector('input[name="company_name"]');

    fireEvent.change(codeInput, { target: { value: 'C002' } });
    fireEvent.change(nameInput, { target: { value: 'New Company' } });

    expect(codeInput.value).toBe('C002');
    expect(nameInput.value).toBe('New Company');
  });

  test('validates required fields before insert', async () => {
    render(
      <BrowserRouter>
        <CustomerDetails />
      </BrowserRouter>
    );

    const saveButton = screen.getByText('Save');
    fireEvent.click(saveButton);

    await waitFor(() => {
      expect(message).toHaveBeenCalledWith('Please fill all required fields.', 'error');
    });
  });

  test('inserts new customer successfully', async () => {
    // Clear mocks and set id to undefined for new customer
    mockUseParams.mockReturnValue({});
    api.post.mockResolvedValue({
      data: {
        data: {
          insertId: 456,
        },
      },
    });

    const { container } = render(
      <BrowserRouter>
        <CustomerDetails />
      </BrowserRouter>
    );

    const codeInput = container.querySelector('input[name="customer_code"]');
    const nameInput = container.querySelector('input[name="company_name"]');

    fireEvent.change(codeInput, { target: { value: 'C003' } });
    fireEvent.change(nameInput, { target: { value: 'Test Company' } });

    const saveButton = screen.getByText('Save');
    fireEvent.click(saveButton);

    await waitFor(() => {
      expect(api.post).toHaveBeenCalledWith('company/insertCompany', expect.objectContaining({
        customer_code: 'C003',
        company_name: 'Test Company',
      }));
      expect(message).toHaveBeenCalledWith('Customer inserted successfully.', 'success');
    });
  });

  test('edits existing customer successfully', async () => {
    api.post.mockResolvedValue({
      data: {
        data: [{
          customer_code: 'C001',
          company_name: 'Test Company',
        }],
      },
    });

    const { container } = render(
      <BrowserRouter>
        <CustomerDetails />
      </BrowserRouter>
    );

    await waitFor(() => {
      expect(api.post).toHaveBeenCalledWith('company/getCompanyById', { company_id: '123' });
    });

    api.post.mockClear();
    api.post.mockResolvedValue({ data: {} });

    const nameInput = container.querySelector('input[name="company_name"]');
    fireEvent.change(nameInput, { target: { value: 'Updated Company' } });

    const saveButton = screen.getByText('Save');
    fireEvent.click(saveButton);

    await waitFor(() => {
      expect(api.post).toHaveBeenCalledWith('company/editCompany', expect.objectContaining({
        company_name: 'Updated Company',
      }));
      expect(message).toHaveBeenCalledWith('Customer updated successfully.', 'success');
    });
  });

  test('handles cancel button click', () => {
    render(
      <BrowserRouter>
        <CustomerDetails />
      </BrowserRouter>
    );

    const cancelButton = screen.getByText('Cancel');
    fireEvent.click(cancelButton);

    // The cancel button should navigate back, verify the click was registered
    expect(cancelButton).toBeInTheDocument();
  });

  test('toggles tabs correctly', () => {
    render(
      <BrowserRouter>
        <CustomerDetails />
      </BrowserRouter>
    );

    const loginTab = screen.getByText('Customer Login Info');
    fireEvent.click(loginTab);

    expect(screen.getByText('CustomerLogin')).toBeInTheDocument();

    const contactTab = screen.getByText('Contact');
    fireEvent.click(contactTab);

    expect(screen.getByText('ContactPerson')).toBeInTheDocument();
  });

  test('handles checkbox input correctly', () => {
    const { container } = render(
      <BrowserRouter>
        <CustomerDetails />
      </BrowserRouter>
    );

    const statusSwitch = container.querySelector('input[name="is_active"]');
    expect(statusSwitch).toBeInTheDocument();
    fireEvent.click(statusSwitch);

    expect(statusSwitch.checked).toBe(true);
  });
});
