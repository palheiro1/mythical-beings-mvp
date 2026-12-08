// Test setup configuration
import { afterEach } from 'vitest';
import { cleanup } from '@testing-library/react';
import '@testing-library/jest-dom';
import { webcrypto } from 'node:crypto';
import { i18n, i18nReady } from '../src/i18n/i18n.js';
import { DEFAULT_LOCALE } from '../src/i18n/locales/index.js';

// Initialize the shared i18next instance before any test module renders. Components
// rendered without an explicit <I18nextProvider> then get English translations from the
// default locale, so existing tests keep asserting English copy without wrappers.
await i18nReady;

// Cleanup after each test case (e.g. clearing jsdom)
afterEach(() => {
  cleanup();
});

// Language switches must never leak between tests: every test starts in English and
// with the document metadata the static HTML ships.
afterEach(async () => {
  if (i18n.language !== DEFAULT_LOCALE) await i18n.changeLanguage(DEFAULT_LOCALE);
  document.documentElement.lang = DEFAULT_LOCALE;
  document.title = '';
  document.querySelector('meta[name="description"]')?.setAttribute('content', '');
});

// Mock Supabase
const mockSupabase = {
  auth: {
    getUser: vi.fn(),
    onAuthStateChange: vi.fn(() => ({ data: { subscription: { unsubscribe: vi.fn() } } })),
  },
  from: vi.fn(() => ({
    select: vi.fn(() => ({
      eq: vi.fn(() => ({
        single: vi.fn(),
        maybeSingle: vi.fn(),
      })),
      in: vi.fn(() => ({
        order: vi.fn(),
      })),
    })),
    insert: vi.fn(() => ({
      select: vi.fn(),
    })),
    update: vi.fn(() => ({
      eq: vi.fn(() => ({
        select: vi.fn(),
      })),
    })),
    delete: vi.fn(() => ({
      eq: vi.fn(),
    })),
  })),
  channel: vi.fn(() => ({
    on: vi.fn(() => ({
      on: vi.fn(() => ({
        subscribe: vi.fn(),
      })),
    })),
    unsubscribe: vi.fn(),
  })),
};

vi.mock('../src/utils/supabase.js', () => ({
  supabase: mockSupabase,
}));

// Mock React Router
vi.mock('react-router-dom', async (importOriginal) => {
  const actual = await importOriginal<typeof import('react-router-dom')>();
  return {
    ...actual,
    useNavigate: () => vi.fn(),
    useParams: () => ({ gameId: 'test-game-id' }),
  };
});

// Keep the complete Web Crypto surface while making UUID-only tests reproducible.
let testUuidCounter = 0;
Object.defineProperty(global, 'crypto', {
  value: {
    getRandomValues: webcrypto.getRandomValues.bind(webcrypto),
    subtle: webcrypto.subtle,
    randomUUID: () => `00000000-0000-4000-8000-${(++testUuidCounter).toString(16).padStart(12, '0')}`,
  },
});

export { mockSupabase };
