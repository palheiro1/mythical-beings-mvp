import { Ban, Heart, RotateCcw, RotateCw, Shield, Sparkles, Swords, type LucideIcon } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import CardArtwork from './CardArtwork.js';
import ElementIcon from './ElementIcon.js';
import { getCardArtClass, getCardPresentation, type CycleKind, type DisplayCard } from '../utils/digitalCards.js';
import { localizeCardName } from '../i18n/engineText.js';
import '../digital-cards.css';

const cycleIcons: Record<CycleKind, LucideIcon> = { wisdom: Sparkles, damage: Swords, defense: Shield, power: Heart, rotate: RotateCw, reverse: RotateCcw, block: Ban, limit: Ban, effect: Sparkles };
const shortKinds: Record<CycleKind, string> = { wisdom: 'WIS', damage: 'DMG', defense: 'DEF', power: 'PWR', rotate: 'ROT', reverse: 'BACK', block: 'BLOCK', limit: 'MAX', effect: 'EFFECT' };

interface DigitalCardFaceProps {
  card: DisplayCard;
  rotation?: number;
  variant?: 'compact' | 'detail';
  imageLoading?: 'eager' | 'lazy';
  sizes?: string;
  descriptionId?: string;
  className?: string;
}

/** Shared, non-interactive face; its owner supplies the action or inspect button. */
export default function DigitalCardFace({ card, rotation = card.rotation ?? 0, variant = 'compact', imageLoading = 'eager', sizes, descriptionId, className = '' }: DigitalCardFaceProps) {
  const { t } = useTranslation();
  const view = getCardPresentation(card, rotation, t);
  const CurrentIcon = cycleIcons[view.current.kind];
  const detail = variant === 'detail';

  return <span className={`dc-frame dc-${view.knowledge ? 'knowledge' : 'being'} dc-${variant} ${view.nameIsLong ? 'dc-long-name' : ''} ${className}`}
    data-element={card.element} data-card-id={card.id} data-rotation-step={view.step} data-final={view.final || undefined}>
    <span className="dc-face">
      <span className="dc-header">
        {detail && <span className="dc-value" aria-label={view.valueLabel}>
          <strong data-motion-wisdom={view.knowledge ? undefined : ''}>{view.value}</strong><span>{view.knowledge ? t('table.wisReq') : t('table.wisdomHeader')}</span>
        </span>}
        <span className="dc-name-block"><span className="dc-name">{localizeCardName(t, card.id, card.name)}</span><span className="dc-type">{view.typeLabel}</span></span>
        {(detail || view.knowledge) && <span className="dc-element" aria-label={t(`cards.element.${card.element as 'water' | 'earth' | 'air' | 'fire' | 'neutral'}`)}><ElementIcon element={card.element} aria-hidden="true" /></span>}
      </span>
      <span className={`dc-art-window ${getCardArtClass(card)}`}>
        <CardArtwork src={card.image} alt={localizeCardName(t, card.id, card.name)} className="dc-art-source" loading={imageLoading} sizes={sizes ?? (detail ? '500px' : '(max-width: 767px) 180px, 300px')} />
        <span className="dc-art-corner" aria-hidden="true" /><span className="dc-art-corner dc-art-corner-right" aria-hidden="true" />
      </span>
      {detail && <span className="dc-rules">
        <span className="dc-rules-label"><Sparkles aria-hidden="true" />{view.knowledge ? t('cards.cardEffect') : t('table.passiveAbility')}</span>
        <span className="dc-rules-text" id={descriptionId}>{view.description}</span>
      </span>}
      <span className="dc-footer">
        {detail ? <>
          <span className="dc-cycle-heading"><span>{view.knowledge ? t('table.rotationEffect') : t('table.wisdomCycle')}</span><strong>{view.knowledge ? view.final ? t('table.finalRotation') : `${shortKinds[view.current.kind]} ${view.current.value}` : `${view.step * 90}°`}</strong></span>
          <span className="dc-cycle" aria-label={t('table.rotationCycle')}>
            {view.cycle.map((entry, index) => {
              const Icon = cycleIcons[entry.kind];
              return <span key={index} className={`dc-cycle-step ${index === view.step ? 'is-current' : ''}`} aria-current={index === view.step ? 'step' : undefined} aria-label={t('table.cycleStepAria', { degrees: index * 90, label: entry.label })}>
                <span className="dc-cycle-value">{view.knowledge && <Icon aria-hidden="true" />}{entry.kind === 'limit' ? '≤' : ''}{entry.value}</span><span className="dc-cycle-angle">{index * 90}°</span>
              </span>;
            })}
          </span>
        </> : <>
          <span className="dc-summary">
            <span className="dc-primary" aria-label={view.valueLabel}>
              <strong data-motion-wisdom={view.knowledge ? undefined : ''}>{view.value}</strong><span>{view.knowledge ? t('table.wisReqShort') : t('table.wisdomCompact')}</span>
            </span>
            {view.knowledge ? <span className="dc-compact-stat" aria-label={view.current.label}>
              <CurrentIcon aria-hidden="true" /><span>{view.current.kind === 'limit' ? '≤' : ''}{view.current.value}</span><span className="dc-stat-kind">{shortKinds[view.current.kind]}</span>
              {view.final && <span className="dc-final-mark" aria-label={t('table.finalRotation')}>!</span>}
            </span> : <span className="dc-element" aria-label={t(`cards.element.${card.element as 'water' | 'earth' | 'air' | 'fire' | 'neutral'}`)}><ElementIcon element={card.element} aria-hidden="true" /></span>}
          </span>
          <span className="dc-ticks" aria-label={t('cards.rotationAria', { degrees: view.step * 90, step: view.step + 1, total: view.cycle.length }) + (view.final ? t('cards.finalRotation') : '')}>
            {view.cycle.map((_, index) => <span key={index} className={index === view.step ? 'is-current' : ''} />)}
          </span>
        </>}
      </span>
    </span>
  </span>;
}
