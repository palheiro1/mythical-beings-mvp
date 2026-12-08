import type { TFunction } from 'i18next';
import type { EngineMessage } from '@mythicalb/wisdom-duel-engine/messages';
import en from './locales/en.js';

/**
 * Localization boundary for engine-owned text.
 *
 * The engine emits user-facing text as structured messages: a stable message ID
 * (`engine.error.*`, `engine.pending.*`, `engine.log.*`, `engine.cue.*`) plus
 * scalar parameters, with cards carried by catalog ID. This module renders those
 * IDs through the `engine.*` catalog keys at display time:
 *
 * - `localizeEngineMessage` translates a message ID and interpolates its params.
 *   Card-reference params (`creatureId`, `knowledgeId`, …) and any string param
 *   that is a card ID are interpolated as localized card names; player IDs
 *   resolve through the optional player-label map; every other param passes
 *   through as-is. The log-specific wrapper is `localizeLogMessage`.
 * - `localizeLogMessage` renders one match-log entry from its structured
 *   `logMessages` element. The English `log` string is only a pass-through for
 *   entries that carry no structured message (pre-migration snapshots); it is
 *   never matched or parsed.
 * - `localizeCardName` / `localizeCardText` translate engine card IDs and fall
 *   back to the engine-provided value for unknown IDs.
 * - `localizePendingPrompt` renders `pendingEffect.promptMessage`. The English
 *   `prompt` field is only a pass-through for pre-migration snapshots that carry
 *   no structured message; it is never matched or parsed.
 *
 * The catalog never matches English engine strings. An unknown message ID falls
 * back to the engine's own English rendering of that ID.
 */

type LocalizableCardId = keyof typeof en.cardNames;
const NAME_IDS = new Set<string>(Object.keys(en.cardNames) as LocalizableCardId[]);
const TEXT_IDS = new Set<string>(Object.keys(en.cardText) as LocalizableCardId[]);

const localizeBySection = (
  t: TFunction,
  ids: Set<string>,
  section: 'cardNames' | 'cardText',
  id: string,
  fallback: string,
): string => {
  if (!ids.has(id)) return fallback;
  return t(`${section}.${id}` as `${typeof section}.${LocalizableCardId}`);
};

/** Translates an engine card ID, falling back to the engine-provided name. */
export function localizeCardName(t: TFunction, id: string, fallback: string): string {
  return localizeBySection(t, NAME_IDS, 'cardNames', id, fallback);
}

/** Translates an engine card's rules text, falling back to the engine-provided text. */
export function localizeCardText(t: TFunction, id: string, fallback: string): string {
  return localizeBySection(t, TEXT_IDS, 'cardText', id, fallback);
}

/** Flattened key paths of a catalog section, e.g. `cue` yields `reason.forced_discard`. */
type SectionKeys<T, P extends string = ''> = T extends string ? P
  : { [K in keyof T & string]: SectionKeys<T[K], P extends '' ? K : `${P}.${K}`> }[keyof T & string];

/** Catalog sections that translate engine message IDs, keyed by the ID's path after `engine.`. */
type EngineMessageCatalog = Pick<(typeof en)['engine'], 'error' | 'pending' | 'cue' | 'log'>;

/**
 * Message IDs this catalog translates; any other ID renders as the raw ID.
 * `error`/`pending` are flat sections; `cue` nests its `reason.*` keys like the IDs do.
 */
type LocalizedEngineMessageId = {
  [Section in keyof EngineMessageCatalog & string]:
    `engine.${Section}.${SectionKeys<EngineMessageCatalog[Section]>}`;
}[keyof EngineMessageCatalog & string];

/** Engine parameter names whose values are catalog card IDs (never display names). */
const CARD_REFERENCE_PARAMS = new Set(['creatureId', 'knowledgeId', 'cardId', 'replacedId']);

const isLocalized = (id: string): id is LocalizedEngineMessageId => {
  if (!id.startsWith('engine.')) return false;
  const parts = id.split('.').slice(1);
  if (parts.length < 2) return false;
  let node: unknown = en.engine;
  for (const part of parts) {
    if (!node || typeof node !== 'object' || !(part in (node as Record<string, unknown>))) return false;
    node = (node as Record<string, unknown>)[part];
  }
  return typeof node === 'string';
};

/** Map of engine player IDs to display labels (viewer/bot names, seat labels). */
export type LogPlayerLabels = Record<string, string>;

