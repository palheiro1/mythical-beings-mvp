import React from 'react';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { changeLocale } from '../../src/i18n/changeLocale.js';
import { i18n } from '../../src/i18n/i18n.js';
import { DEFAULT_LOCALE } from '../../src/i18n/locales/index.js';
import NavBar from '../../src/components/NavBar.js';
import Home from '../../src/pages/Home.js';

// Phase 3 step 33 smoke test: render high-traffic surfaces under the shared i18next
// instance switched to German and assert representative translated UI (not just a
// single sentinel). The setup file already resets the shared language to English
// after each test; the explicit reset below keeps that guarantee local too.

vi.mock('react-router-dom', async (importOriginal) => {
  const actual = await importOriginal<typeof import('react-router-dom')>();
  return {
    ...actual,
    useNavigate: () => vi.fn(),
  };
});

vi.mock('../../src/hooks/useAuth.js', () => ({
  useAuth: () => ({
    user: null,
    profile: null,
    polygonWallet: null,
    loading: false,
    error: null,
    magicLinkSentTo: null,
    magicLinkCooldownUntil: null,
    signInWithGoogle: vi.fn(),
    signInWithPlayHubEmail: vi.fn(),
    connectPolygonWallet: vi.fn(),
    signOut: vi.fn(),
  }),
}));

const renderWithRouter = (ui: React.ReactElement) =>
  render(<MemoryRouter initialEntries={['/']}>{ui}</MemoryRouter>);

describe('de catalog renders representative UI', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  afterEach(async () => {
    await i18n.changeLanguage(DEFAULT_LOCALE);
  });

  it('renders NavBar navigation in German', async () => {
    await changeLocale('de', { persist: false });

    renderWithRouter(<NavBar />);

    // Representative entries across the bar: brand, secondary nav and the
    // account action for a visitor — not just a single sentinel string.
    expect(screen.getAllByRole('link', { name: 'Wisdom-Duel-Startseite' }).length).toBeGreaterThan(0);
    expect(screen.getAllByRole('link', { name: 'Spielanleitung' }).length).toBeGreaterThan(0);
    expect(screen.getAllByRole('link', { name: 'Bei Play Hub anmelden' }).length).toBeGreaterThan(0);
  });

  it('renders the Home landing hero in German', async () => {
    await changeLocale('de', { persist: false });

    renderWithRouter(<Home />);

    expect(screen.getByText('Legenden in deinen Händen.')).toBeInTheDocument();
    expect(screen.getByText('Mythical Beings · Kartenstrategie')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Lernen zu spielen' })).toBeInTheDocument();
    expect(screen.getByText('Solo gegen den Bot. Kein Konto und keine Wallet nötig.')).toBeInTheDocument();
  });
});
