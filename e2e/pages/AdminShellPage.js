import { expect } from '@playwright/test';

export class AdminShellPage {
  constructor(page) {
    this.page = page;
  }

  async expectReadyText(text) {
    await expect(this.page.getByText(text, { exact: false }).first()).toBeVisible();
  }

  async expectNoMissingPageState() {
    await expect(this.page.getByText('Page Not Found')).toHaveCount(0);
  }
}