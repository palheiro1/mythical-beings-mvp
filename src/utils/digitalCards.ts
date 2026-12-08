import { FIRE_MAX_WISDOM_REQUIREMENT } from '@mythicalb/wisdom-duel-engine/catalog';
import type { TFunction } from 'i18next';
import { i18n } from '../i18n/i18n.js';
import { localizeCardText } from '../i18n/engineText.js';
import { getDisplayCardById, type DisplayCard } from './cardCatalog.js';
import type { Knowledge } from '../game/types.js';

export type { DisplayCard } from './cardCatalog.js';
export type CycleKind = 'wisdom' | 'damage' | 'defense' | 'power' | 'rotate' | 'reverse' | 'block' | 'limit' | 'effect';
export interface CardCycleStep { value: number | string; kind: CycleKind; label: string }

export const isKnowledgeCard = (card: DisplayCard): card is Knowledge => 'cost' in card && 'effect' in card;
export const normalizeCardRotation = (rotation: number) => ((rotation % 360) + 360) % 360;

/**
 * Presentation helpers accept the caller's `t` so labels follow the active language.
 * The shared i18next instance is only a fallback for genuinely non-React callers
 * (module-level data); React components must always inject their own `t`.
 */
export function getCardCycle(card: DisplayCard, t: TFunction = i18n.t.bind(i18n)): CardCycleStep[] {
  if (!isKnowledgeCard(card)) {
    return (card.wisdomCycle?.length ? card.wisdomCycle : [card.baseWisdom ?? 0]).map(value => ({ value, kind: 'wisdom', label: t('cards.wisdom', { value }) }));
  }
  const steps = Math.max(1, card.maxRotations ?? card.valueCycle?.length ?? 4);
  return Array.from({ length: steps }, (_, index): CardCycleStep => {
    if (card.id === 'aerial5') return { value: 1, kind: 'reverse', label: t('cards.aerial5') };
    const value = card.valueCycle?.[index];
    if (typeof value === 'number') {
      const kind = value < 0 ? 'defense' : 'damage';
      return { value: Math.abs(value), kind, label: t(value < 0 ? 'cards.defense' : 'cards.damage', { value: Math.abs(value) }) };
    }
    if (card.id === 'aerial2') return { value: index + 1, kind: 'power', label: t('cards.aerial2', { value: index + 1 }) };
    if (card.id === 'aquatic1') return { value: 1, kind: 'rotate', label: t('cards.aquatic1') };
    if (card.id === 'aquatic3') return { value: '—', kind: 'block', label: t('cards.aquatic3') };
    if (card.id === 'terrestrial3') return { value: 'W', kind: 'damage', label: t('cards.terrestrial3') };
    if (card.id === 'terrestrial4') return { value: FIRE_MAX_WISDOM_REQUIREMENT, kind: 'limit', label: t('cards.terrestrial4', { value: FIRE_MAX_WISDOM_REQUIREMENT }) };
    return { value: '✦', kind: 'effect', label: t('cards.cardEffect') };
  });
}

export function getCardPresentation(card: DisplayCard, rotation = card.rotation ?? 0, t: TFunction = i18n.t.bind(i18n)) {
  const knowledge = isKnowledgeCard(card);
  const cycle = getCardCycle(card, t);
  const step = Math.min(cycle.length - 1, Math.floor(normalizeCardRotation(rotation) / 90));
  const current = cycle[step];
  const value = knowledge ? card.cost : (card.currentWisdom ?? Number(current.value));
  // Saved games and older servers may still send the original all-Spell catalog.
  // Use current printed details while keeping Wisdom, rotations and instance values live.
  const definition = getDisplayCardById(card.id) ?? card;
  const subtypeKey = isKnowledgeCard(definition) ? (definition.type === 'ally' ? 'cards.ally' : 'cards.spell') : 'cards.creature';
  const element = definition.element || 'neutral';
  const description = localizeCardText(
    t,
    definition.id,
    isKnowledgeCard(definition) ? definition.effect : definition.passiveAbility,
  );
  const typeLabel = t('cards.typeLabel', { element: t(`cards.element.${element as 'water' | 'earth' | 'air' | 'fire' | 'neutral'}`), subtype: t(subtypeKey) });
  const valueLabel = knowledge ? t('cards.requiresWisdom', { value }) : t('cards.wisdom', { value });
  return {
    knowledge, cycle, step, current, value, valueLabel, typeLabel, description,
    final: knowledge && step === cycle.length - 1,
    nameIsLong: card.name.length > 11,
  };
}

// Artwork is displayed from the original files. Only its paper frame is clipped.
// Coordinates are percentages of the source, so responsive 360/720px images agree.
export function getCardArtClass(card: DisplayCard) {
  if (card.id === 'lafaic') return 'dc-art-lafaic';
  if (['aerial2', 'aquatic1', 'aquatic3', 'terrestrial3'].includes(card.id)) return 'dc-art-knowledge dc-art-scene';
  return isKnowledgeCard(card) ? 'dc-art-knowledge' : 'dc-art-being';
}
