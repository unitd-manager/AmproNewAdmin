import { expect } from '@playwright/test';
import { AdminShellPage } from './AdminShellPage';

export class SettingPage extends AdminShellPage {
  async expectLoaded() {
    await expect(this.page).toHaveURL(/#\/Setting$/);
    await expect(this.page.locator('body')).toBeVisible();
  }
}