import { getDisplayCardById } from './cardCatalog.js';
import type { TFunction } from 'i18next';
import { i18n } from '../i18n/i18n.js';
import type { CompetitiveProjection } from '@mythicalb/wisdom-duel-engine';
import { cardAnchor, projectCues, type CueSource, type PresentationCue, type CueTarget } from '../game/presentation.js';
import { localizeCardName, localizeEngineMessage } from '../i18n/engineText.js';
import type { Creature, GameState, Knowledge } from '../game/types.js';

export interface CardPosition {
  card: Creature | Knowledge;
  anchor: string;
  zone: string;
}
export type MotionStep =
  | { kind: 'move'; from: CardPosition; to: CardPosition }
  | { kind: 'rotate'; from: CardPosition; to: CardPosition }
  | PresentationCue;

function positions(game: GameState) {
  const cards = new Map<string, CardPosition>();
  const add = (card: Creature | Knowledge, owner: string, zone: string) => {
    const anchor = cardAnchor(owner, card);
    cards.set(anchor, { card, anchor, zone });
  };
  game.market.forEach((card) => add(card, '', 'market'));
  game.knowledgeDeck.forEach((card) => add(card, '', 'deck'));
  game.discardPile.forEach((card) => add(card, '', 'discard'));
  game.players.forEach((player) => {
    player.hand.forEach((card) => add(card, player.id, `hand:${player.id}`));
    player.creatures.forEach((card) => add(card, player.id, `creature:${player.id}:${card.id}`));
    player.field.forEach((slot) => {
      if (slot.knowledge) add(slot.knowledge, player.id, `slot:${player.id}:${slot.creatureId}`);
    });
  });
  return cards;
}

/** Instance IDs distinguish identical cards. No log parsing or guessed attackers. */
export function trainingMotion(previous: GameState, current: GameState, showPendingChoice = true): MotionStep[] {
  if (previous.gameId !== current.gameId || previous === current) return [];
  if (current.presentationCues?.length) {
    if (previous.presentationCues === current.presentationCues) return [];
    return projectCues(current.presentationCues, current.players[0].id).filter(
      (cue) => showPendingChoice || cue.action !== 'choose',
    );
  }
  const before = positions(previous);
  const after = positions(current);
  const occupied = new Set([...after.values()].map((position) => position.zone));
  const moves: MotionStep[] = [];
  const rotations: MotionStep[] = [];
  const discards: MotionStep[] = [];
  for (const [id, to] of after) {
    const from = before.get(id);
    if (!from) continue;
    if (from.zone !== to.zone) {
      // A reshuffle is represented by the deck counter; don't fly the whole pile.
      if (to.zone === 'deck') continue;
      const replacement = from.zone.startsWith('slot:') && occupied.has(from.zone);
      if (
        !replacement &&
        from.zone.startsWith('slot:') &&
        to.zone === 'discard' &&
        (to.card.rotation ?? 0) > (from.card.rotation ?? 0)
      ) {
        rotations.push({ kind: 'rotate', from, to: { ...to, zone: from.zone } });
      }
      // Replacements depart alongside the incoming card; final rotations finish first.
      (to.zone === 'discard' && !replacement ? discards : moves).push({ kind: 'move', from, to });
    } else if (!['deck', 'discard'].includes(to.zone) && (from.card.rotation ?? 0) !== (to.card.rotation ?? 0)) {
      rotations.push({ kind: 'rotate', from, to });
    }
  }
  return [...moves, ...rotations, ...discards];
}

export type ArenaProjection = Pick<CompetitiveProjection, 'matchId' | 'stateVersion' | 'players' | 'events' | 'pendingEffect' | 'mode' | 'outcome' | 'clock' | 'turn' | 'decisionPlayerId' | 'currentPlayerId' | 'actionsTakenThisTurn' | 'actionsPerTurn' | 'phase' | 'market' | 'discardPile' | 'deckCount' | 'serverNow'>;
export type DuelView = GameState | ArenaProjection;
export const duelId = (game: DuelView) => ('gameId' in game ? game.gameId : game.matchId);

