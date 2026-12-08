import { act, render, screen } from '@testing-library/react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { changeLocale, hasLocaleLoaded } from '../../src/i18n/changeLocale.js';
import { i18n } from '../../src/i18n/i18n.js';
import { LOCALE_PREFERENCES_KEY } from '../../src/i18n/preferences.js';

function Counter() {
  const { t } = useTranslation();
  const [count, setCount] = useState(0);
  return (
    <div>
      <span data-testid="close">{t('common.close')}</span>
      <span data-testid="count">{count}</span>
      <button type="button" onClick={() => setCount((value) => value + 1)}>increment</button>
    </div>
  );
}

describe('changeLocale', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  afterEach(() => {
    // Restore spies even when an assertion failed, so no mock leaks into the next test.
    vi.restoreAllMocks();
  });

  it('loads a lazy catalog and renders it into mounted components', async () => {
    expect(hasLocaleLoaded('de')).toBe(false);
    render(<Counter />);
    act(() => { screen.getByRole('button', { name: 'increment' }).click(); });
    expect(screen.getByTestId('close').textContent).toBe('Close');
    expect(screen.getByTestId('count').textContent).toBe('1');

    let changed = false;
    await act(async () => {
      changed = await changeLocale('de');
    });

    expect(changed).toBe(true);
    expect(i18n.language).toBe('de');
    expect(hasLocaleLoaded('de')).toBe(true);
    expect(i18n.t('common.close')).toBe('Schließen');
    expect(window.localStorage.getItem(LOCALE_PREFERENCES_KEY)).toBe('de');
    // Re-rendered in place: local component state survived the language switch.
    expect(screen.getByTestId('close').textContent).toBe('Schließen');
    expect(screen.getByTestId('count').textContent).toBe('1');
  });

  it('does not persist a startup preference when persistence is disabled', async () => {
    let changed = false;
    await act(async () => {
      changed = await changeLocale('fr', { persist: false });
    });

    expect(changed).toBe(true);
    expect(i18n.t('common.close')).toBe('Fermer');
    expect(window.localStorage.getItem(LOCALE_PREFERENCES_KEY)).toBeNull();
  });

  it('settles rapid changes on the last requested locale', async () => {
    let first!: Promise<boolean>;
    let second!: Promise<boolean>;
    await act(async () => {
      first = changeLocale('es', { persist: false });
      second = changeLocale('en', { persist: false });
      await Promise.all([first, second]);
    });

    await expect(first).resolves.toBe(false);
    await expect(second).resolves.toBe(true);
    expect(i18n.language).toBe('en');
    expect(i18n.t('common.close')).toBe('Close');
  });
});
