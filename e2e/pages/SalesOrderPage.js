import { expect } from '@playwright/test';
import { AdminShellPage } from './AdminShellPage';

export class SalesOrderPage extends AdminShellPage {
  get tranNoFilter() {
    return this.page
      .locator('input[placeholder="Tran No"], input[placeholder="Tran NO"], input[name="tran_no"], input[aria-label="Tran No"]')
      .first();
  }

  get customerFilter() {
    return this.page.getByPlaceholder('Customer');
  }

  get addNewButton() {
    return this.page.getByRole('link', { name: /add new/i });
  }

  async expectLoaded() {
    await this.page
      .getByText('Loading...')
      .first()
      .waitFor({ state: 'hidden', timeout: 45000 })
      .catch(() => {});

    await expect(this.tranNoFilter).toBeVisible({ timeout: 45000 });
    await expect(this.page.getByText('Sales Order List')).toBeVisible({ timeout: 45000 });
  }
}