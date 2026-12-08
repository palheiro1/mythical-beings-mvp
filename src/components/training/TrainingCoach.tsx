import { ArrowRight } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import type { GuideGlowTarget } from '../../hooks/useGuideGlow.js';
import { GUIDED_CARD_ID, type GuideStep, type TrainingSession } from '../../game/trainingSession.js';
import { getDisplayCardById } from '../../utils/cardCatalog.js';
import { getCardArtClass, getCardPresentation, type DisplayCard } from '../../utils/digitalCards.js';
import CardArtwork from '../CardArtwork.js';

// Engine-owned card names stay literal English until the Phase 4 engine-text boundary.
const creatureName = 'Tarasca';
const bonusName = 'Tulpar';

function MoveFigure({ card, label, from, to }: {
  card: DisplayCard; label: string; from: string | number; to: string | number;
}) {
  const { t } = useTranslation();
  return <div className="lesson-move" role="img" aria-label={t('lesson.coach.moveAria', { label, from, to })}>
    <span aria-hidden="true" className={`lesson-move-art dc-art-window ${getCardArtClass(card)}`}>
      <CardArtwork src={card.image} alt="" className="dc-art-source" sizes="60px" />
    </span>
    <span className="lesson-move-caption" aria-hidden="true">
      <small>{label}</small>
      <strong>{from} <ArrowRight size={15} /> {to}</strong>
    </span>
  </div>;
}

function MoveIllustration({ session }: { session: TrainingSession }) {
  const { t } = useTranslation();
  const { game, guide, firstStrike } = session;
  const player = game.players[0];
  switch (guide) {
    case 'draw': {
      const card = game.market.find(item => item.id === GUIDED_CARD_ID);
      return card && <MoveFigure card={card} label={t('cards.draw')} from={t('lesson.words.market')} to={t('lesson.words.hand')} />;
    }
    case 'rotate': {
      const card = player.creatures.find(item => item.id === 'tarasca');
      if (!card) return null;
      const { value, cycle, step } = getCardPresentation(card, undefined, t);
      const next = cycle[step + 1];
      return next && <MoveFigure card={card} label={t('lesson.coach.creatureWisdom', { creature: creatureName })} from={value} to={next.value} />;
    }
    case 'summon': {
      const card = player.hand.find(item => item.id === GUIDED_CARD_ID);
      return card && <MoveFigure card={card} label={t('lesson.words.play')} from={t('lesson.words.hand')} to={creatureName} />;
    }
    case 'strike': {
      const card = player.field.find(slot => slot.knowledge?.id === GUIDED_CARD_ID)?.knowledge;
      return card && firstStrike && <MoveFigure card={card} label={t('lesson.coach.botPower')} from={firstStrike.before} to={firstStrike.after} />;
    }
    default: return null;
  }
}

interface CoachProps {
  session: TrainingSession;
  direct: boolean;
  lessonBonus: boolean;
  onStart: () => void;
  onSkip: () => void;
  onShowBonus: () => void;
  onContinue: () => void;
  /** Which guided-lesson target is pulsing right now, if any. */
  glow?: GuideGlowTarget | null;
}

