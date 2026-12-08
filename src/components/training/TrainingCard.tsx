import { useId, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useTranslation } from 'react-i18next';
import { getCardPresentation } from '../../utils/digitalCards.js';
import { localizeCardName } from '../../i18n/engineText.js';
import { Info } from 'lucide-react';
import DigitalCardFace from '../DigitalCardFace.js';
import PlayCardFace from './PlayCardFace.js';
import '../../digital-cards-compact.css';
import type { Creature, Knowledge } from '../../game/types.js';

export type DisplayCard = Creature | Knowledge;
export interface CardAction {
  label: string;
  onActivate: () => void;
  valid: boolean;
  reason?: string;
  pressed?: boolean;
  highlighted?: boolean;
  /** Brief golden pulse drawing the eye to the lesson's current target. */
  glowing?: boolean;
  guideTarget?: string;
  replacement?: string;
}
export default function TrainingCard({ card, onInspect, rotation = card.rotation ?? 0, board = false, selected = false, action, playFace = false, motionAnchor, marketRow = false }: {
  card: DisplayCard; onInspect: (card: DisplayCard) => void; rotation?: number; board?: boolean; selected?: boolean;
  action?: CardAction;
  playFace?: boolean;
  motionAnchor?: string;
  marketRow?: boolean;
}) {
  const { t } = useTranslation();
  const tooltipId = useId();
  const root = useRef<HTMLDivElement>(null);
  const [preview, setPreview] = useState<{left: number; top: number; above: boolean} | null>(null);
  const show = () => {
    const rect = root.current?.getBoundingClientRect();
    if (!rect) return;
    const above = window.innerHeight - rect.bottom < 150 && rect.top > window.innerHeight / 2;
    const width = Math.min(290, window.innerWidth - 16);
    setPreview({left: Math.max(8, Math.min(window.innerWidth-width-8, rect.left + (rect.width-width)/2)), top: above ? rect.top-4 : rect.bottom+4, above});
  };
  const details = preview ? getCardPresentation(card, rotation, t) : null;
  const cardLabel = localizeCardName(t, card.id, card.name);
  const caption = <><span><span>{cardLabel}</span>{playFace && action?.replacement && <small className="wd-play-replacement">{t('cards.replaces', { name: action.replacement })}</small>}</span><Info size={12} aria-hidden="true" /></>;
  return <div ref={root} onPointerEnter={e => { if (e.pointerType === 'mouse') show(); }}
    onPointerLeave={() => setPreview(null)} onFocus={e => { if (e.target.matches(':focus-visible')) show(); }}
    onBlur={e => { if (!e.currentTarget.contains(e.relatedTarget)) setPreview(null); }} onKeyDown={e => { if (e.key === 'Escape') setPreview(null); }}
    onClickCapture={() => setPreview(null)} className={`wd-card ${board ? 'wd-card-board' : ''} ${selected ? 'is-selected' : ''} ${playFace ? 'wd-play-card' : ''}`}>
    <button type="button" aria-describedby={preview ? tooltipId : undefined} data-motion-anchor={motionAnchor} className={`wd-card-art ${action?.highlighted ? 'is-highlighted' : ''} ${action?.glowing ? 'wd-guide-glow' : ''}`} onClick={action ? action.onActivate : () => onInspect({ ...card, rotation })}
      aria-label={action?.label ?? t('cards.inspect', { name: cardLabel })} aria-disabled={action ? !action.valid : undefined}
      aria-pressed={action?.pressed} title={action?.reason} data-guide-target={action?.guideTarget}>
      {playFace ? <PlayCardFace card={card} rotation={rotation} /> : <DigitalCardFace card={card} rotation={rotation} sizes={board ? '180px' : '(max-width: 767px) 250px, 360px'} />}
      {!playFace && !action && <span className="wd-card-detail-mark" aria-hidden="true"><Info size={13} /></span>}
      {marketRow && <><span className="wd-market-row-name"><strong>{cardLabel}</strong><small>{getCardPresentation(card, undefined, t).typeLabel}</small></span>{action && <span className="wd-market-row-draw">{t('cards.draw')}</span>}</>}
      {playFace && !action && !marketRow && <span className="wd-play-caption">{caption}</span>}
      {!playFace && action?.replacement && <span className="wd-card-replacement">{t('cards.replaces', { name: action.replacement })}</span>}
    </button>
    {action && <button type="button" className={marketRow ? 'wd-market-row-inspect' : playFace ? 'wd-play-caption' : 'wd-card-inspect'} aria-label={t('cards.inspect', { name: card.name })} onClick={() => onInspect({ ...card, rotation })}>{playFace && !marketRow ? caption : <Info size={16} aria-hidden="true" />}</button>}
    {preview && details && createPortal(<aside id={tooltipId} role="tooltip" className="wd-card-preview" style={{left: preview.left, top: preview.top, transform: preview.above ? 'translateY(-100%)' : undefined}}>
      <strong>{cardLabel}</strong><small>{details.typeLabel} · {details.valueLabel}</small><p>{details.description}</p>
    </aside>, document.body)}
  </div>;
}
