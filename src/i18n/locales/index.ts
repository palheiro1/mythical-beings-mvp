import type { TranslationCatalog } from './en.js';

/**
 * Supported locales and their lazy catalog loaders.
 *
 * English is the source catalog and is bundled statically in `i18n.ts`. Every other
 * locale lives behind a dynamic `import()` so it becomes a separate JavaScript chunk
 * and never counts against the initial bundle budget.
 */
export const LOCALES = [
  { code: 'en', label: 'English' },
  { code: 'de', label: 'Deutsch' },
  { code: 'es', label: 'Español' },
  { code: 'fr', label: 'Français' },
] as const;

export type Locale = (typeof LOCALES)[number]['code'];

/** Locales that are not bundled with the app shell and must be loaded on demand. */
export type LazyLocale = Exclude<Locale, 'en'>;

export const DEFAULT_LOCALE: Locale = 'en';

export const isLocale = (value: unknown): value is Locale =>
  typeof value === 'string' && LOCALES.some((locale) => locale.code === value);

/** Endonym for a locale, e.g. `localeLabel('de') === 'Deutsch'`. */
export const localeLabel = (locale: Locale): string =>
  LOCALES.find((entry) => entry.code === locale)?.label ?? locale;

export const localeLoaders: Record<LazyLocale, () => Promise<{ default: TranslationCatalog }>> = {
  de: () => import('./de.js'),
  es: () => import('./es.js'),
  fr: () => import('./fr.js'),
};
