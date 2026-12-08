import { ArrowDown, ArrowRight, BookOpen, Check, Clock3, RotateCw } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import type { Creature, Knowledge, PlayerState } from '../../game/types.js';
import { getCardArtClass, getCardPresentation, type DisplayCard } from '../../utils/digitalCards.js';
import CardArtwork from '../CardArtwork.js';
import DigitalCardFace from '../DigitalCardFace.js';

function Thumbnail({ card }: { card: DisplayCard }) {
  return <span className={`lesson-thumbnail dc-art-window ${getCardArtClass(card)}`} aria-hidden="true">
    <CardArtwork src={card.image} alt="" className="dc-art-source" sizes="60px" />
  </span>;
}

export function Teams({ team, opponent }: { team: PlayerState; opponent: PlayerState }) {
  const { t } = useTranslation();
  return <figure className="lesson-illustration lesson-teams" aria-label={t('lesson.figures.teamsAria')}>
    {[{ player: opponent, label: t('lesson.words.bot') }, { player: team, label: t('lesson.words.you') }].map(({ player, label }) =>
      <div className="lesson-roster" key={player.id}>
        <div className="lesson-roster-name"><strong>{label}</strong><span>{t('lesson.figures.powerAmount', { power: player.power })}</span></div>
        <div className="lesson-roster-cards" aria-hidden="true">
          {player.creatures.map(card => <div key={card.id} className="lesson-roster-card">
            <DigitalCardFace card={card} sizes="80px" />
          </div>)}
        </div>
        <span className="sr-only">{player.creatures.map(card => card.name).join(', ')}.</span>
      </div>)}
  </figure>;
}

function MapRow({ player, label }: { player: PlayerState; label: string }) {
  return <div className="lesson-map-row">
    <span>{label}</span>
    <div className="lesson-map-cards">{player.creatures.map(card => <Thumbnail key={card.id} card={card} />)}</div>
  </div>;
}

export function BoardMap({ team, opponent, market, direct }: {
  team: PlayerState; opponent: PlayerState; market: Knowledge[]; direct: boolean;
}) {
  const { t } = useTranslation();
  return <figure className="lesson-illustration lesson-orientation" aria-label={t('lesson.figures.mapAria')}>
    <div className={`lesson-map ${direct ? 'lesson-map-tabs' : ''}`} aria-hidden="true">
      <div className="lesson-map-clock"><Clock3 size={12} /> {t('lesson.figures.clock')}</div>
      <div className="lesson-map-coach"><BookOpen size={12} /> {t('lesson.figures.coach')}</div>
      {!direct && <div className="lesson-map-hand"><BookOpen size={18} /> {t('lesson.words.hand')}</div>}
      <div className="lesson-map-board">
        <MapRow player={opponent} label={t('lesson.words.bot')} />
        <MapRow player={team} label={t('lesson.words.you')} />
      </div>
      <div className="lesson-map-market">
        <div className="lesson-map-trays">{direct && <span>{t('lesson.words.hand')}</span>}<strong>{t('lesson.words.market')}</strong></div>
        <div className="lesson-market-cards">{market.map(card => <Thumbnail key={card.instanceId} card={card} />)}</div>
      </div>
    </div>
    <figcaption className="lesson-card-path">
      <span>{t('lesson.words.market')}</span><ArrowRight size={15} aria-hidden="true" /><span>{t('lesson.words.hand')}</span><ArrowRight size={15} aria-hidden="true" /><span>{t('lesson.words.creature')}</span>
      <span className="sr-only">{direct ? t('lesson.figures.tabsHint') : t('lesson.figures.leftHint')}</span>
    </figcaption>
  </figure>;
}

