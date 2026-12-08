import { Ban, Heart, RotateCcw, RotateCw, Shield, Sparkles, Swords, type LucideIcon } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import CardArtwork from '../CardArtwork.js';
import ElementIcon from '../ElementIcon.js';
import { getCardArtClass, getCardPresentation, type CycleKind, type DisplayCard } from '../../utils/digitalCards.js';
import '../../digital-cards-play.css';

const effects: Record<CycleKind, LucideIcon> = { wisdom: Sparkles, damage: Swords, defense: Shield, power: Heart, rotate: RotateCw, reverse: RotateCcw, block: Ban, limit: Ban, effect: Sparkles };

/** Small play surface: square artwork, one value per meaning, then rotation. */
export default function PlayCardFace({ card, rotation = card.rotation ?? 0 }: { card: DisplayCard; rotation?: number }) {
  const { t } = useTranslation();
  const view = getCardPresentation(card, rotation, t);
  const Effect = effects[view.current.kind];
  return <span className={`dc-frame dc-play dc-${view.knowledge ? 'knowledge' : 'being'}`} data-element={card.element} data-card-id={card.id} data-rotation-step={view.step} data-final={view.final || undefined}>
    <span className={`dc-art-window ${getCardArtClass(card)}`}>
      <CardArtwork src={card.image} alt={card.name} className="dc-art-source" sizes="180px" />
    </span>
    <span className="dp-type">{view.typeLabel}</span>
    <span className="dp-stats">
      <span className="dp-primary" aria-label={view.valueLabel}><strong data-motion-wisdom={view.knowledge ? undefined : ''}>{view.value}</strong><span className="dp-unit">{view.knowledge ? t('cards.reqShort') : t('cards.wisShort')}</span></span>
      {view.knowledge ? <span className={`dp-effect dp-${view.current.kind}`} aria-label={view.current.label}><Effect aria-hidden="true" /><strong>{view.current.kind === 'limit' ? '≤' : ''}{view.current.value}</strong></span> : <ElementIcon element={card.element} className="dp-element" aria-label={card.element} />}
    </span>
    <span className="dp-ticks" aria-label={`${t('cards.rotationAria', { degrees: view.step * 90, step: view.step + 1, total: view.cycle.length })}${view.final ? t('cards.finalRotation') : ''}`}>
      {view.cycle.map((_, index) => <span key={index} className={index === view.step ? 'is-current' : ''} />)}
    </span>
  </span>;
}
