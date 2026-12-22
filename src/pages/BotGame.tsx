import { useCallback, useEffect, useReducer, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ArrowRight, Flag, History, Layers, RotateCcw, Smartphone, X } from 'lucide-react';
import { creatures as creatureData } from '@mythicalb/wisdom-duel-engine/catalog';
import { track } from '../analytics/productAnalytics.js';
import { isValidBotCreatureSelection, readBotCreatureSelection, clearBotCreatureSelection } from '../utils/botSelection.js';
import { formatLogEntry } from '../utils/gameHistory.js';
import { GUIDED_TEAM, rememberTutorial, trainingModeFromSearch, type TrainingMode } from '../utils/trainingMode.js';
import { BOT_ID, HUMAN_ID, createTrainingSession, trainingSessionReducer, type TrainingAction } from '../game/trainingSession.js';
import { useTurnTimer } from '../hooks/useTurnTimer.js';
import { useTrainingBot } from '../hooks/useTrainingBot.js';
import { usePortraitViewport } from '../hooks/usePortraitViewport.js';
import { useTrainingMotion } from '../hooks/useTrainingMotion.js';
import { useActionLogLines } from '../hooks/useActionLogLines.js';
import { useTrainingAudio } from '../hooks/useTrainingAudio.js';
import TrainingSoundControls from '../components/training/TrainingSoundControls.js';
import { useDirectCards } from '../hooks/useDirectCards.js';
import { guideGlowSequence, useGuideGlow } from '../hooks/useGuideGlow.js';
import CardDetailOverlay from '../components/CardDetailOverlay.js';
import CardFaceByImage from '../components/CardFaceByImage.js';
import { getPendingEffectCard } from '../utils/pendingEffectCard.js';
import { localizeCardName, localizeEngineMessage, localizePendingPrompt, localizePendingPromptSource } from '../i18n/engineText.js';
import TrainingBoard from '../components/training/TrainingBoard.js';
import PlayCardFace from '../components/training/PlayCardFace.js';
import TrainingTrays, { type TrayTab } from '../components/training/TrainingTrays.js';
import TrainingCoach from '../components/training/TrainingCoach.js';
import TrainingDialog from '../components/training/TrainingDialog.js';
import DuelTargetChoices from '../components/game/DuelTargetChoices.js';
import ActionLog from '../components/game/ActionLog.js';
import { flattenHistory } from '../utils/actionLog.js';
import { ArenaHeader, DuelArena, PowerMedallion, TurnCallout } from '../components/game/DuelArena.js';
import TrainingIntro, { type IntroProgress } from '../components/training/TrainingIntro.js';
import type { DisplayCard } from '../components/training/TrainingCard.js';
import '../trainingLesson.css';

interface PracticeMatchProps {
  team: string[];
  mode: TrainingMode;
  gameId: string;
  rulesOpen: boolean;
  openRules: () => void;
  resumeDuel: () => void;
  onReplay: () => void;
}

