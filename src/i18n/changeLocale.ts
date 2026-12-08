import { reportError } from '../utils/telemetry.js';
import { i18n } from './i18n.js';
import { DEFAULT_LOCALE, localeLoaders, type LazyLocale, type Locale } from './locales/index.js';
import { persistLocale } from './preferences.js';

/** Locales whose catalog is already in the i18next resource store. */
const loaded = new Set<Locale>([DEFAULT_LOCALE]);

/** In-flight catalog imports, so concurrent requests for one locale share a chunk fetch. */
const pendingLoads = new Map<LazyLocale, Promise<void>>();

const isLazyLocale = (locale: Locale): locale is LazyLocale => locale !== DEFAULT_LOCALE;

/**
 * Loads a non-English catalog into the shared instance. English is bundled, so it is
 * always available. Safe to call repeatedly: each locale is fetched at most once.
 */
export const loadLocaleCatalog = (locale: Locale): Promise<void> => {
  if (!isLazyLocale(locale) || loaded.has(locale)) return Promise.resolve();
  const existing = pendingLoads.get(locale);
  if (existing) return existing;

  const request = localeLoaders[locale]()
    .then((module) => {
      i18n.addResourceBundle(locale, 'translation', module.default, true, true);
      loaded.add(locale);
    })
    .finally(() => {
      pendingLoads.delete(locale);
    });
  pendingLoads.set(locale, request);
  return request;
};

/** `true` when the locale's catalog is already loaded and usable. */
export const hasLocaleLoaded = (locale: Locale): boolean => loaded.has(locale);

export interface ChangeLocaleOptions {
  /** Persist the choice in local storage once the switch succeeds. Defaults to `true`. */
  persist?: boolean;
}

let requestId = 0;
let queue: Promise<unknown> = Promise.resolve();

/** `true` when the locale still needs a catalog fetch before it can be activated. */
const needsCatalog = (locale: Locale): boolean => isLazyLocale(locale) && !loaded.has(locale);

/** Loads what the locale needs, switches to it and persists the choice. */
const applyLocale = async (locale: Locale, id: number, persist: boolean): Promise<boolean> => {
  if (id !== requestId) return false; // A newer request superseded this one before it ran.
  try {
    await loadLocaleCatalog(locale);
  } catch (error) {
    // Never leave a broken catalog URL invisible: the console warning is stripped from
    // the production bundle, telemetry keeps the failure reportable there.
    console.warn(`[i18n] Failed to load the "${locale}" locale catalog.`, error);
    reportError(error, { source: 'i18n.changeLocale', locale });
    return false;
  }
  if (id !== requestId) return false; // Superseded while the chunk was loading.
  await i18n.changeLanguage(locale);
  if (id !== requestId) return false; // Superseded while changing; the newer request runs next.
  if (persist) persistLocale(locale);
  return true;
};

/**
 * Switches the interface language.
 *
 * - Non-English catalogs are imported lazily; the previous language stays active until
 *   the new catalog is available, so nothing unmounts or flashes empty.
 * - Requests that need a catalog fetch are serialized and only the newest one is applied,
 *   so rapid changes always settle on the last requested locale.
 * - A request that needs no fetch (English, or an already loaded locale) is applied
 *   immediately instead of waiting behind a superseded in-flight import, so returning to
 *   English never queues behind a slow chunk that is about to be discarded.
 * - The choice is persisted only after a successful load and language change.
 *
 * Resolves to `true` when this call left the requested locale active.
 */
export const changeLocale = (locale: Locale, options: ChangeLocaleOptions = {}): Promise<boolean> => {
  const { persist = true } = options;
  const id = ++requestId;

  if (!needsCatalog(locale)) return applyLocale(locale, id, persist);

  const run = queue.then(() => applyLocale(locale, id, persist));

  // Do not let one failed switch reject the next queued request.
  queue = run.catch(() => undefined);
  return run;
};
