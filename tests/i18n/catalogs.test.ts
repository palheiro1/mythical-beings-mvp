import { describe, expect, it } from 'vitest';
import { en } from '../../src/i18n/locales/en.js';
import de from '../../src/i18n/locales/de.js';
import es from '../../src/i18n/locales/es.js';
import fr from '../../src/i18n/locales/fr.js';
import { DEFAULT_LOCALE, LOCALES, isLocale, localeLabel, type Locale } from '../../src/i18n/locales/index.js';
import { i18n } from '../../src/i18n/i18n.js';
import { changeLocale } from '../../src/i18n/changeLocale.js';

const catalogs: { code: Locale; catalog: unknown }[] = [
  { code: 'en', catalog: en },
  { code: 'de', catalog: de },
  { code: 'es', catalog: es },
  { code: 'fr', catalog: fr },
];

const flatten = (value: unknown, prefix = '', into = new Map<string, string>()): Map<string, string> => {
  if (typeof value === 'string') {
    into.set(prefix, value);
    return into;
  }
  if (value && typeof value === 'object') {
    for (const [key, child] of Object.entries(value)) {
      flatten(child, prefix ? `${prefix}.${key}` : key, into);
    }
  }
  return into;
};

const placeholders = (message: string): string[] =>
  [...message.matchAll(/\{\{\s*([-.\w]+)\s*\}\}/g)].map((match) => match[1]).sort();

const PLURAL_BASE_KEY = 'game.cardsInHand';

describe('translation catalogs', () => {
  const english = flatten(en);
  const englishKeys = [...english.keys()].sort();

  it('exposes the registry expected by the loaders', () => {
    expect(LOCALES.map((locale) => locale.code)).toEqual(['en', 'de', 'es', 'fr']);
    expect(DEFAULT_LOCALE).toBe('en');
    expect(isLocale('de')).toBe(true);
    expect(isLocale('pt')).toBe(false);
    expect(isLocale(undefined)).toBe(false);
    expect(localeLabel('fr')).toBe('Français');
  });

  it('has a complete, identically nested catalog for every locale', () => {
    for (const { code, catalog } of catalogs) {
      const keys = [...flatten(catalog).keys()].sort();
      expect({ locale: code, keys }).toEqual({ locale: code, keys: englishKeys });
    }
  });

  it('never ships an empty message', () => {
    for (const { code, catalog } of catalogs) {
      for (const [key, message] of flatten(catalog)) {
        expect({ locale: code, key, empty: message.trim().length === 0 }).toEqual({ locale: code, key, empty: false });
      }
    }
  });

  it('keeps interpolation placeholders identical across locales', () => {
    for (const { code, catalog } of catalogs.slice(1)) {
      for (const [key, message] of flatten(catalog)) {
        const source = english.get(key);
        expect({ locale: code, key, placeholders: placeholders(message) })
          .toEqual({ locale: code, key, placeholders: placeholders(source ?? '') });
      }
    }
  });

  it('provides every plural category required by the locale CLDR rules', () => {
    for (const { code, catalog } of catalogs) {
      const required = new Intl.PluralRules(code).resolvedOptions().pluralCategories;
      const keys = new Set(flatten(catalog).keys());
      for (const category of required) {
        expect({ locale: code, category, present: keys.has(`${PLURAL_BASE_KEY}_${category}`) })
          .toEqual({ locale: code, category, present: true });
      }
    }
  });

  it('resolves plural messages with the active locale rules', async () => {
    await changeLocale('de', { persist: false });
    expect(i18n.t('game.cardsInHand', { count: 1 })).toBe('1 Karte auf der Hand');
    expect(i18n.t('game.cardsInHand', { count: 4 })).toBe('4 Karten auf der Hand');

    await changeLocale('fr', { persist: false });
    expect(i18n.t('game.cardsInHand', { count: 1 })).toBe('1 carte en main');
    expect(i18n.t('game.cardsInHand', { count: 3 })).toBe('3 cartes en main');
    // French (and Spanish) resolve `many` for large cardinal counts, so `_many` must exist.
    expect(new Intl.PluralRules('fr').select(1_000_000)).toBe('many');
    expect(i18n.t('game.cardsInHand', { count: 1_000_000 })).toBe('1000000 cartes en main');

    await changeLocale('en', { persist: false });
    expect(i18n.t('game.cardsInHand', { count: 2 })).toBe('2 cards in hand');
  });
});
