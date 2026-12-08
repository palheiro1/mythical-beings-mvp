import type { en } from './locales/en.js';

/**
 * Type augmentation for i18next.
 *
 * `resources.translation` is the English catalog, so `t('common.close')` is
 * compile-time checked and interpolation values (`{ count }`) are inferred from the
 * message text. `strictInterpolationChecks` keeps messages with `{{variables}}`
 * from being called without their values.
 */
declare module 'i18next' {
  interface CustomTypeOptions {
    defaultNS: 'translation';
    keySeparator: '.';
    returnNull: false;
    resources: {
      translation: typeof en;
    };
  }
}
