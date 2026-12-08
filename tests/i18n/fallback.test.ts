import { describe, expect, it } from 'vitest';
import { i18n } from '../../src/i18n/i18n.js';

// This file deliberately never loads a lazy catalog, so it can assert English fallback
// for a supported locale whose bundle is not present.
describe('english fallback', () => {
  it('configures English as the fallback language', () => {
    expect(i18n.options.fallbackLng).toEqual(['en']);
    expect(i18n.options.defaultNS).toBe('translation');
    expect(i18n.options.keySeparator).toBe('.');
    expect(i18n.options.returnNull).toBe(false);
    expect(i18n.options.interpolation?.escapeValue).toBe(false);
  });

  it('falls back to English when a supported locale has no bundle yet', () => {
    expect(i18n.hasResourceBundle('de', 'translation')).toBe(false);
    expect(i18n.t('common.close', { lng: 'de' })).toBe('Close');
    expect(i18n.t('common.skipToContent', { lng: 'de' })).toBe('Skip to main content');
    expect(i18n.t('game.cardsInHand', { count: 2, lng: 'de' })).toBe('2 cards in hand');
  });

  it('falls back per key when a loaded locale bundle is incomplete', () => {
    // A partial bundle exercises the same lookup path a stale or incomplete catalog uses:
    // present keys resolve from the locale, missing keys come from English.
    i18n.addResourceBundle('es', 'translation', { common: { close: 'Cerrar' } }, false, false);
    try {
      expect(i18n.hasResourceBundle('es', 'translation')).toBe(true);
      expect(i18n.t('common.close', { lng: 'es' })).toBe('Cerrar');
      expect(i18n.t('common.skipToContent', { lng: 'es' })).toBe('Skip to main content');
      expect(i18n.t('game.cardsInHand', { count: 3, lng: 'es' })).toBe('3 cards in hand');
    } finally {
      i18n.removeResourceBundle('es', 'translation');
    }
  });

  it('renders English before any locale switch', () => {
    expect(i18n.resolvedLanguage).toBe('en');
    expect(i18n.t('meta.title')).toBe('Wisdom Duel — Play solo or challenge a friend');
  });
});
