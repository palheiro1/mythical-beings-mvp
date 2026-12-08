import { createWisdomDuelClient } from '@mythicalb/sdk/wisdom-duel';
import { FunctionRegion, type SupabaseClient } from '@supabase/supabase-js';
import type { Database } from '@mythicalb/sdk';
import type { WisdomWalletConfig } from '@mythicalb/sdk/wisdom-duel-wallet';
import { i18n } from '../i18n/i18n.js';
import { mythical } from './mythicalClient.js';
import {
  CARDS_CONTRACT,
  GEM_CONTRACT,
  POLYGON_CHAIN_ID,
  POLYGON_RPC_URL,
  getPolygonProvider,
} from '../config/playhub.js';

export const competitive = createWisdomDuelClient(mythical.supabase, { region: FunctionRegion.EuWest1 });
export interface OpenDuel {
  match_id: string;
  expires_at: string;
  turn_seconds?: number;
}

// The deployed lobby adds two RPCs to the schema in the vendored SDK.
type LobbyDatabase = Database & { public: { Functions: {
  wisdom_duel_room_times: { Args: { p_match_id?: string; p_private?: boolean }; Returns: OpenDuel[] };
  wisdom_duel_publish_room: { Args: { p_match_id: string }; Returns: undefined };
} } };
const lobbyClient = mythical.supabase as SupabaseClient<LobbyDatabase>;

export const OPEN_DUELS_PER_PAGE = 12;

export async function openDuels(matchId?: string, offset = 0, privateInvitation = false): Promise<OpenDuel[]> {
  const { data, error } = await lobbyClient.rpc('wisdom_duel_room_times', matchId ? { p_match_id: matchId, p_private: privateInvitation } : {})
    .order('expires_at').order('match_id').range(offset, offset + OPEN_DUELS_PER_PAGE);
  if (error) throw error;
  return data ?? [];
}

export async function publishDuel(matchId: string): Promise<void> {
  const { error } = await lobbyClient.rpc('wisdom_duel_publish_room', { p_match_id: matchId });
  if (error) throw error;
}
export type {
  WisdomMatchView,
  WisdomMatchResponse,
  WisdomQueueState,
  WisdomSeason,
  WisdomLeagueResponse,
} from '@mythicalb/sdk/wisdom-duel';
export interface WisdomChallengeResponse {
  periods: Array<{
    id: string;
    name: string;
    startsAt: string;
    endsAt: string;
    queueClosesAt: string;
    admissionOpen: boolean;
  }>;
  periodId: string | null;
  standings: Array<{ position: number; playerName: string; rating: string; games: number; isMe: boolean }>;
  myResults: Array<{ matchId: string; finishedAt: string; outcome: 'win' | 'loss' | 'draw'; ranked: boolean }>;
}

export function challengeStandings(challengeId?: string, offset = 0) {
  return competitive.invoke<WisdomChallengeResponse>('league', { action: 'challenge_list', challengeId, offset });
}

export const HARDCORE_CONFIGURED = /^0x(?!0{40}$)[a-f0-9]{40}$/i.test(import.meta.env.VITE_WISDOM_DUEL_HARDCORE_ESCROW_ADDRESS ?? '');
export function competitiveWalletConfig(requireEscrow = true, cardOnly = false): WisdomWalletConfig {
  const escrow = String((cardOnly ? import.meta.env.VITE_WISDOM_DUEL_HARDCORE_ESCROW_ADDRESS : import.meta.env.VITE_WISDOM_DUEL_ESCROW_V2_ADDRESS) ?? '').trim()
    || (requireEscrow ? '' : '0x0000000000000000000000000000000000000000');
  if (!/^0x[0-9a-f]{40}$/i.test(escrow) || !POLYGON_RPC_URL)
    throw new Error('The competitive wallet connection is not configured yet.');
  return {
    cardOnly,
    provider: getPolygonProvider() as unknown as WisdomWalletConfig['provider'],
    rpcUrl: POLYGON_RPC_URL,
    chainId: POLYGON_CHAIN_ID,
    escrowAddress: escrow as `0x${string}`,
    gemAddress: GEM_CONTRACT as `0x${string}`,
    cardsAddress: CARDS_CONTRACT as `0x${string}`,
  };
}
/** Known backend/SDK failure codes plus the GEM input codes thrown by `parseGem`. */
export const COMPETITIVE_ERROR_CODES = [
  'admission_closed',
  'challenge_unavailable',
  'season_unavailable',
  'queue_cooldown',
  'already_active',
  'room_unavailable',
  'persistent_account_required',
  'selection_immutable',
  'selection_unavailable',
  'rule_violation',
  'suspended',
  'version_conflict',
  'five_creatures_required',
  'insufficient_gem',
  'verified_wallet_required',
  'both_selections_required',
  'finality_unavailable',
  'admin_required',
  'review_incomplete',
  'transaction_submitted',
  'wallet_changed',
  'wrong_chain',
  'authorization_expired',
  'insufficient_distinct_creatures',
  'ownership_required',
  'ownership_unavailable',
  'three_creatures_required',
  'hardcore_unavailable',
  'connection_failed',
  'match_not_playable',
  'distribution_locked',
  'review_window_closed',
  'gem_invalid_amount',
  'gem_fraction_too_long',
  /** Client-side: the casual-lobby join form needs a room code. */
  'invitation_required',
] as const;

