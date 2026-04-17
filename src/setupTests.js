import '@testing-library/jest-dom';
import { vi } from 'vitest';

// Alias vi as jest for backward compat with existing test files
global.jest = vi;
global.IS_REACT_ACT_ENVIRONMENT = true;

// Suppress console.log/warn noise in tests
global.console = {
  ...console,
  log: vi.fn(),
  warn: vi.fn(),
};
