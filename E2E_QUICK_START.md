# Quick Start Guide - E2E Testing with Playwright

## Installation

Playwright is already installed. Chromium browser has been downloaded and is ready.

## Running E2E Tests

### 1. Basic Commands

```bash
# Run all E2E tests (headless mode)
npm run e2e

# Run the admin module framework only
npm run e2e:admin

# Run deterministic mocked admin projects
npm run e2e:admin:mocked

# Run live backend contract project (@live tests only)
npm run e2e:admin:live

# Run mocked + live admin projects
npm run e2e:admin:all

# Run only the admin smoke suite
npm run e2e:smoke

# Run tests in Chrome only
npm run e2e:chrome

# Run tests with visible Chrome browser (RECOMMENDED FOR DEMOS)
npm run e2e:chrome:headed

# Run tests with UI dashboard (interactive)
npm run e2e:ui

# Run tests in debug mode (with debugger)
npm run e2e:debug
```

### 2. Run Specific Test File

```bash
# Run only Customer tests
npx playwright test --project=chromium e2e/customer.e2e.spec.js

# Run only Supplier tests
npx playwright test --project=chromium e2e/supplier.e2e.spec.js
```

### 3. Run Specific Test

```bash
# Run a specific test by name
npx playwright test --project=chromium -g "Customer list page loads"

# Run tests matching a pattern
npx playwright test --project=chromium -g "Customer"
```

### 4. View Test Results

```bash
# Open the HTML report
npx playwright show-report

# Show the last run report
npx playwright show-report test-results
```

## What Gets Tested

### Customer Module
- ✅ List page loads and displays controls
- ✅ Search and filter functionality
- ✅ Create new customer form
- ✅ Form field population
- ✅ Tab navigation (Additional, Login Info, Contact, etc.)
- ✅ Cancel button navigation

### Supplier Module
- ✅ List page loads and displays controls
- ✅ Search and filter functionality
- ✅ Create new supplier form
- ✅ Form field population
- ✅ Tab navigation (Additional, Login Info, Contact, Transactions)
- ✅ Status filter testing
- ✅ Pagination controls

### Admin Framework
- ✅ Shared authenticated admin fixture
- ✅ Deterministic API mocking layer for dashboard, supplier, sales order, and setting routes
- ✅ Deterministic API mocking layer extended for customer, product, and purchase order CRUD endpoints
- ✅ Page-object abstractions for common admin surfaces
- ✅ Smoke coverage for dashboard, supplier, sales order, and setting
- ✅ Workflow coverage for supplier filters and sales-order entry route
- ✅ CRUD coverage specs for customer, product, and purchase order high-value flows
- ✅ Split mocked and live-backend Playwright projects for CI speed and contract checks

## Test Output

When tests run, you'll see:
- ✓ Passed tests marked with checkmark
- ✗ Failed tests with error details
- Test name and description
- Execution time
- Summary at the end

Example:
```
Running 13 tests using 1 worker
✓ Customer list page loads successfully
✓ Customer list has search and filter controls
✓ Navigate to Create New Customer
...
  13 passed (1.7m)
```

## Screenshots and Videos

Test artifacts are saved in `test-results/`:
- `*.png` - Screenshots of each test step
- `*.webm` - Videos of test execution (on failure)
- `.last-run.json` - Metadata about last run

## Configuration

Tests are configured in `playwright.config.js`:
- Base URL: `http://localhost:5173` (Vite dev server)
- Browsers: Chromium, Firefox, WebKit
- Timeout: 30 seconds per test
- Screenshots: Captured on failure
- Videos: Recorded on failure

## Troubleshooting

### Port already in use
If report viewer fails with "port already in use":
```bash
# Kill the process on port 9323
netstat -ano | findstr :9323
taskkill /PID <PID> /F
```

### Slow tests
- Make sure dev server is running: `npm run dev`
- Check internet connection for external resources
- Increase timeout in playwright.config.js if needed

### Tests can't find elements
- Check that the app is actually running
- Verify selectors match current UI
- Run with `--headed` flag to see what's happening visually

## Demo Mode (Recommended)

For a live demo of the tests running:

```bash
# Terminal 1: Start the dev server
npm run dev

# Terminal 2: Run tests with visible Chrome browser
npm run e2e:chrome:headed
```

You'll see Chrome browser window open and tests interact with your application in real-time.

## Continuous Integration

For CI/CD pipelines, use:
```bash
npm run e2e
```

This runs headless (no visible browser) and exits with proper status codes.

## Adding More Tests

1. Create new test file in `e2e/` directory
2. Import `test` and `expect` from `@playwright/test`
3. Write tests following the pattern of existing tests
4. Run with: `npx playwright test --project=chromium`

For admin-module tests, prefer the shared fixture in `e2e/fixtures/admin.fixture.js` so new specs inherit auth bootstrapping, route helpers, and API mocks.

Mocked projects automatically exclude @live specs, while live projects run only @live specs.

Example:
```javascript
import { test, expect } from '@playwright/test';

test.describe('My Feature', () => {
  test('should do something', async ({ page }) => {
    await page.goto('/MyFeature');
    const element = page.locator('button');
    await expect(element).toBeVisible();
  });
});
```

## Resources

- Playwright Documentation: https://playwright.dev
- Locators Guide: https://playwright.dev/docs/locators
- Best Practices: https://playwright.dev/docs/best-practices
