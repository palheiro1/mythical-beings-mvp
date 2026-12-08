import { act, renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import { changeLocale } from '../../src/i18n/changeLocale.js';
import { useDocumentMetadata } from '../../src/i18n/useDocumentMetadata.js';

const readDescription = () => document.querySelector('meta[name="description"]')?.getAttribute('content');

describe('document metadata', () => {
  beforeEach(() => {
    document.head.innerHTML = '<meta name="description" content="Learn the card game against the bot or invite a friend to a free private duel." />';
    window.localStorage.clear();
  });

  it('mirrors the active locale into html lang, title and description', async () => {
    renderHook(() => useDocumentMetadata());
    expect(document.documentElement.lang).toBe('en');
    expect(document.title).toBe('Wisdom Duel — Play solo or challenge a friend');
    expect(readDescription()).toBe('Learn the card game against the bot or invite a friend to a free private duel.');

    await act(async () => { await changeLocale('de'); });
    expect(document.documentElement.lang).toBe('de');
    expect(document.title).toBe('Wisdom Duel — Allein spielen oder Freunde herausfordern');
    expect(readDescription()).toBe('Lerne das Kartenspiel gegen den Bot oder lade eine Freundin oder einen Freund zu einem kostenlosen privaten Duell ein.');

    await act(async () => { await changeLocale('es'); });
    expect(document.documentElement.lang).toBe('es');
    expect(document.title).toBe('Wisdom Duel — Juega en solitario o desafía a un amigo');

    await act(async () => { await changeLocale('en'); });
    expect(document.documentElement.lang).toBe('en');
    expect(document.title).toBe('Wisdom Duel — Play solo or challenge a friend');
  });
});
