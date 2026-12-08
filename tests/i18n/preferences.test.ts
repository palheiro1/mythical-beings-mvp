import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  LOCALE_PREFERENCES_KEY,
  browserLocale,
  clearStoredLocale,
  matchLocale,
  persistLocale,
  resolveInitialLocale,
  storedLocale,
} from '../../src/i18n/preferences.js';

const setBrowserLanguages = (languages: string[], language = languages[0] ?? 'en-US') => {
  vi.stubGlobal('navigator', { languages, language });
};

describe('locale preferences', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    window.localStorage.clear();
  });

  it('reads a supported stored choice', () => {
    window.localStorage.setItem(LOCALE_PREFERENCES_KEY, 'fr');
    expect(storedLocale()).toBe('fr');
  });

  it('ignores an unsupported or corrupted stored choice', () => {
    window.localStorage.setItem(LOCALE_PREFERENCES_KEY, 'pt-BR');
    expect(storedLocale()).toBeNull();
    window.localStorage.setItem(LOCALE_PREFERENCES_KEY, 'english');
    expect(storedLocale()).toBeNull();
    window.localStorage.setItem(LOCALE_PREFERENCES_KEY, '');
    expect(storedLocale()).toBeNull();
  });

  it('parses browser language tags instead of slicing characters', () => {
    expect(matchLocale('de-CH')).toBe('de');
    expect(matchLocale('de-CH-1901')).toBe('de');
    expect(matchLocale('es-419')).toBe('es');
    expect(matchLocale('fr-CA')).toBe('fr');
    expect(matchLocale('EN-gb')).toBe('en');
    expect(matchLocale('pt-BR')).toBeNull();
    expect(matchLocale('not a tag')).toBeNull();
    expect(matchLocale('')).toBeNull();
    expect(matchLocale(null)).toBeNull();
  });

  it('prefers the stored choice over the browser language', () => {
    setBrowserLanguages(['de-DE', 'de']);
    window.localStorage.setItem(LOCALE_PREFERENCES_KEY, 'fr');
    expect(resolveInitialLocale()).toBe('fr');
  });

  it('maps the browser language to a supported base language', () => {
    setBrowserLanguages(['de-CH', 'fr-CH', 'en']);
    expect(browserLocale()).toBe('de');
    expect(resolveInitialLocale()).toBe('de');
  });

  it('uses the first supported entry of the browser language list', () => {
    setBrowserLanguages(['pt-BR', 'es-MX']);
    expect(browserLocale()).toBe('es');
  });

  it('falls back to English when neither storage nor browser language is supported', () => {
    setBrowserLanguages(['pt-BR', 'ja-JP']);
    expect(browserLocale()).toBeNull();
    expect(resolveInitialLocale()).toBe('en');
  });

  it('persists and clears the choice', () => {
    persistLocale('es');
    expect(window.localStorage.getItem(LOCALE_PREFERENCES_KEY)).toBe('es');
    clearStoredLocale();
    expect(window.localStorage.getItem(LOCALE_PREFERENCES_KEY)).toBeNull();
  });

  it('survives storage that is unavailable or throws', () => {
    const denied = {
      getItem: () => { throw new Error('denied'); },
      setItem: () => { throw new Error('denied'); },
      removeItem: () => { throw new Error('denied'); },
    };
    vi.stubGlobal('localStorage', denied);
    expect(storedLocale()).toBeNull();
    expect(() => persistLocale('de')).not.toThrow();
    expect(() => clearStoredLocale()).not.toThrow();
  });
});
