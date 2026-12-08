import { act, render, screen } from '@testing-library/react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { changeLocale, hasLocaleLoaded } from '../../src/i18n/changeLocale.js';
import { i18n } from '../../src/i18n/i18n.js';
import { localeLoaders } from '../../src/i18n/locales/index.js';
import de from '../../src/i18n/locales/de.js';
import es from '../../src/i18n/locales/es.js';

// Locale-switch behaviour that depends on an in-flight chunk lives in its own file so the
// module-level "already loaded" bookkeeping starts empty and the tests are order-free
// (Vitest gives each file a fresh module registry).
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

const deferred = () => {
  let release!: () => void;
  const promise = new Promise<void>((resolve) => { release = resolve; });
  return { promise, release };
};

describe('locale switch state', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  afterEach(() => {
    // Restore spies even when an assertion failed, so no mock leaks into the next test.
    vi.restoreAllMocks();
  });

  it('keeps the previous language and mounted state while the catalog loads', async () => {
    expect(hasLocaleLoaded('es')).toBe(false);
    const gate = deferred();
    const loader = vi.spyOn(localeLoaders, 'es').mockImplementationOnce(
      () => gate.promise.then(() => ({ default: es })),
    );

    render(<Counter />);
    act(() => { screen.getByRole('button', { name: 'increment' }).click(); });
    expect(screen.getByTestId('count').textContent).toBe('1');
    expect(screen.getByTestId('close').textContent).toBe('Close');

    let switching!: Promise<boolean>;
    await act(async () => {
      switching = changeLocale('es', { persist: false });
    });

    // Still English and still mounted while the chunk is in flight.
    expect(i18n.language).toBe('en');
    expect(screen.getByTestId('close').textContent).toBe('Close');
    expect(screen.getByTestId('count').textContent).toBe('1');

    gate.release();
    await act(async () => { await switching; });

    expect(i18n.language).toBe('es');
    expect(screen.getByTestId('close').textContent).toBe('Cerrar');
    expect(screen.getByTestId('count').textContent).toBe('1');
    expect(loader).toHaveBeenCalledTimes(1);
  });

  it('applies a no-fetch switch while a superseded catalog is still loading', async () => {
    await act(async () => { await changeLocale('es', { persist: false }); });
    expect(i18n.language).toBe('es');

    expect(hasLocaleLoaded('de')).toBe(false);
    const gate = deferred();
    vi.spyOn(localeLoaders, 'de').mockImplementationOnce(
      () => gate.promise.then(() => ({ default: de })),
    );

    let german!: Promise<boolean>;
    let english!: Promise<boolean>;
    await act(async () => {
      german = changeLocale('de', { persist: false });
      english = changeLocale('en', { persist: false });
      await english;
    });

    // English needs no chunk, so it must not wait for the German import to settle.
    await expect(english).resolves.toBe(true);
    expect(i18n.language).toBe('en');
    expect(i18n.t('common.close')).toBe('Close');

    gate.release();
    await act(async () => { await german; });

    // The superseded German request bails once its chunk arrives.
    await expect(german).resolves.toBe(false);
    expect(i18n.language).toBe('en');
    expect(i18n.t('common.close')).toBe('Close');
  });
});
