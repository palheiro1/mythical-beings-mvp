import { afterEach, describe, expect, it, vi } from 'vitest';
import { changeLocale, hasLocaleLoaded, loadLocaleCatalog } from '../../src/i18n/changeLocale.js';
import { i18n } from '../../src/i18n/i18n.js';
import { localeLoaders } from '../../src/i18n/locales/index.js';
import { LOCALE_PREFERENCES_KEY } from '../../src/i18n/preferences.js';
import fr from '../../src/i18n/locales/fr.js';

// Catalog loading behaviour, isolated in its own file so no earlier test has already
// populated the shared i18next resource store.
describe('locale catalog loading', () => {
  afterEach(() => {
    // Restore spies even when an assertion failed, so no mock leaks into the next test.
    vi.restoreAllMocks();
  });

  it('keeps the active language when the catalog fails to load', async () => {
    window.localStorage.clear();
    vi.spyOn(localeLoaders, 'de').mockImplementationOnce(
      () => Promise.reject(new Error('chunk unavailable')),
    );

    await expect(changeLocale('de')).resolves.toBe(false);
    expect(i18n.language).toBe('en');
    expect(i18n.t('common.close')).toBe('Close');
    expect(hasLocaleLoaded('de')).toBe(false);
    expect(window.localStorage.getItem(LOCALE_PREFERENCES_KEY)).toBeNull();

    // The failure must not poison the queue for later attempts.
    await expect(changeLocale('de', { persist: false })).resolves.toBe(true);
    expect(i18n.language).toBe('de');
    expect(i18n.t('common.close')).toBe('Schließen');
  });

  it('deduplicates concurrent loads of the same catalog', async () => {
    let release!: () => void;
    const gate = new Promise<void>((resolve) => { release = resolve; });
    const loader = vi.spyOn(localeLoaders, 'fr').mockImplementationOnce(
      () => gate.then(() => ({ default: fr })),
    );

    const first = loadLocaleCatalog('fr');
    const second = loadLocaleCatalog('fr');
    expect(loader).toHaveBeenCalledTimes(1);
    expect(hasLocaleLoaded('fr')).toBe(false);

    release();
    await expect(Promise.all([first, second])).resolves.toEqual([undefined, undefined]);
    expect(loader).toHaveBeenCalledTimes(1);
    expect(hasLocaleLoaded('fr')).toBe(true);
  });

  it('does not reload a catalog that is already in the store', async () => {
    // Load it for real first, so this test does not depend on a previous test's state.
    await changeLocale('fr', { persist: false });
    const loader = vi.spyOn(localeLoaders, 'fr');
    await loadLocaleCatalog('fr');
    await loadLocaleCatalog('en');
    expect(loader).not.toHaveBeenCalled();
  });
});