function PracticeMatch({ team, mode, gameId, rulesOpen, openRules, resumeDuel, onReplay }: PracticeMatchProps) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [session, dispatch] = useReducer(trainingSessionReducer, { team, mode, gameId }, args => createTrainingSession(args.team, args.mode, args.gameId));
  const { game, guide } = session;
  const pending = game.pendingEffect;
  const lessonBonus = guide === 'end' && pending?.playerId === HUMAN_ID && pending.type === 'chooseCreatureToRotate'
    && pending.promptMessage?.id === 'engine.pending.tulpar_creature_rotate' && pending.optional === true;
  const [tab, setTab] = useState<TrayTab>('market');
  const [inspection, setInspection] = useState<DisplayCard | null>(null);
  const closeInspection = useCallback(() => setInspection(null), []);
  const [boardDialog, setDialog] = useState<'history' | 'resign' | 'discard' | 'sound' | 'language' | null>(null);
  const dialog = rulesOpen ? 'rules' : boardDialog;
  const [resultDismissed, setResultDismissed] = useState(false);
  const portrait = usePortraitViewport();
  const directCards = useDirectCards();
  const [allowPortrait, setAllowPortrait] = useState(false);
  const orientationPaused = portrait && !allowPortrait;
  // Keep the introduction in match state so a change of orientation preserves progress.
  const [intro, setIntro] = useState<IntroProgress | null>(() =>
    mode === 'guided' && !rulesOpen ? { step: 0, turnBeat: 0, rotated: false } : null);
  const introOpen = intro !== null;
  const introFinished = useRef(false);
  const containerRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (introOpen || !introFinished.current) return;
    introFinished.current = false;
    containerRef.current?.querySelector<HTMLElement>('[data-guide-target="market"]')?.focus({ preventScroll: true });
  }, [introOpen]);
  const motionLayerRef = useRef<HTMLDivElement>(null);
  const audio = useTrainingAudio(orientationPaused);
  const { capture, announcement, summary, history, presenting, finish } = useTrainingMotion(game, containerRef, motionLayerRef, `${directCards}-${tab}`, orientationPaused || rulesOpen || introOpen, audio.presentation, !lessonBonus);
  const logLines = useActionLogLines(containerRef);
  // One pulse per guided step, on whatever the player must touch next.
  const glowTarget = useGuideGlow(guide, session.selectedId, introOpen || orientationPaused || rulesOpen, presenting);
  const onAction = useCallback((action: TrainingAction) => { finish(); capture(); dispatch({ type: 'play', action }); }, [capture, finish]);
  useTrainingBot(game, onAction, orientationPaused || rulesOpen || introOpen || presenting);
  const playerTurn = game.currentPlayerIndex === 0;
  const isMyTurn = playerTurn && game.phase === 'action';
  const gameOver = game.phase === 'gameOver';
  const choosingTarget = pending?.playerId === HUMAN_ID && !lessonBonus && !rulesOpen && !inspection && !presenting;
  const concede = !gameOver && <button type="button" className="wd-icon-button" aria-label={t('training.concedeMatchAria')}
    title={t('training.concedeMatchAria')} onClick={() => setDialog('resign')}><Flag size={17} /></button>;
  const lastSoundTurn = useRef(game.turn);
  const resultSoundPlayed = useRef(false);
  useEffect(() => {
    if (orientationPaused || presenting) return;
    // Let presentation state settle before announcing a new turn/result.
    const timer = window.setTimeout(() => {
      if (gameOver && !resultSoundPlayed.current) {
        resultSoundPlayed.current = true;
        audio.presentation.play({ kind: game.winner === HUMAN_ID ? 'victory' : game.winner === BOT_ID ? 'defeat' : 'turn' });
      } else if (isMyTurn && game.turn !== lastSoundTurn.current) {
        lastSoundTurn.current = game.turn;
        audio.presentation.play({ kind: 'turn' });
      }
    }, 0);
    return () => window.clearTimeout(timer);
  }, [gameOver, game.winner, game.turn, isMyTurn, presenting, orientationPaused, audio.presentation]);
  const paused = guide !== 'free';
  const endTurn = useCallback(() => {
    if (lessonBonus) {
      finish();
      capture();
      dispatch({ type: 'end-guided-turn' });
      return;
    }
    onAction({ type: 'END_TURN', payload: { playerId: HUMAN_ID } });
  }, [lessonBonus, finish, capture, onAction]);
  const remainingTime = useTurnTimer({ isMyTurn: isMyTurn && !paused, phase: game.phase === 'action' ? 'action' : null,
    turnDurationSeconds: 30, onTimerEnd: endTurn, gameTurn: game.turn, currentPlayerIndex: game.currentPlayerIndex, paused: orientationPaused || rulesOpen || introOpen || presenting || !!pending });
  const observed = useRef({ started: false, first: false, ended: false, abandonTimeout: 0 });
  useEffect(() => {
    window.clearTimeout(observed.current.abandonTimeout);
    if (!observed.current.started) { observed.current.started = true; track('training_start'); }
    const observation = observed.current;
    return () => {
      observation.abandonTimeout = window.setTimeout(() => {
        if (!observation.ended) { observation.ended = true; track('training_complete', { outcome: 'abandoned', termination_reason: 'navigation' }); }
      }, 0);
    };
  }, []);
  useEffect(() => {
    if (session.humanActions && !observed.current.first) observed.current.first = track('first_action');
    if (gameOver && !observed.current.ended) {
      observed.current.ended = true;
      track('training_complete', { outcome: session.resigned ? 'abandoned' : game.winner === BOT_ID ? 'lost' : game.winner === HUMAN_ID ? 'won' : 'draw', termination_reason: session.resigned ? 'resigned' : 'completed' });
    }
  }, [session.humanActions, session.resigned, gameOver, game.winner]);
  useEffect(() => {
    if (guide === 'complete' || guide === 'handoff') rememberTutorial(session.tutorialCompleted);
    if (presenting) return;
    if (guide === 'draw') setTab('market');
    if (guide === 'summon') setTab('hand');
  }, [guide, session.tutorialCompleted, presenting]);
  useEffect(() => {
    const target = guideGlowSequence(guide, session.selectedId).at(-1);
    if (!target || presenting) return;
    const frame = window.requestAnimationFrame(() => {
      const element = containerRef.current?.querySelector<HTMLElement>(`[data-guide-target="${target}"]`);
      if (!element) return;
      const rect = element.getBoundingClientRect();
      const coachBottom = containerRef.current?.querySelector('.wd-coach')?.getBoundingClientRect().bottom ?? 60;
      const actionHeight = target === 'end' ? 0 : containerRef.current?.querySelector('.wd-actionbar')?.getBoundingClientRect().height ?? 0;
      if (rect.top < Math.max(60, coachBottom) + 8 || rect.bottom > window.innerHeight - actionHeight - 8) {
        element.scrollIntoView?.({ block: 'nearest', inline: 'nearest', behavior: 'instant' });
      }
    });
    return () => window.cancelAnimationFrame(frame);
  }, [guide, session.selectedId, orientationPaused, presenting]);
  const [player, bot] = game.players;
  const selected = player.hand.find(card => card.instanceId === session.selectedId);
  const actionsLeft = Math.max(0, game.actionsPerTurn - game.actionsTakenThisTurn);
  const clockPaused = paused || !!pending || rulesOpen || presenting;
  const clockRunning = isMyTurn && !clockPaused;
  const clockWarning = isMyTurn && !paused && remainingTime <= 10 ? remainingTime <= 5 ? 'red' : 'amber' : undefined;
  const clockText = `${Math.floor(remainingTime / 60)}:${String(remainingTime % 60).padStart(2, '0')}`;
  let message: string = directCards ? t('training.status.tapHint') : t('training.status.drawHint');
  if (gameOver) message = t('training.status.duelOver');
  else if (pending && !lessonBonus) message = pending.playerId === HUMAN_ID ? t('training.status.pendingHuman') : t('training.status.pendingBot');
  else if (!isMyTurn) message = t('training.status.botThinking');
  else if (guide === 'welcome') message = t('training.status.welcome');
  else if (guide === 'strike') message = t('training.status.strike');
  else if (guide === 'complete' || guide === 'handoff') message = t('training.status.continueClock');
  else if (paused) message = t('training.status.guideFollow');
  else if (selected) message = t('training.status.playSelected', { name: selected.name });
  if (orientationPaused) return <div className="wd wd-rotate-notice">
    <Smartphone size={64} strokeWidth={1.2} aria-hidden="true" />
    <p className="wd-eyebrow">{t('training.orientation.eyebrow')}</p>
    <h1>{t('training.orientation.title')}</h1>
    <p>{t('training.orientation.body')}</p>
    <p role="status">{t('training.orientation.status')}</p>
    <Link className="wd-button" to="/">{t('training.orientation.backHome')}</Link>
    <button className="wd-button" onClick={() => setAllowPortrait(true)}>{t('training.orientation.continuePortrait')}</button>
  </div>;
  return <DuelArena root={containerRef} layer={motionLayerRef} unlock={audio.unlock} direct={directCards} guided={paused && !gameOver}
    activeSide={gameOver ? undefined : playerTurn ? 'player' : 'opponent'} title={t('training.arenaTitle')} announcement={announcement}
    header={<ArenaHeader warning={clockWarning} clock={gameOver ? undefined : clockPaused ? 'Clock paused' : clockRunning ? clockText : '—'} onRules={openRules}>
      <TrainingSoundControls preferences={audio.preferences} update={audio.update} error={audio.error} play={audio.presentation.play}
        open={dialog === 'sound' && !pending && !inspection && (!gameOver || resultDismissed)} onOpen={() => setDialog('sound')} onClose={() => setDialog(null)}
        languageOpen={dialog === 'language' && !pending && !inspection && (!gameOver || resultDismissed)} onOpenLanguage={() => setDialog('language')} onCloseLanguage={() => setDialog(null)} />
    </ArenaHeader>}>
    {!gameOver && !introOpen && <TrainingCoach session={session} direct={directCards} lessonBonus={lessonBonus} glow={glowTarget} onStart={() => dispatch({ type: 'start-guide' })} onSkip={() => dispatch({ type: 'skip-guide' })} onShowBonus={() => dispatch({ type: 'show-bonus' })} onContinue={() => dispatch({ type: 'continue' })} />}
    <div className="wd-game-layout">
      <TrainingBoard direct={directCards} session={session} onAction={onAction} onInspect={setInspection} glow={glowTarget} hud={{
        opponent: <PowerMedallion owner={BOT_ID} label={t('game.bot')} power={bot.power} side="opponent" handSize={bot.hand.length} actions={!playerTurn ? { remaining: actionsLeft, total: game.actionsPerTurn } : undefined} />,
        turn: <TurnCallout turn={game.turn} playerId={game.players[game.currentPlayerIndex].id} complete={gameOver} prompt={(pending?.playerId === HUMAN_ID ? localizePendingPrompt(t, pending) : '') || ''} label={gameOver ? t('training.duelComplete') : playerTurn ? t('training.yourTurn') : t('training.botsTurn')} />,
        player: <PowerMedallion owner={HUMAN_ID} label={t('game.your')} power={player.power} side="player" actions={playerTurn ? { remaining: actionsLeft, total: game.actionsPerTurn } : undefined} />,
      }} />
      <TrainingTrays direct={directCards} session={session} tab={tab} setTab={setTab} onAction={onAction} onSelect={instanceId => dispatch({ type: 'select', instanceId })} onInspect={setInspection} glow={glowTarget} />
    </div>
    <footer className="wd-actionbar">
      <div className="wd-action-context"><p className={session.rejected ? 'wd-error' : summary && !selected && !pending && !session.feedback ? 'wd-idle-hint' : ''} role={session.rejected ? 'alert' : 'status'}>{session.feedback ? (session.feedback.kind === 'code' ? t(`training.${session.feedback.code}`) : localizeEngineMessage(t, session.feedback.message)) : message}</p><ActionLog entries={flattenHistory(history, 8)} lines={logLines} /></div>
      <div className="wd-action-buttons">
        {selected && <button className="wd-icon-button" aria-label={t('training.cancelSelection')} onClick={() => dispatch({ type: 'select', instanceId: null })}><X size={18} /></button>}
        <button className="wd-discard-button" data-motion-anchor="discard" aria-label={t('training.discardCount', { count: game.discardPile.length })} onClick={() => setDialog('discard')}><Layers size={17} /><span>{game.discardPile.length}</span><span className="wd-discard-label">{t('motion.discards')}</span></button>
        <button className="wd-icon-button" aria-label={t('training.gameHistory')} onClick={() => setDialog('history')}><History size={18} /></button>
        {!choosingTarget && concede}
        {gameOver ? <button className="wd-button wd-button-primary" onClick={() => setResultDismissed(false)}>{t('training.viewResult')}</button> : <button className={`wd-button wd-button-primary ${guide === 'end' ? 'is-highlighted' : ''} ${glowTarget === 'end' ? 'wd-guide-glow' : ''}`} data-guide-target="end" disabled={!isMyTurn || (!!pending && !lessonBonus) || (paused && guide !== 'end')} onClick={endTurn}>{t('history.endTurn')} <ArrowRight size={16} /></button>}
      </div>
    </footer>
    <div className="wd-match-links"><button className="wd-text-button" onClick={() => navigate('/bot-selection?mode=guided')}><RotateCcw size={14} />{t('training.repeatTutorial')}</button><span>{t('training.practiceNote')}</span></div>
    <CardDetailOverlay card={inspection} open={!!inspection && !rulesOpen} onClose={closeInspection} contextLabel={t('training.cardDetails')} />
    {intro && <TrainingIntro team={player} opponent={bot} market={game.market} direct={directCards}
      progress={intro} onProgress={setIntro} onFinish={() => { introFinished.current = true; setIntro(null); dispatch({ type: 'start-guide' }); }} />}
    {rulesOpen && <TrainingDialog title={t('training.rules.title')} onClose={resumeDuel}>
      <p>{t('training.rules.turnPaused', { turn: game.turn })}</p>
      <ul className="wd-rules-list">
        <li>{t('training.rules.power')}</li>
        <li>{t('training.rules.knowledge')}</li>
        <li>{t('training.rules.actions')}</li>
        <li>{t('training.rules.rotate')}</li>
      </ul>
      <div className="wd-dialog-actions">
        <button type="button" className="wd-button wd-button-primary" onClick={resumeDuel}>{t('training.rules.resume')}</button>
        <Link className="wd-button" to="/how-to-play" target="_blank" rel="noopener">{t('training.rules.fullRules')}</Link>
      </div>
    </TrainingDialog>}
    {choosingTarget && dialog !== 'resign' && <TrainingDialog showBoard title={localizePendingPromptSource(t, pending) || t('training.pending.chooseTarget')}>
      <div className="wd-choice-heading"><p>{localizePendingPrompt(t, pending)}</p>{concede}</div>
      <DuelTargetChoices view={game} board={containerRef} className="wd-effect-choices">{pending.choices.map((choice, index) => { const targetCard = getPendingEffectCard(game, choice); const choiceLabel = targetCard ? localizeCardName(t, targetCard.id, choice.label) : choice.label; return <button key={index} data-choice-index={index} className="wd-effect-choice" onClick={() => onAction({ type: 'RESOLVE_PENDING_EFFECT', payload: { playerId: HUMAN_ID, resolution: { effectId: pending.id, choice } } })}>{directCards && targetCard ? <span className="wd-effect-art"><PlayCardFace card={targetCard} /></span> : choice.image && <CardFaceByImage src={choice.image} alt={choiceLabel} card={targetCard} className="mx-auto mb-2 w-[100px]" />}<span>{choiceLabel}</span></button>; })}</DuelTargetChoices>
      <div className="wd-dialog-actions">
        {pending.optional && <button className="wd-button" onClick={() => onAction({ type: 'RESOLVE_PENDING_EFFECT', payload: { playerId: HUMAN_ID, resolution: { effectId: pending.id, skip: true } } })}>{t('training.pending.skipEffect')}</button>}
      </div>
    </TrainingDialog>}
    {dialog === 'discard' && !pending && (!gameOver || resultDismissed) && <TrainingDialog title={t('training.dialogs.discard')} onClose={() => setDialog(null)}><p>{game.discardPile.length ? t('training.dialogs.discardSummary', { count: game.discardPile.length }) : t('training.dialogs.discardEmpty')}</p><div className="wd-discard-grid">{[...game.discardPile].reverse().map(card => <button key={card.instanceId} className="wd-discard-card" aria-label={t('training.dialogs.inspectDiscarded', { name: localizeCardName(t, card.id, card.name) })} onClick={() => { setDialog(null); setInspection(card); }}><PlayCardFace card={card} /><span>{localizeCardName(t, card.id, card.name)}</span></button>)}</div></TrainingDialog>}
    {dialog === 'history' && !pending && (!gameOver || resultDismissed) && <TrainingDialog title={t('training.gameHistory')} onClose={() => setDialog(null)}><ol className="wd-history">{history.map((entry, i) => <li key={i}>{t('game.turn', { turn: entry.turn })}<ul>{entry.lines.map((line, j) => <li key={j}>{line}</li>)}</ul></li>)}</ol><details><summary>{t('training.gameLog')}</summary><ol className="wd-history">{game.log.map((entry, index) => <li key={index}>{formatLogEntry(entry, game.logMessages?.[index], { [HUMAN_ID]: t('game.you'), [BOT_ID]: t('game.bot') }, t)}</li>)}</ol></details></TrainingDialog>}
    {dialog === 'resign' && !gameOver && <TrainingDialog title={t('training.resign.title')} onClose={() => setDialog(null)}><p>{t('training.resign.body')}</p><div className="wd-dialog-actions"><button className="wd-button" onClick={() => setDialog(null)}>{t('training.resign.keepPlaying')}</button><button className="wd-button wd-button-primary" onClick={() => { setDialog(null); dispatch({ type: 'resign' }); }}>{t('training.resign.concede')}</button></div></TrainingDialog>}
    {gameOver && !rulesOpen && !resultDismissed && !inspection && !presenting && <TrainingDialog title={session.resigned ? t('training.result.conceded') : game.winner === HUMAN_ID ? t('training.result.victory') : game.winner === BOT_ID ? t('training.result.botWins') : t('training.result.draw')} onClose={() => setResultDismissed(true)}>
      <p className="wd-eyebrow">{t('training.result.eyebrow', { turn: game.turn })}</p><div className="wd-result-score"><span>{t('game.you')} <strong>{Math.max(0, player.power)}</strong></span><span>{t('game.power')}</span><span>{t('game.bot')} <strong>{Math.max(0, bot.power)}</strong></span></div>
      <p>{game.winner === HUMAN_ID ? t('training.result.winBody') : t('training.result.loseBody')}</p>
      <div className="wd-dialog-actions"><button className="wd-button wd-button-primary" onClick={onReplay}><RotateCcw size={17} />{t('training.result.playAgain')}</button><button className="wd-button" onClick={() => navigate('/bot-selection?mode=free')}>{t('training.result.chooseAnotherTeam')}</button></div><button className="wd-text-button" onClick={() => setResultDismissed(true)}>{t('training.result.reviewBoard')}</button>
    </TrainingDialog>}
  </DuelArena>;
}

