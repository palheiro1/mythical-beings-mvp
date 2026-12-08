import { useId, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { LOCALES, type Locale } from '../i18n/locales/index.js';
import { changeLocale } from '../i18n/changeLocale.js';

/**
 * Shared accessible language selector: native radio inputs (normal keyboard
 * selection, visible focus) with endonym labels carrying their `lang` attribute.
 *
 * Choosing a locale lazily loads its catalog through `changeLocale`. The menu stays
 * open if the catalog cannot be loaded and shows a translated error instead. When the
 * switch succeeds, `onLocaleChanged` lets the owner close its dialog or dropdown.
 */
export default function LanguageMenu({ onLocaleChanged }: { onLocaleChanged?: (locale: Locale) => void }) {
  const { t, i18n } = useTranslation();
  const [loadFailed, setLoadFailed] = useState(false);
  const groupName = useId();
  const active = i18n.resolvedLanguage ?? 'en';
  const choose = (locale: Locale) => {
    if (locale === active) { onLocaleChanged?.(locale); return; }
    setLoadFailed(false);
    void changeLocale(locale).then(success => {
      if (success) onLocaleChanged?.(locale);
      else setLoadFailed(true);
    });
  };
  return <fieldset className="wd-language-menu">
    <legend>{t('language.selectLabel')}</legend>
    <p>{t('language.description')}</p>
    <div className="wd-language-options">
      {LOCALES.map(({ code, label }) => (
        <label key={code} className="wd-language-option">
          <input type="radio" name={groupName} value={code} checked={code === active} onChange={() => choose(code)} />
          <span lang={code}>{label}</span>
        </label>
      ))}
    </div>
    {loadFailed && <p className="wd-language-error" role="alert">{t('language.loadError')}</p>}
  </fieldset>;
}
