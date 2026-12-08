import { useEffect, useRef } from 'react';
import { ArrowLeft, ArrowRight, Clock3 } from 'lucide-react';
import { Trans, useTranslation } from 'react-i18next';
import type { Knowledge, PlayerState } from '../../game/types.js';
import { getCardPresentation } from '../../utils/digitalCards.js';
import TrainingDialog from './TrainingDialog.js';
import { BoardMap, CardTiming, OpeningActions, Teams, TurnCycle, WisdomExample } from './TrainingIntroFigures.js';

export interface IntroProgress {
  step: number;
  turnBeat: number;
  rotated: boolean;
}

interface TrainingIntroProps {
  team: PlayerState;
  opponent: PlayerState;
  market: Knowledge[];
  direct: boolean;
  progress: IntroProgress;
  onProgress: (value: IntroProgress) => void;
  onFinish: () => void;
}

export default function TrainingIntro({ team, opponent, market, direct, progress, onProgress, onFinish }: TrainingIntroProps) {
  const { t } = useTranslation();
  const { step, turnBeat, rotated } = progress;
  const nextButton = useRef<HTMLButtonElement>(null);
  const creature = team.creatures[0];
  const card = market[0];
  const cardPresentation = getCardPresentation(card, undefined, t);
  const pages = [
    {
      title: t('lesson.intro.p1Title'),
      illustration: <Teams team={team} opponent={opponent} />,
      copy: <p><Trans i18nKey="lesson.intro.p1" components={{ strong: <strong /> }} values={{ playerPower: team.power, opponentPower: opponent.power }} /></p>,
    },
    {
      title: t('lesson.intro.p2Title'),
      illustration: <BoardMap team={team} opponent={opponent} market={market} direct={direct} />,
      copy: <>
        <p><Trans i18nKey="lesson.intro.p2a" components={{ strong: <strong /> }} /></p>
        <p><Trans i18nKey="lesson.intro.p2b" /></p>
      </>,
    },
    {
      title: t('lesson.intro.p3Title'),
      illustration: <TurnCycle team={team} opponent={opponent} beat={turnBeat}
        onAdvance={next => onProgress({ ...progress, turnBeat: next })} />,
      copy: <dl className="lesson-rules">
        <dt>{t('lesson.words.knowledgePhase')}</dt>
        <dd>{t('lesson.intro.p3Knowledge')}</dd>
        <dt>{t('lesson.words.actionPhase')}</dt>
        <dd>{t('lesson.intro.p3Actions')}</dd>
        <dd className="lesson-rule-note">{t('lesson.intro.p3Note')}</dd>
      </dl>,
    },
    {
      title: t('lesson.intro.p4Title'),
      illustration: <OpeningActions creature={creature} card={card} />,
      copy: <>
        <dl className="lesson-rules">
          <dt>{t('lesson.intro.p4Draw')}</dt><dd>{t('lesson.intro.p4DrawBody')}</dd>
          <dt>{t('lesson.intro.p4Rotate')}</dt><dd>{t('lesson.intro.p4RotateBody')}</dd>
          <dt>{t('lesson.intro.p4Play')}</dt><dd>{t('lesson.intro.p4PlayBody')}</dd>
        </dl>
        <p className="lesson-rule-note"><Trans i18nKey="lesson.intro.p4Note" components={{ strong: <strong /> }} values={{ endTurn: t('history.endTurn') }} /></p>
      </>,
    },
    {
      title: t('lesson.intro.p5Title'),
      illustration: <WisdomExample creature={creature} card={card} rotated={rotated}
        onRotate={() => onProgress({ ...progress, rotated: !rotated })} />,
      copy: <>
        <p><Trans i18nKey="lesson.intro.p5a" components={{ strong: <strong /> }} /></p>
        <p><Trans i18nKey="lesson.intro.p5b" values={{ creature: creature.name, card: card.name }} /></p>
      </>,
    },
    {
      title: t('lesson.intro.p6Title'),
      illustration: <CardTiming card={card} />,
      copy: <>
        <p><Trans i18nKey="lesson.intro.p6a" components={{ strong: <strong /> }} values={{ card: card.name, typeLabel: cardPresentation.typeLabel, creature: creature.name }} /></p>
        <p><Trans i18nKey="lesson.intro.p6b" components={{ strong: <strong /> }} /></p>
      </>,
    },
  ];
  const page = pages[step];
  const last = step === pages.length - 1;

  useEffect(() => {
    const dialog = nextButton.current?.closest<HTMLElement>('[role="dialog"]');
    if (dialog) dialog.scrollTop = 0;
  }, [step]);

  return <TrainingDialog title={page.title} className="lesson-opening">
    {page.illustration}
    <div className="lesson-opening-copy">
      <div className="lesson-explanation" aria-live="polite" aria-atomic="true">
        <span className="sr-only">{t('lesson.intro.stepOf', { step: step + 1, total: pages.length, title: page.title })}</span>
        {page.copy}
      </div>
      <div className="lesson-navigation">
        <span className="lesson-progress" aria-hidden="true">{t('lesson.intro.progress', { step: step + 1, total: pages.length })}</span>
        {step > 0 && <button type="button" className="lesson-back" onClick={() => {
          nextButton.current?.focus();
          onProgress({ ...progress, step: step - 1 });
        }}><ArrowLeft size={14} aria-hidden="true" /> {t('lesson.words.back')}</button>}
        <button type="button" className="wd-button lesson-enter" ref={nextButton}
          onClick={() => last ? onFinish() : onProgress({ ...progress, step: step + 1 })}>
          {last ? t('lesson.intro.startLesson') : t('lesson.words.next')} <ArrowRight size={16} aria-hidden="true" />
        </button>
      </div>
      {last && <small><Clock3 size={14} aria-hidden="true" />{t('lesson.intro.clockNote', { name: card.name })}</small>}
    </div>
  </TrainingDialog>;
}