export function TurnCycle({ team, opponent, beat, onAdvance }: {
  team: PlayerState; opponent: PlayerState; beat: number; onAdvance: (next: number) => void;
}) {
  const { t } = useTranslation();
  const phases = [t('lesson.words.knowledgePhase'), t('lesson.words.actionPhase')];
  const nextBeatLabels = [t('lesson.figures.seeActions'), t('lesson.figures.passToBot'), t('lesson.figures.seeBotActions'), t('lesson.figures.returnToYou')];
  return <figure className="lesson-illustration lesson-cycle" aria-label={t('lesson.figures.cycleAria')}>
    <div className="lesson-turn-table">
      {[{ player: team, label: t('training.yourTurn') }, { player: opponent, label: t('training.botsTurn') }].map(({ player, label }, side) =>
        <div className="lesson-turn-side" key={player.id}>
          <div className="lesson-side-heading"><Thumbnail card={player.creatures[0]} /><strong>{label}</strong></div>
          <div className="lesson-turn-phases">
            {phases.map((phase, index) =>
              <span key={phase} className="lesson-turn-phase" aria-current={beat === 2 * side + index ? 'step' : undefined}>
                {phase}
              </span>)}
            <ArrowRight size={13} aria-hidden="true" />
          </div>
        </div>)}
    </div>
    <figcaption className="sr-only" aria-live="polite" aria-atomic="true">
      {beat < 2 ? t('training.yourTurn') : t('training.botsTurn')}, {phases[beat % 2]}.
    </figcaption>
    <button type="button" className="wd-button lesson-try" onClick={() => onAdvance((beat + 1) % nextBeatLabels.length)}>
      {nextBeatLabels[beat]} <ArrowRight size={15} aria-hidden="true" />
    </button>
  </figure>;
}

export function OpeningActions({ creature, card }: { creature: Creature; card: Knowledge }) {
  const { t } = useTranslation();
  return <figure className="lesson-illustration lesson-moves" aria-label={t('lesson.figures.openingAria')}>
    <figcaption>{t('lesson.figures.yourOpeningTurn')}</figcaption>
    <div className="lesson-action-example">
      <Thumbnail card={card} /><div><strong>{t('tray.drawName', { name: card.name })}</strong><span>{t('lesson.figures.actionsLeft', { count: 1 })}</span></div>
    </div>
    <ArrowDown size={16} aria-hidden="true" />
    <div className="lesson-action-example">
      <Thumbnail card={creature} /><div><strong>{t('board.rotateName', { creature: creature.name })}</strong><span>{t('lesson.figures.actionsLeft', { count: 0 })}</span></div>
    </div>
    <span className="lesson-turn-pass">{t('lesson.figures.botGoesNext')}</span>
  </figure>;
}

export function WisdomExample({ creature, card, rotated, onRotate }: {
  creature: Creature; card: Knowledge; rotated: boolean; onRotate: () => void;
}) {
  const { t } = useTranslation();
  const example = { ...creature, currentWisdom: undefined, rotation: rotated ? 90 : 0 };
  const { value: wisdom } = getCardPresentation(example, undefined, t);
  return <figure className="lesson-illustration lesson-example" aria-label={t('lesson.figures.exampleAria')}>
    <div className="lesson-example-pair" aria-hidden="true">
      <div className="lesson-example-card"><DigitalCardFace card={example} sizes="110px" /></div>
      {wisdom >= card.cost ? <Check size={20} /> : <RotateCw size={19} />}
      <div className="lesson-example-card"><DigitalCardFace card={card} sizes="110px" /></div>
    </div>
    <figcaption aria-live="polite" aria-atomic="true">
      {rotated
        ? t('lesson.figures.canPlayNow', { creature: creature.name, card: card.name, wisdom })
        : t('lesson.figures.requiresHas', { card: card.name, cost: card.cost, creature: creature.name, wisdom })}
    </figcaption>
    <button type="button" className="wd-button lesson-try" onClick={onRotate}>
      <RotateCw size={15} aria-hidden="true" />{rotated ? t('lesson.figures.resetExample') : t('lesson.figures.tryRotating', { creature: creature.name })}
    </button>
  </figure>;
}

export function CardTiming({ card }: { card: Knowledge }) {
  const { t } = useTranslation();
  const { current, description } = getCardPresentation(card, 0, t);
  return <figure className="lesson-illustration lesson-timing" aria-label={t('lesson.figures.timingAria', { name: card.name })}>
    <div className="lesson-timing-stage">
      <div className="lesson-timing-card" aria-hidden="true"><DigitalCardFace card={card} rotation={0} sizes="76px" /></div>
      <div><span>{t('lesson.figures.yourActionPhase')}</span><strong>{description}</strong></div>
    </div>
    <div className="lesson-timing-gap"><ArrowDown size={14} aria-hidden="true" /> {t('lesson.figures.botTakesTurn')}</div>
    <div className="lesson-timing-stage">
      <div className="lesson-timing-card" aria-hidden="true"><DigitalCardFace card={card} rotation={90} sizes="76px" /></div>
      <div><span>{t('lesson.figures.yourNextKnowledgePhase')}</span><strong>{t('lesson.figures.damageToBot', { value: current.value })}</strong><span>{t('lesson.figures.thenRotate')}</span></div>
    </div>
  </figure>;
}
