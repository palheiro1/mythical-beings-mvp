import type { TFunction } from 'i18next';
import { i18n } from '../i18n/i18n.js';

export function formatAddress(address: string | null | undefined, visibleChars = 4): string {
  if (!address) return '';
  if (address.length <= visibleChars * 2 + 2) return address;
  return `${address.slice(0, visibleChars + 2)}...${address.slice(-visibleChars)}`;
}

export function formatShortId(id: string | null | undefined, visibleChars = 6): string {
  if (!id) return '';
  if (id.length <= visibleChars * 2) return id;
  return `${id.slice(0, visibleChars)}...${id.slice(-visibleChars)}`;
}

export function getPlayerDisplayName({
  name,
  address,
  id,
  fallback,
  t = i18n.t.bind(i18n),
}: {
  name?: string | null;
  address?: string | null;
  id?: string | null;
  fallback: string;
  /** Injected from the React caller so the label follows the active language. */
  t?: TFunction;
}): string {
  return name || formatAddress(address) || (id ? t('common.playerShort', { id: formatShortId(id, 4) }) : fallback);
}