export function duelMotion(previous: DuelView, current: DuelView, showChoices: boolean): MotionStep[] {
  if (duelId(previous) !== duelId(current) || previous === current) return [];
  if ('gameId' in previous && 'gameId' in current) return trainingMotion(previous, current, showChoices);
  if ('events' in previous && 'events' in current) {
    return current.events
      .filter((event) => event.sequence > previous.stateVersion)
      .flatMap((event) => event.cues ?? []);
  }
  return [];
}

/** Cue labels and reasons render from the engine's structured companions:
 * card references resolve from the catalog by ID, generic labels from their message ID. */
function cueLabel(t: TFunction, source: CueSource | CueTarget): string {
  return source.cardId ? localizeCardName(t, source.cardId, source.label)
    : source.labelMessage ? localizeEngineMessage(t, source.labelMessage)
    : source.label;
}

function cueReason(t: TFunction, cue: PresentationCue): string | undefined {
  return cue.reasonMessage ? localizeEngineMessage(t, cue.reasonMessage) : cue.reason;
}

function describeTarget(target: CueTarget, t: TFunction) {
  const label = cueLabel(t, target);
  if (target.before === undefined || target.after === undefined) return label;
  if (target.unitKind === 'wisdom') {
    return `${label} · ${t('motion.wisdomChange', { before: target.before, after: target.after })}`;
  }
  return `${label} · ${target.before} → ${target.after}°`;
}

function zoneName(zone: string, viewer: string, t: TFunction) {
  if (zone.startsWith('slot:') || zone.startsWith('creature:')) {
    const [, owner, id] = zone.split(':');
    const side =
      viewer === 'spectator'
        ? owner === '0'
          ? t('motion.zone.player1')
          : t('motion.zone.player2')
        : owner === viewer
          ? t('motion.zone.your')
          : t('motion.zone.opposing');
    return `${side} ${getDisplayCardById(id)?.name ?? t('motion.zone.creature')}`;
  }
  if (viewer === 'spectator' && zone.startsWith('hand:')) {
    return zone === 'hand:0' ? t('motion.zone.player1Hand') : t('motion.zone.player2Hand');
  }
  if (zone.startsWith('hand:')) return zone === `hand:${viewer}` ? t('motion.zone.yourHand') : t('motion.zone.opponentsHand');
  return ({ market: t('motion.zone.market'), discard: t('motion.discards'), deck: t('motion.zone.deck') } as Record<string, string>)[zone] ?? '';
}

