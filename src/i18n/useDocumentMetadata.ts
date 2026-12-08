import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';

/**
 * Keeps `<html lang>`, `document.title` and the `<meta name="description">` tag in sync
 * with the active locale. Static HTML stays English so the initial document and social
 * crawlers keep a stable default; this effect updates the live document afterwards.
 *
 * Lives outside the component files so `react-refresh/only-export-components` stays happy.
 */
export const useDocumentMetadata = (): void => {
  const { t, i18n } = useTranslation();
  const resolvedLanguage = i18n.resolvedLanguage;

  useEffect(() => {
    const language = resolvedLanguage ?? i18n.language ?? 'en';
    document.documentElement.lang = language;
    document.title = t('meta.title');
    const description = document.querySelector('meta[name="description"]');
    if (description) description.setAttribute('content', t('meta.description'));
  }, [i18n, resolvedLanguage, t]);
};