export type CompetitiveErrorCode = (typeof COMPETITIVE_ERROR_CODES)[number] | 'unexpected';

const COMPETITIVE_ERROR_KEYS = {
  admission_closed: 'errors.admissionClosed',
  challenge_unavailable: 'errors.challengeUnavailable',
  season_unavailable: 'errors.seasonUnavailable',
  queue_cooldown: 'errors.queueCooldown',
  already_active: 'errors.alreadyActive',
  room_unavailable: 'errors.roomUnavailable',
  persistent_account_required: 'errors.persistentAccountRequired',
  selection_immutable: 'errors.selectionImmutable',
  selection_unavailable: 'errors.selectionUnavailable',
  rule_violation: 'errors.ruleViolation',
  suspended: 'errors.suspended',
  version_conflict: 'errors.versionConflict',
  five_creatures_required: 'errors.fiveCreaturesRequired',
  insufficient_gem: 'errors.insufficientGem',
  verified_wallet_required: 'errors.verifiedWalletRequired',
  both_selections_required: 'errors.bothSelectionsRequired',
  finality_unavailable: 'errors.finalityUnavailable',
  admin_required: 'errors.adminRequired',
  review_incomplete: 'errors.reviewIncomplete',
  transaction_submitted: 'errors.transactionSubmitted',
  wallet_changed: 'errors.walletChanged',
  wrong_chain: 'errors.wrongChain',
  authorization_expired: 'errors.authorizationExpired',
  insufficient_distinct_creatures: 'errors.insufficientDistinctCreatures',
  ownership_required: 'errors.ownershipRequired',
  ownership_unavailable: 'errors.ownershipUnavailable',
  three_creatures_required: 'errors.threeCreaturesRequired',
  hardcore_unavailable: 'errors.hardcoreUnavailable',
  connection_failed: 'errors.connectionFailed',
  match_not_playable: 'errors.matchNotPlayable',
  distribution_locked: 'errors.distributionLocked',
  review_window_closed: 'errors.reviewWindowClosed',
  gem_invalid_amount: 'errors.gemInvalidAmount',
  gem_fraction_too_long: 'errors.gemFractionTooLong',
  invitation_required: 'errors.invitationRequired',
} as const satisfies Record<Exclude<CompetitiveErrorCode, 'unexpected'>, `errors.${string}`>;

export type CompetitiveErrorKey = 'errors.unexpected' | {
  [K in keyof typeof COMPETITIVE_ERROR_KEYS]: typeof COMPETITIVE_ERROR_KEYS[K];
}[keyof typeof COMPETITIVE_ERROR_KEYS];

/**
 * Maps a thrown backend/SDK error to a stable error code. Unknown failures become the
 * generic `unexpected` code; the original error is kept as a console diagnostic, never
 * surfaced to the user untranslated.
 */
export function competitiveErrorCode(error: unknown): CompetitiveErrorCode {
  const code = error && typeof error === 'object' && 'code' in error ? String(error.code) : '';
  if ((COMPETITIVE_ERROR_CODES as readonly string[]).includes(code)) return code as Exclude<CompetitiveErrorCode, 'unexpected'>;
  if (error instanceof Error) console.warn('[competitive] Unmapped error; showing the generic message.', error);
  return 'unexpected';
}

/** Message key for a competitive error code, resolved by the UI with its own `t`. */
export function competitiveErrorKey(code: CompetitiveErrorCode): CompetitiveErrorKey {
  return code === 'unexpected' ? 'errors.unexpected' : COMPETITIVE_ERROR_KEYS[code];
}
export const localDate = (value: string, locale = i18n.resolvedLanguage ?? 'en'): string =>
  new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(value));
/**
 * Formats an atomic GEM amount for display using the active locale's grouping and
 * decimal separators; the fraction digits are kept verbatim (no rounding).
 */
export function formatGem(atomic: string, decimals = 18): string {
  const numberFormat = new Intl.NumberFormat(i18n.resolvedLanguage ?? 'en');
  const decimal = numberFormat.formatToParts(1.1).find(part => part.type === 'decimal')?.value ?? '.';
  const amount = BigInt(atomic);
  const scale = 10n ** BigInt(decimals);
  const fraction = (amount % scale).toString().padStart(decimals, '0').replace(/0+$/, '');
  const whole = numberFormat.format(amount / scale);
  return fraction ? `${whole}${decimal}${fraction}` : whole;
}

export type GemParseErrorCode = 'gem_invalid_amount' | 'gem_fraction_too_long';
/** GEM input validation failures carry a stable code; forms translate it at the boundary. */
export class GemParseError extends Error {
  readonly code: GemParseErrorCode;
  constructor(code: GemParseErrorCode) {
    super(code === 'gem_fraction_too_long' ? 'The amount has too many decimal places.' : 'Enter a positive GEM amount.');
    this.name = 'GemParseError';
    this.code = code;
  }
}
export function parseGem(input: string, decimals = 18): string {
  const normalized = input.trim().replace(',', '.');
  if (!/^\d+(\.\d+)?$/.test(normalized)) throw new GemParseError('gem_invalid_amount');
  const [whole, fraction = ''] = normalized.split('.');
  if (fraction.length > decimals) throw new GemParseError('gem_fraction_too_long');
  const value = BigInt(whole) * 10n ** BigInt(decimals) + BigInt((fraction || '0').padEnd(decimals, '0'));
  if (value <= 0n) throw new GemParseError('gem_invalid_amount');
  return value.toString();
}
