import { useTrainingMotion } from '../../hooks/useTrainingMotion.js';
import { useActionLogLines } from '../../hooks/useActionLogLines.js';
import { ArenaHeader, DuelArena, PowerMedallion, TurnCallout } from '../game/DuelArena.js';
import ActionLog from '../game/ActionLog.js';
import { flattenHistory } from '../../utils/actionLog.js';
import type { ArenaProjection } from '../../utils/trainingMotion.js';
import { useTrainingAudio } from '../../hooks/useTrainingAudio.js';
import TrainingSoundControls from '../training/TrainingSoundControls.js';
import DuelTargetChoices from '../game/DuelTargetChoices.js';
import DuelEffectHistory from '../game/DuelEffectHistory.js';
import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { ArrowRight, Flag, History, Layers, Swords, Trophy, X } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { CompetitiveCommand } from '@mythicalb/wisdom-duel-engine';
import { useDirectCards } from '../../hooks/useDirectCards.js';
import { useMatchClock } from '../../hooks/useCompetitiveMatch.js';
import CardDetailOverlay from '../CardDetailOverlay.js';
import CardFaceByImage from '../CardFaceByImage.js';
import { DuelBoard } from '../training/TrainingBoard.js';
import type { DisplayCard } from '../training/TrainingCard.js';
import TrainingDialog from '../training/TrainingDialog.js';
import PlayCardFace from '../training/PlayCardFace.js';
import { DuelTrays, type TrayTab } from '../training/TrainingTrays.js';
import { getCardPresentation } from '../../utils/digitalCards.js';
import { localizeCardName, localizePendingChoice, localizePendingPrompt } from '../../i18n/engineText.js';
function LiveHeader({ projection, onRules, children }: { projection: ArenaProjection; onRules: () => void; children: ReactNode }) {
  const { t } = useTranslation();
  const remaining = useMatchClock(projection);
  const running = projection.clock.runningPlayerId;
  const seconds = running ? Math.ceil(remaining(running) / 1000) : 0;
  const time = Math.floor(seconds / 60) + ':' + String(seconds % 60).padStart(2, '0');
  return <ArenaHeader onRules={onRules} clock={projection.outcome ? undefined : projection.clock.suspendedAt ? t('competitive.clockPaused') : time}
    warning={running && !projection.clock.suspendedAt && seconds <= 10 ? seconds <= 5 ? 'red' : 'amber' : undefined}>{children}</ArenaHeader>;
}

function useStartCountdown(startsAt: string | undefined, serverNow: string) {
  const [offset, setOffset] = useState(0);
  useEffect(() => {
    setOffset(0);
    if (!startsAt || Date.parse(startsAt) + 650 < Date.parse(serverNow)) return;
    const anchor = performance.now();
    const timer = window.setInterval(() => {
      const elapsed = performance.now() - anchor;
      setOffset(elapsed);
      if (Date.parse(serverNow) + elapsed >= Date.parse(startsAt) + 650) clearInterval(timer);
    }, 80);
    return () => clearInterval(timer);
  }, [startsAt, serverNow]);
  if (!startsAt) return null;
  const left = Date.parse(startsAt) - Date.parse(serverNow) - offset;
  return left > 0 ? Math.ceil(left / 1000) : left > -650 ? 'Go!' : null;
}

/** Stable outcome keys; `t(outcomeReasons[reason])` resolves the copy at render time. */
const outcomeReasons = {
  timeout: 'competitive.outcome.timeout',
  resign: 'competitive.outcome.resign',
  power: 'competitive.outcome.power',
  draw: 'competitive.outcome.draw',
} as const;