export function describeMotion(step: MotionStep, viewer?: string, t?: TFunction): string {
  if (!t) return describeMotion(step, viewer, i18n.t.bind(i18n));
  if (step.kind === 'move') {
    const zone =
      step.to.zone === 'market'
        ? t('motion.zone.theMarket')
        : step.to.zone === 'discard'
          ? t('motion.discards')
          : step.to.zone.startsWith('hand:')
            ? t('motion.zone.hand')
            : t('motion.zone.board');
    return `${step.to.card.name} → ${zone}`;
  }
  if (step.kind === 'rotate') return `${step.to.card.name} · ${step.to.card.rotation ?? 0}°`;
  const side =
    step.target.startsWith('power:') && viewer
      ? viewer === 'spectator'
        ? step.target === 'power:0'
          ? `${t('motion.zone.player1')} `
          : `${t('motion.zone.player2')} `
        : step.target === `power:${viewer}`
          ? `${t('motion.zone.your')} `
          : `${t('motion.zone.opponent')} `
      : '';
  const score =
    step.before === undefined || step.after === undefined
      ? ''
      : ` · ${Math.max(0, step.before)} → ${Math.max(0, step.after)}`;
  if (step.kind === 'combat') {
    const defenses = step.defense?.map((guard) => `${cueLabel(t, guard)} ${t('motion.defenseAmount', { amount: guard.amount ?? 0 })}`).join(' + ');
    const attack = `${cueLabel(t, step)} · ${t('motion.damage', { count: step.attack ?? (step.amount ?? 0) + (step.blocked ?? 0) })}`;
    const intercept = step.bypass
      ? t('motion.bypassesDefense', { label: step.provider ? cueLabel(t, step.provider) : cueLabel(t, step) })
      : step.blocked
        ? `${defenses ? defenses + ' · ' : ''}${t('motion.blocked', { count: step.blocked })}`
        : '';
    return [
      attack,
      intercept,
      step.amount ? `−${step.amount} ${side}${t('motion.power')}${score}` : `${t('motion.fullyBlocked')}${score}`,
    ]
      .filter(Boolean)
      .join(' → ');
  }
  if (step.kind === 'power') {
    const reason = step.triggeredBy
      ? ` (${cueLabel(t, step.triggeredBy)} ${step.triggerMessage ? localizeEngineMessage(t, step.triggerMessage) : t('motion.leftPlay')})`
      : '';
    return `${cueLabel(t, step)}${reason} → ${(step.amount ?? 0) < 0 ? '−' : '+'}${Math.abs(step.amount ?? 0)} ${side}${t('motion.power')}${score}`;
  }
  const targets = step.targets?.map((target) => describeTarget(target, t)).join(' / ') ?? '';
  const cards = step.targets?.map((target) => cueLabel(t, target)).join(', ') ?? '';
  const hand =
    viewer && step.targets?.[0]?.destination?.startsWith('hand:')
      ? zoneName(step.targets[0].destination, viewer, t)
      : t('motion.zone.hand');
  const label = cueLabel(t, step);
  const reason = cueReason(t, step);
  switch (step.action) {
    case 'draw':
      return `${reason ? label + ' · ' + reason + ' · ' : ''}${cards} · ${t('motion.zone.market')} → ${hand}`;
    case 'play':
      return `${label} → ${reason ?? t('motion.zone.board')} · ${t('motion.detail.play')}`;
    case 'discard':
      return `${label} · ${reason} → ${cards === label ? t('motion.discards') : cards + ' → ' + t('motion.discards')}`;
    case 'reverse':
      return `${label} ↶ ${targets}`;
    case 'rotate':
      return `${step.source === step.target ? '↷ ' + targets : label + ' ↷ ' + targets}${reason ? ' · ' + reason : ''}`;
    case 'status':
      return `${label} · ${reason} → ${targets}`;
    case 'choose':
      return `${label} · ${t('motion.detail.choose')} → ${cards}`;
    case 'skip':
      return `${label} · ${t('motion.optionalSkipped')}`;
    case 'bonus':
      return `${label} → ${t('motion.detail.bonus')}`;
    case 'available':
      return t('motion.actionAvailableTurn', { count: step.targets?.[0]?.amount ?? 0 });
    case 'free':
      return `${label} → ${cards} · ${t('motion.detail.free')}`;
    default:
      return label;
  }
}

export function describeBoardMotion(
  step: MotionStep,
  viewer: string,
  visible: (anchor: string) => boolean,
  preview?: string,
  shownTargets: readonly CueTarget[] = [],
  t?: TFunction,
) {
  const translate = t ?? i18n.t.bind(i18n);
  const description = preview ?? describeMotion(step, viewer, translate);
  if (step.kind === 'move' || step.kind === 'rotate') return description;
  const locations = new Set<string>();
  function locate(anchor: string, label: string, zone?: string) {
    if (!visible(anchor) && zone) {
      const location = zoneName(zone, viewer, translate);
      if (location && location !== label) locations.add(`${label} · ${location}`);
    }
  }
  locate(step.source, cueLabel(translate, step), step.sourceZone);
  const targets = preview === undefined ? [...(step.targets ?? []), ...(step.defense ?? [])] : shownTargets;
  for (const target of targets) locate(target.anchor, cueLabel(translate, target), target.zone);
  return locations.size ? `${description} (${[...locations].join(', ')})` : description;
}
