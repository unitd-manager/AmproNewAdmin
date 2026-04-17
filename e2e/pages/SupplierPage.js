import { expect } from '@playwright/test';
import { AdminShellPage } from './AdminShellPage';

export class SupplierPage extends AdminShellPage {
  get searchInput() {
    return this.page.getByPlaceholder('Search Supplier..');
  }

  get phoneInput() {
    return this.page.getByPlaceholder('Search Phone No');
  }

  async expectLoaded() {
    await expect(this.page).toHaveURL(/#\/Supplier$/);
    await this.page
      .getByText('Loading...')
      .first()
      .waitFor({ state: 'hidden', timeout: 45000 })
      .catch(() => {});

    await expect(this.searchInput).toBeVisible({ timeout: 45000 });
    await expect(this.phoneInput).toBeVisible({ timeout: 45000 });
  }
}