export default function ChallengeArena({ projection, playerId, lobbyPath, casualDuel = false, sending = false, retryable = false, error = '', send, observer, callControls, ratingResult }: {
  projection: ArenaProjection; playerId?: string; lobbyPath: string; casualDuel?: boolean; sending?: boolean; retryable?: boolean;
  ratingResult?: {before: number; after: number; position: number} | null;
  callControls?: ReactNode; error?: string; send?: (command?: CompetitiveCommand) => Promise<unknown>;
  observer?: { turnLabel: string; latest: string; history: ReactNode };
}) {
  const seat = playerId ?? projection.players[0].id;
  const { t } = useTranslation();
  const modeKey = casualDuel ? 'competitive.mode.casual' : projection.mode === 'wager' ? (projection.clock.reconnectUsed ? 'competitive.mode.hardcore' : 'competitive.mode.wager') : projection.mode === 'league' && !lobbyPath.startsWith('/challenge') ? 'competitive.mode.league' : 'competitive.mode.weekly';
  const mode = t(modeKey);
  const lobbyKey = observer ? 'competitive.lobby.liveDuels' : casualDuel ? 'competitive.lobby.playerDuels' : projection.mode === 'wager' ? 'competitive.lobby.wagers' : 'competitive.lobby.standings';
  const lobbyLabel = t(lobbyKey);
  const [tab, setTab] = useState<TrayTab>('market');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [inspection, setInspection] = useState<DisplayCard | null>(null);
  const [dialog, setDialog] = useState<'history' | 'discard' | 'resign' | 'sound' | 'language' | 'rules' | null>(null);
  const [resultDismissed, setResultDismissed] = useState(false);
  const closeInspection = useCallback(() => setInspection(null), []);
  const direct = useDirectCards();
  const mine = projection.players.find(player => player.id === seat)!;
  const rival = projection.players.find(player => player.id !== seat)!;
  const hand = mine.hand.visibility === 'visible' ? mine.hand.cards : [];
  const selected = hand.find(card => card.instanceId === selectedId);
  const root = useRef<HTMLDivElement>(null);
  const layer = useRef<HTMLDivElement>(null);
  const audio = useTrainingAudio(false);
  const motion = useTrainingMotion(projection, root, layer, `${tab}:${direct}`, false, audio.presentation, !observer, observer ? 'spectator' : seat);
  const logLines = useActionLogLines(root);
  const { outcome, pendingEffect: pending } = projection;
  const suspended = Boolean(projection.clock.suspendedAt);
  const countdown = useStartCountdown(projection.clock.startsAt, projection.serverNow);
  const pregame = projection.clock.waitingForBoards || typeof countdown === 'number';
  const choosing = projection.decisionPlayerId ?? (!pregame && !suspended && !outcome ? projection.clock.runningPlayerId : null);
  const canConcede = Boolean(send) && !observer && !outcome && !suspended && !pregame;
  const concede = canConcede && <button type="button" className="wd-icon-button" aria-label={t('competitive.aria.concede')}
    title={t('competitive.aria.concede')} disabled={sending || retryable} onClick={() => setDialog('resign')}><Flag size={17} /></button>;
  const canDecide = dialog !== 'resign' && !pregame && Boolean(send) && !observer && !sending && !retryable && !suspended && !outcome && choosing === playerId;
  const canAct = canDecide && !pending && projection.phase === 'action' && projection.currentPlayerId === playerId;
  const actionsLeft = Math.max(0, projection.actionsPerTurn - projection.actionsTakenThisTurn);
  const canSpend = canAct && actionsLeft > 0;
  const hasResultDialog = Boolean(outcome && !resultDismissed && !retryable && !motion.presenting);
  const hasPendingDialog = !observer && Boolean(pending && !inspection && !outcome && !suspended);
  const activeSide = pregame || outcome || suspended || !choosing ? undefined : choosing === seat ? 'player' : 'opponent';
  const selectedHint = selected && (getCardPresentation(selected, 0, t).current.kind === 'damage'
    ? t('competitive.hint.creatureTarget', { name: selected.name })
    : t('competitive.hint.creatureAny', { name: selected.name }));
  const message = error || observer?.latest || (outcome ? t('competitive.status.duelOver') : suspended ? t('competitive.status.clocksPaused') : pending ? t('competitive.status.chooseTarget') : !canAct ? t('competitive.status.waitingOpponent') : selectedHint || t('competitive.status.marketHint'));

  const play = async (command: CompetitiveCommand) => {
    if (!send || observer) return;
    motion.finish();
    motion.capture();
    const status = await send(command);
    if (status === 'accepted' || status === 'duplicate') setSelectedId(null);
  };

  const myTurn = projection.currentPlayerId === seat;
  const lights = { remaining: actionsLeft, total: projection.actionsPerTurn };
  const turnLabel = observer?.turnLabel ?? (outcome ? t('competitive.turnLabel.complete') : suspended ? t('competitive.turnLabel.paused') : pregame ? t('competitive.turnLabel.ready') : pending || choosing !== projection.currentPlayerId ? (choosing === seat ? t('competitive.turnLabel.yourDecision') : t('competitive.turnLabel.opponentDecision')) : myTurn ? t('competitive.turnLabel.yourTurn') : t('competitive.turnLabel.opponentTurn'));
  const title = observer ? t('competitive.title.spectating', { mode }) : t('competitive.title.arena', { mode: modeKey === 'competitive.mode.weekly' ? t('competitive.mode.weeklyTitle') : mode });
  return <DuelArena root={root} layer={layer} direct={direct} activeSide={activeSide} unlock={audio.unlock} title={title} announcement={motion.announcement}
    header={<LiveHeader projection={projection} onRules={() => setDialog('rules')}>
      {callControls}
      <TrainingSoundControls preferences={audio.preferences} update={audio.update} error={audio.error} play={audio.presentation.play}
        open={dialog === 'sound' && !inspection} onOpen={() => setDialog('sound')} onClose={() => setDialog(null)}
        languageOpen={dialog === 'language' && !inspection} onOpenLanguage={() => setDialog('language')} onCloseLanguage={() => setDialog(null)} />
    </LiveHeader>}>
    {!suspended && !outcome && (pregame || countdown === 'Go!') && <div className="wd-start-overlay" role="status"><strong>{projection.clock.waitingForBoards ? t('competitive.waitingBothPlayers') : countdown === 'Go!' ? t('competitive.go') : countdown}</strong></div>}
    <div className="wd-game-layout">
      <DuelBoard player={mine} opponent={rival} opponentLabel={t('competitive.boardOpponentLabel')} direct={direct} onInspect={setInspection}
        guidance={direct ? t('competitive.boardGuidanceTap') : undefined}
        hud={{
          player: <PowerMedallion owner={seat} side="player" label={observer ? t('tray.playerN', { index: 1 }) : t('game.your')} power={mine.power} actions={myTurn && !outcome ? lights : undefined} />,
          opponent: <PowerMedallion owner={rival.id} side="opponent" label={observer ? t('tray.playerN', { index: 2 }) : t('competitive.opponentSeat')} power={rival.power} handSize={rival.hand.count} actions={!myTurn && !outcome ? lights : undefined} />,
          turn: <TurnCallout turn={projection.turn} playerId={choosing ?? projection.currentPlayerId} label={turnLabel} complete={!!outcome}
            prompt={projection.clock.reconnectFor ? (projection.clock.reconnectFor === seat ? t('competitive.prompt.reconnectYou') : t('competitive.prompt.reconnectOpponent')) : (pending ? localizePendingPrompt(t, pending) : '') || (choosing !== projection.currentPlayerId && !pregame && !outcome ? t('competitive.prompt.waitingResponse') : '')} />,
        }}
        creatureAction={observer ? undefined : (creature, knowledge) => {
          const handInstanceId = selected?.instanceId;
          const valid = canSpend && (Boolean(handInstanceId) || (creature.rotation ?? 0) < 270);
          return {
            playing: Boolean(handInstanceId),
            label: selected ? t('board.playOn', { card: localizeCardName(t, selected.id, selected.name), creature: localizeCardName(t, creature.id, creature.name) }) : t('board.rotateName', { creature: localizeCardName(t, creature.id, creature.name) }),
            replacement: selected ? knowledge?.name : undefined,
            highlighted: valid && Boolean(selected),
            valid,
            onActivate: () => {
              if (valid) void play(handInstanceId
                ? { type: 'summon_knowledge', creatureId: creature.id, handInstanceId }
                : { type: 'rotate_creature', creatureId: creature.id });
            },
          };
        }}
        knowledgeAction={observer ? undefined : (creature, card) => ({
          label: t('competitive.rotateKnowledgeName', { name: localizeCardName(t, card.id, card.name) }),
          reason: t('competitive.rotateKnowledgeName', { name: localizeCardName(t, card.id, card.name) }),
          valid: canSpend && Boolean(card.instanceId),
          onActivate: () => {
            if (canSpend && card.instanceId) void play({ type: 'rotate_knowledge', creatureId: creature.id, fieldInstanceId: card.instanceId });
          },
        })} />
      <DuelTrays playerId={seat} hiddenHands={observer ? [mine.hand.count, rival.hand.count] : undefined} marketList hand={hand} market={projection.market} deckCount={projection.deckCount} tab={tab}
        setTab={setTab} selectedId={selected?.instanceId ?? null} direct={direct} onInspect={setInspection}
        cardAction={observer ? undefined : (card, inMarket) => ({
          label: t(inMarket ? 'tray.drawName' : 'tray.selectName', { name: localizeCardName(t, card.id, card.name) }),
          valid: canSpend && Boolean(card.instanceId),
          pressed: inMarket ? undefined : card.instanceId === selectedId,
          onActivate: () => {
            if (!canSpend || !card.instanceId) return;
            if (inMarket) void play({ type: 'draw_knowledge', marketInstanceId: card.instanceId });
            else setSelectedId(previous => previous === card.instanceId ? null : card.instanceId!);
          },
        })} />
    </div>
    <footer className="wd-actionbar">
      <div className="wd-action-context">

        <p className={error ? 'wd-error' : motion.summary && !selected && !pending ? 'wd-idle-hint' : undefined} role={error ? 'alert' : 'status'}>{message}</p>
        <ActionLog entries={flattenHistory(motion.history, 8)} lines={logLines} />
        <div className="wd-action-meta">
          <span>{canAct ? t('competitive.actionsLeft', { left: actionsLeft, total: projection.actionsPerTurn }) : mode}</span>

        </div>
      </div>
      <div className="wd-action-buttons">
        <Link to={lobbyPath} className="wd-icon-button" aria-label={lobbyLabel} title={lobbyLabel}>{casualDuel ? <Swords size={18} /> : <Trophy size={18} />}</Link>
        {selected ? <button type="button" className="wd-icon-button" aria-label={t('competitive.aria.cancelSelection')} onClick={() => setSelectedId(null)}><X size={18} /></button> : null}
        <button type="button" className="wd-discard-button" data-motion-anchor="discard" aria-label={t('competitive.aria.discard')} onClick={() => setDialog('discard')}><Layers size={17} /><span>{projection.discardPile.length}</span><span className="wd-discard-label">{t('competitive.aria.discardLabel')}</span></button>
        <button type="button" className="wd-icon-button" aria-label={t('table.gameHistory')} onClick={() => setDialog('history')}><History size={18} /></button>
        {!hasPendingDialog && concede}
        {observer ? null : retryable ? <button type="button" className="wd-button wd-button-primary" disabled={sending} onClick={() => void send?.()}>{t('competitive.aria.retry')}</button>
          : outcome ? <button type="button" className="wd-button wd-button-primary" onClick={() => setResultDismissed(false)}>{t('competitive.aria.viewResult')}</button>
            : <button type="button" className="wd-button wd-button-primary" disabled={!canAct} onClick={() => void play({ type: 'end_turn' })}>{t('history.endTurn')} <ArrowRight size={16} /></button>}
      </div>
    </footer>
    <div className="wd-match-links"><Link className="wd-text-button" to={lobbyPath}>{lobbyLabel}</Link>
      {!observer && !outcome && <Link className="wd-text-button" to={`/watch/${projection.matchId}`} target="_blank" rel="noopener noreferrer">{t('competitive.aria.spectatorView')}</Link>}
      <span>{t('competitive.playHubSuffix', { mode })}</span></div>

    {hasResultDialog && outcome ? <TrainingDialog title={observer ? observer.turnLabel : outcome.winnerId === null ? t('competitive.result.draw') : outcome.winnerId === playerId ? t('competitive.result.victory') : t('competitive.result.defeat')} onClose={() => setResultDismissed(true)}>
      {ratingResult && <p>{t('competitive.result.elo', { after: Math.round(ratingResult.after), delta: `${ratingResult.after >= ratingResult.before ? '+' : ''}${Math.round(ratingResult.after) - Math.round(ratingResult.before)}`, position: ratingResult.position })}</p>}
      <p>{projection.clock.turnMs && outcome.reason === 'timeout' ? t('competitive.outcome.timeoutTurns') : t(outcomeReasons[outcome.reason])}</p>
      <div className="wd-dialog-actions">
        <Link className="wd-button wd-button-primary" to={lobbyPath}>{lobbyLabel}</Link>
        {!observer && <Link className="wd-button" to={`/replay/${projection.matchId}`}>{t('competitive.result.replay')}</Link>}
      </div>
    </TrainingDialog> : null}

    {hasPendingDialog && pending ? <section className="wd-live-choice" aria-label={t('competitive.pending.aria')}>
      <div className="wd-choice-heading"><p>{localizePendingPrompt(t, pending)}</p>{concede}</div>
      <DuelTargetChoices view={projection} board={root} className="wd-effect-choices">{pending.choices.map((choice, index) => {
        const handDiscard = pending.type === 'chooseOpponentHandDiscard' && choice.kind === 'hand';
        return <button type="button" key={choice.key} data-choice-index={index} className="wd-effect-choice"
          aria-label={handDiscard ? t('competitive.pending.discardChoiceAria', { name: localizePendingChoice(t, choice) }) : undefined}
          disabled={!canDecide} onClick={() => void play({ type: 'resolve_pending_effect', effectId: pending.id, choiceKey: choice.key })}>
          {handDiscard && <span className="wd-discard-option-art" aria-hidden="true">
            {choice.image ? <CardFaceByImage src={choice.image} alt="" />
              : <img src="/images/spells/back-360.webp" alt="" />}
          </span>}
          {localizePendingChoice(t, choice)}
        </button>;
      })}</DuelTargetChoices>
      {pending.optional ? <button type="button" className="wd-button" disabled={!canDecide} onClick={() => void play({ type: 'resolve_pending_effect', effectId: pending.id, skip: true })}>{t('competitive.pending.skip')}</button> : null}
      {error ? <p role="alert">{error}</p> : null}
      {observer ? null : retryable ? <button type="button" className="wd-button wd-button-primary" disabled={sending} onClick={() => void send?.()}>{t('competitive.aria.retry')}</button> : null}
    </section> : null}

    {canConcede && dialog === 'resign' ? <TrainingDialog title={t('competitive.resign.title')} onClose={() => setDialog(null)}>
      <p>{projection.mode === 'wager' ? t('competitive.resign.wager') : t('competitive.resign.normal')}</p>
      <div className="wd-dialog-actions"><button type="button" className="wd-button wd-button-primary" disabled={sending || retryable}
        onClick={() => { setDialog(null); void play({ type: 'resign' }); }}>{t('competitive.resign.confirm')}</button></div>
    </TrainingDialog> : null}

    {!hasPendingDialog && !hasResultDialog && dialog === 'discard' ? <TrainingDialog title={t('competitive.discard.title')} onClose={() => setDialog(null)}>
      <p>{projection.discardPile.length ? t('competitive.discard.hasCards') : t('competitive.discard.empty')}</p>
      <div className="wd-discard-grid">{[...projection.discardPile].reverse().map(card => <button type="button" key={card.instanceId} className="wd-discard-card"
        aria-label={t('competitive.discard.inspectAria', { name: localizeCardName(t, card.id, card.name) })} onClick={() => { setDialog(null); setInspection(card); }}><PlayCardFace card={card} /><span>{localizeCardName(t, card.id, card.name)}</span></button>)}</div>
    </TrainingDialog> : null}

    {!hasPendingDialog && !hasResultDialog && dialog === 'history' ? <TrainingDialog title={t('table.gameHistory')} onClose={() => setDialog(null)}>
      {observer ? observer.history : <DuelEffectHistory events={projection.events} viewer={seat} />}
    </TrainingDialog> : null}
    {dialog === 'rules' && <TrainingDialog title={t('competitive.rules.title')} onClose={() => setDialog(null)}>
      <p>{t('competitive.rules.intro')}</p>
      <p>{t('competitive.rules.defense')}</p>
      <p>{t('competitive.rules.actions')}</p>
      <p>{projection.clock.turnMs ? t('competitive.rules.timed', { seconds: projection.clock.turnMs / 1000 }) + (projection.clock.reconnectUsed ? t('competitive.rules.hardcore') : '') : t('competitive.rules.untimed')}</p>
      <Link className="wd-button" to="/how-to-play" target="_blank" rel="noopener">{t('competitive.rules.fullRules')}</Link>
    </TrainingDialog>}
    <CardDetailOverlay card={inspection} open={Boolean(inspection) && !hasResultDialog} onClose={closeInspection} contextLabel={t('competitive.cardDetails')} />
  </DuelArena>;
}