export default function BotGame() {
  const { t } = useTranslation();
  const location = useLocation();
  const navigate = useNavigate();
  const mode = trainingModeFromSearch(location.search);
  const routeState = location.state as { selectedCreatures?: unknown; rulesFor?: string } | null;
  const matchKey = routeState?.rulesFor ?? location.key;
  const selected = routeState?.selectedCreatures;
  const team = mode === 'guided' ? GUIDED_TEAM : isValidBotCreatureSelection(selected) ? selected : readBotCreatureSelection();
  const valid = !!team && team.every(id => creatureData.some(card => card.id === id));
  const [prefix] = useState(() => `practice-${crypto.randomUUID()}`);
  useEffect(() => {
    if (!valid) { try { clearBotCreatureSelection(); } catch { /* Storage is optional. */ } navigate('/bot-selection?mode=free', { replace: true }); }
  }, [valid, navigate]);
  if (!team || !valid) return <div className="wd wd-loading" role="status">{t('training.chooseCreatures')}</div>;
  return <PracticeMatch key={`${matchKey}-${mode}-${team.join('-')}`} team={team} mode={mode} gameId={`${prefix}-${matchKey}`}
    rulesOpen={!!routeState?.rulesFor}
    openRules={() => navigate({ pathname: location.pathname, search: location.search }, { state: { ...routeState, rulesFor: matchKey }, preventScrollReset: true })}
    resumeDuel={() => navigate(-1)} onReplay={() => {
    navigate('/bot-game?mode=free', { replace: true, state: { selectedCreatures: team } });
  }} />;
}