export default function TrainingCoach({ session, direct, lessonBonus, glow, onStart, onSkip, onShowBonus, onContinue }: CoachProps) {
  const { t } = useTranslation();
  const { guide: step, firstStrike } = session;
  if (step === 'free') return null;
  const firstCard = getDisplayCardById(GUIDED_CARD_ID);
  if (!firstCard) throw new Error('The guided lesson card is missing from the catalog.');
  const first = getCardPresentation(firstCard, undefined, t);
  const cardName = firstCard.name;
  // Lesson steps resolve their translated copy at render time so a language switch
  // mid-lesson updates every title and instruction.
  const steps: Record<Exclude<GuideStep, 'free'>, { title: string; text: string; progress: number }> = {
    // Fallback only: guided lessons dispatch 'start-guide' from the introduction, so 'welcome' is unreachable in practice.
    welcome: { title: t('lesson.coach.welcomeTitle'), text: t('lesson.coach.welcomeText'), progress: 0 },
    draw: { title: t('lesson.coach.drawTitle', { card: cardName }), text: t('lesson.coach.drawText', { card: cardName, typeLabel: first.typeLabel, draw: t('cards.draw') }), progress: 1 },
    rotate: { title: t('lesson.coach.rotateTitle', { creature: creatureName }), text: t('lesson.coach.rotateText', { card: cardName, value: first.value, rotate: t('board.rotate'), creature: creatureName }), progress: 2 },
    watch: { title: t('lesson.coach.watchTitle'), text: t('lesson.coach.watchText'), progress: 3 },
    summon: { title: t('lesson.coach.summonTitle', { card: cardName }), text: t('lesson.coach.summonText', { ally: t('cards.ally'), card: cardName, value: first.value, creature: creatureName }), progress: 4 },
    end: { title: t('lesson.coach.endTitle'), text: t('lesson.coach.endText', { description: first.description, endTurn: t('history.endTurn'), card: cardName }), progress: 5 },
    'wait-for-strike': { title: t('lesson.coach.waitForStrikeTitle'), text: t('lesson.coach.waitForStrikeText', { card: cardName }), progress: 5 },
    strike: { title: t('lesson.coach.strikeTitle', { card: cardName }), text: t('lesson.coach.strikeText', { ally: t('cards.ally') }), progress: 6 },
    complete: { title: t('lesson.coach.completeTitle', { bonus: bonusName }), text: t('lesson.coach.completeText', { element: t('cards.element.air'), bonus: bonusName }), progress: 6 },
    handoff: { title: t('lesson.coach.handoffTitle'), text: t('lesson.coach.handoffText'), progress: 0 },
  };
  const content = steps[step];
  let title = content.title;
  let text = content.text;
  if (direct && step === 'draw') text = t('lesson.coach.drawDirect', { typeLabel: first.typeLabel });
  if (direct && step === 'rotate') text = t('lesson.coach.rotateDirect', { creature: creatureName, card: cardName, value: first.value });
  if (direct && step === 'summon') text = t('lesson.coach.summonDirect', { ally: t('cards.ally'), card: cardName, value: first.value, creature: creatureName });
  if (step === 'summon' && session.selectedId) {
    title = t('lesson.coach.summonSelectedTitle', { card: cardName, creature: creatureName });
    text = direct
      ? t('lesson.coach.summonSelectedDirect', { creature: creatureName, ally: t('cards.ally') })
      : t('lesson.coach.summonSelected', { play: t('lesson.words.play'), creature: creatureName, ally: t('cards.ally') });
  }
  if (step === 'end' && lessonBonus) text = t('lesson.coach.endBonusText', { description: first.description, endTurn: t('history.endTurn'), bonus: bonusName, card: cardName });
  if (step === 'strike' && firstStrike) text = t('lesson.coach.strikeDamageText', { card: cardName, damage: firstStrike.damage });
  const finished = step === 'complete' || step === 'handoff';
  return <aside className={glow === 'coach' ? 'wd-coach wd-coach-highlight' : 'wd-coach'} data-step={step} aria-label={t('lesson.coach.ariaLabel')}>
    <div className="wd-coach-copy lesson-coach-copy" aria-live="polite" aria-atomic="true">
      <div className="lesson-instruction"><h2 tabIndex={-1}>{title}</h2><p>{text}</p></div>
      <MoveIllustration session={session} />
    </div>
    <div className="wd-coach-controls">
      {step === 'welcome' && <button className="wd-button wd-button-primary" onClick={onStart}>{t('lesson.coach.startLearning')} <ArrowRight size={16} /></button>}
      {step === 'strike' && <button className={`wd-button wd-button-primary ${glow === 'bonus' ? 'wd-guide-glow' : ''}`} data-guide-target="bonus" onClick={onShowBonus}>{t('lesson.coach.seeBonus', { bonus: bonusName })} <ArrowRight size={16} /></button>}
      {finished && <button className={`wd-button wd-button-primary ${glow === 'continue' ? 'wd-guide-glow' : ''}`} data-guide-target="continue" onClick={onContinue}>{t('lesson.coach.continuePractice')} <ArrowRight size={16} /></button>}
      {!finished && step !== 'welcome' && step !== 'strike' && <span className="wd-lesson-progress" aria-label={t('lesson.coach.stepAria', { step: content.progress, total: 6 })}>{t('lesson.coach.progress', { step: content.progress, total: 6 })}</span>}
      {!finished && step !== 'strike' && <button className="wd-text-button" onClick={onSkip}>{t('lesson.words.skipTutorial')}</button>}
    </div>
  </aside>;
}
