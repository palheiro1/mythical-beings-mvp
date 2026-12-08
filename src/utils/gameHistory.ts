import type { TFunction } from 'i18next';
import type { EngineMessage } from '@mythicalb/wisdom-duel-engine/messages';
import { localizeLogMessage, type LogPlayerLabels } from '../i18n/engineText.js';
import type { PublicMatchEvent } from '@mythicalb/wisdom-duel-engine/competitive';

/** Match event types → message keys, resolved at render time with the caller's `t`. */
const matchEventKeys = {
  draw_knowledge: 'history.drawKnowledge',
  rotate_creature: 'history.rotateCreature',
  summon_knowledge: 'history.summonKnowledge',
  rotate_knowledge: 'history.rotateKnowledge',
  resolve_pending_effect: 'history.resolveEffect',
  end_turn: 'history.endTurn',
  resign: 'history.resign',
  reconnect_window: 'history.reconnectWindow',
  turn_timeout: 'history.turnTimeout',
  timeout: 'history.timeout',
  suspend: 'history.suspend',
  resume: 'history.resume',
} as const satisfies Record<PublicMatchEvent['type'], string>;

export const formatMatchEvent = (type: PublicMatchEvent['type'] | undefined, t: TFunction): string =>
  type ? t(matchEventKeys[type]) : t('history.start');

/**
 * App-owned tokens the client appends to the engine-owned `GameState.log`
 * (the engine log itself only carries engine entries). These are translated at
 * render time so they follow the active language.
 */
const logTokens = {
  '@training.resigned': 'training.concededPractice',
} as const;

/**
 * Renders one match-log entry. The structured `logMessages` entry (index-aligned
 * with the English compat `log` array) renders from its message ID with player
 * IDs resolved to localized labels and card IDs to catalog names. The English
 * compat string is a pass-through fallback only for entries without a structured
 * message (pre-migration snapshots); it is never matched, parsed or rewritten.
 */
export const formatLogEntry = (
  compatText: string,
  message: EngineMessage | undefined,
  playerLabels: LogPlayerLabels = {},
  t?: TFunction,
): string => {
  if (message && t) return localizeLogMessage(t, message, playerLabels);
  const token = (logTokens as Record<string, 'training.concededPractice'>)[compatText];
  if (token && t) return t(token);
  return compatText;
};