/**
 * Interpolation values for a message: player IDs resolve through the optional
 * label map, card references and any string value that is a card ID become
 * localized names, and everything else passes through verbatim. Machine codes
 * (`commandType`, `choiceKind`, …) stay locale-neutral codes, never English prose.
 */
const messageParams = (
  t: TFunction,
  message: EngineMessage,
  playerLabels?: LogPlayerLabels,
): Record<string, string | number | boolean | null> => {
  const params: Record<string, string | number | boolean | null> = {};
  for (const [key, value] of Object.entries(message.params ?? {})) {
    if (key === 'reasonId' && typeof value === 'string') {
      // A nested engine error ID renders as its own localized message.
      params[key] = isLocalized(value)
        ? localizeEngineMessage(t, { id: value as EngineMessage['id'] })
        : value;
    } else if (key === 'discardedIds' && typeof value === 'string') {
      // Comma-joined card ID list from the engine; each entry localizes alone.
      params[key] = value.split(',').map((id) => localizeCardName(t, id.trim(), id.trim())).join(', ');
    } else if (typeof value === 'string') {
      params[key] = playerLabels && value in playerLabels
        ? playerLabels[value]
        : CARD_REFERENCE_PARAMS.has(key) || NAME_IDS.has(value)
          ? localizeCardName(t, value, value)
          : value;
    } else {
      params[key] = value;
    }
  }
  return params;
};

/**
 * Translates a structured engine message. Unknown IDs (an engine newer than this
 * catalog) render as the raw ID: the app is pinned to a known engine, so this only
 * occurs on a mis-deployed pairing and is diagnosable rather than mistranslated.
 */
export function localizeEngineMessage(
  t: TFunction,
  message: EngineMessage,
  playerLabels?: LogPlayerLabels,
): string {
  if (!isLocalized(message.id)) return message.id;
  // The params object is derived from the engine message at runtime, so it cannot be
  // narrowed to the per-key interpolation shape i18next infers from the catalog.
  const translate = t as unknown as (key: LocalizedEngineMessageId, params: Record<string, string | number | boolean | null>) => string;
  return translate(message.id, messageParams(t, message, playerLabels));
}

/**
 * Renders one match-log entry from its structured `logMessages` element.
 * Player-reference params resolve to the labels render sites supply ("You",
 * "Bot", seat or profile labels); card references resolve from the catalog.
 */
export function localizeLogMessage(
  t: TFunction,
  message: EngineMessage,
  playerLabels: LogPlayerLabels = {},
): string {
  return localizeEngineMessage(t, message, playerLabels);
}

/** Minimal prompt source: the engine's `PendingEffect` and its competitive projection. */
export type PendingPromptSource = {
  /** English compat text; only used when `promptMessage` is absent (pre-migration snapshot). */
  prompt: string;
  promptMessage?: EngineMessage;
};

/** Renders a pending-effect prompt from its structured message. */
export function localizePendingPrompt(t: TFunction, pending: PendingPromptSource): string {
  return pending.promptMessage ? localizeEngineMessage(t, pending.promptMessage) : pending.prompt;
}

/**
 * Catalog ID of the card that opened a pending effect (the `creatureId`/`knowledgeId`
 * of its prompt message), or `undefined` when the prompt names no card.
 */
export function pendingPromptSourceId(pending: PendingPromptSource): string | undefined {
  const params = pending.promptMessage?.params;
  const source = params?.creatureId ?? params?.knowledgeId;
  return typeof source === 'string' ? source : undefined;
}

/** Display name of the card that opened a pending effect, or `undefined`. */
export function localizePendingPromptSource(t: TFunction, pending: PendingPromptSource): string | undefined {
  const id = pendingPromptSourceId(pending);
  return id ? localizeCardName(t, id, id) : undefined;
}

/** A projected or state-level pending choice; only card-backed choices carry a catalog `cardId`. */
export type PendingChoiceSource = { label: string; cardId?: string };

/**
 * Display label for a pending-effect choice. Card-backed choices resolve from the
 * catalog by `cardId`; concealed choices ("Hidden card N") and choices without a
 * catalog ID keep the engine-provided label.
 */
export function localizePendingChoice(t: TFunction, choice: PendingChoiceSource): string {
  return choice.cardId ? localizeCardName(t, choice.cardId, choice.label) : choice.label;
}
