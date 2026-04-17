import { chromium } from '@playwright/test';

const BASE_URL = process.env.PLAYWRIGHT_BASE_URL || 'http://localhost:5173';
const STORAGE_STATE_PATH = 'storageState.json';
const LOGIN_EMAIL = process.env.E2E_LOGIN_EMAIL || 'testing@gmail.com';
const LOGIN_ROUTE = '/#/login';
const DASHBOARD_ROUTE = '/#/Dashboard';

async function globalSetup() {
  const browser = await chromium.launch();
  const page = await browser.newPage();

  await page.goto(`${BASE_URL}${LOGIN_ROUTE}`, { waitUntil: 'domcontentloaded' });

  await page.evaluate(({ email }) => {
    const user = {
      id: 30,
      first_name: 'Client',
      email,
      user_group_id: 16,
    };

    localStorage.setItem('token', '123');
    localStorage.setItem('user', JSON.stringify(user));
  }, { email: LOGIN_EMAIL });

  await page.goto(`${BASE_URL}${DASHBOARD_ROUTE}`, { waitUntil: 'domcontentloaded' });

  await page.context().storageState({ path: STORAGE_STATE_PATH });
  await browser.close();
}

export default globalSetup;
