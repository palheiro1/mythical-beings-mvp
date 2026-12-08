import { useCallback, useContext, useMemo, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useParams } from 'react-router-dom';
import type { TFunction } from 'i18next';
import { AuthContext } from '../context/AuthContext.js';
import SpectatorCall from '../components/competition/SpectatorCall.js';
import ChallengeArena from '../components/competition/ChallengeArena.js';
import type { ArenaProjection } from '../utils/trainingMotion.js';
import { PageShell } from '../components/ui/index.js';
import { useSpectatorFeed } from '../hooks/useSpectatorFeed.js';
import { readWatchedDuel, type PublicCard, type Seat, type SpectatorSide, type WatchedDuel } from '../services/spectatorService.js';
import { getDisplayCardById } from '../utils/cardCatalog.js';

const playerName = (t: TFunction, seat: Seat) => t('common.playerShort', { id: seat + 1 });
const finished = (frame: WatchedDuel | null) => frame?.status === 'finished';
function visibleCard(card: PublicCard) {
  const base = getDisplayCardById(card.id);
  return base && { ...base, rotation: card.rotation, ...(card.wisdom === undefined ? {} : { currentWisdom: card.wisdom }) };
}
function boardSide(side: SpectatorSide, seat: Seat) {
  return {
    id: String(seat), power: side.power, hand: { visibility: 'hidden' as const, count: side.handCount },
    creatures: side.creatures.flatMap(card => {
      const face = visibleCard(card);
      return face && 'passiveAbility' in face ? [face] : [];
    }),
    field: side.field.map(slot => {
      const face = slot.knowledge && visibleCard(slot.knowledge);
      return { creatureId: slot.creatureId, knowledge: face && 'cost' in face ? face : null };
    }),
  };
}
function turnLabel(t: TFunction, frame: WatchedDuel): string {
  if (frame.outcome) return frame.outcome.winner === null ? t('competitive.result.draw') : t('spectatorMatch.wins', { player: playerName(t, frame.outcome.winner) });
  if (frame.status === 'suspended') return t('competitive.turnLabel.paused');
  if (frame.choosing && frame.clock.runningSeat !== null) return t('spectatorMatch.choosing', { player: playerName(t, frame.clock.runningSeat) });
  return t('spectatorMatch.turnOf', { player: playerName(t, frame.currentSeat) });
}
function playLabel(t: TFunction, event: WatchedDuel['events'][number]) {
  const who = event.seat === null ? '' : playerName(t, event.seat) + ' ';
  const card = event.creatureId ? getDisplayCardById(event.creatureId)?.name : undefined;
  switch (event.kind) {
    case 'initialize': return t('spectatorMatch.event.initialize');
    case 'rotate_creature': return card ? t('spectatorMatch.event.rotateCard', { who, card }) : t('spectatorMatch.event.rotate', { who });
    case 'summon_knowledge': return card ? t('spectatorMatch.event.knowledgePlayOn', { who, card }) : t('spectatorMatch.event.knowledgePlay', { who });
    case 'rotate_knowledge': return card ? t('spectatorMatch.event.knowledgeRotateOn', { who, card }) : t('spectatorMatch.event.knowledgeRotate', { who });
    case 'draw_knowledge': return t('spectatorMatch.event.drawMarket', { who });
    case 'resolve_pending_effect': return t('spectatorMatch.event.resolveEffect', { who });
    case 'turn_timeout': return t('spectatorMatch.event.turnTimeout', { who });
    case 'end_turn': return t('spectatorMatch.event.endTurn', { who });
    case 'resign': return t('spectatorMatch.event.resign', { who });
    case 'timeout': return t('spectatorMatch.event.timeout');
    case 'suspend': return t('spectatorMatch.event.suspend');
    case 'resume': return t('spectatorMatch.event.resume');
    default: return t('spectatorMatch.event.default');
  }
}

function spectatorBoard(frame: WatchedDuel): ArenaProjection {
  const pile = (cards: PublicCard[], zone: string) => cards.flatMap((card, index) => {
    const face = visibleCard(card);
    return face && 'cost' in face ? [{ ...face, instanceId: zone + '-' + index }] : [];
  });
  const reason = frame.outcome?.reason;
  return {
    matchId: frame.matchId, mode: frame.kind === 'weekly' ? 'casual' : frame.kind, stateVersion: frame.version,
    players: [boardSide(frame.players[0], 0), boardSide(frame.players[1], 1)], market: pile(frame.market, 'market'),
    discardPile: pile(frame.discard, 'discard'), deckCount: frame.deckCount, pendingEffect: null,
    currentPlayerId: String(frame.currentSeat), decisionPlayerId: frame.clock.runningSeat === null ? null : String(frame.clock.runningSeat),
    serverNow: frame.serverNow, turn: frame.turn, phase: frame.status === 'finished' ? 'gameOver' : frame.phase === 'knowledge' ? 'knowledge' : 'action',
    actionsPerTurn: frame.actionsPerTurn, actionsTakenThisTurn: frame.actionsPerTurn - frame.actionsLeft,
    clock: { updatedAt: frame.clock.updatedAt, startsAt: frame.clock.startsAt ?? undefined, waitingForBoards: frame.clock.waitingForBoards,
      reconnectFor: frame.clock.reconnectSeat == null ? undefined : String(frame.clock.reconnectSeat), turnMs: frame.clock.turnMs ?? undefined,
      runningPlayerId: frame.clock.runningSeat === null ? null : String(frame.clock.runningSeat),
      suspendedAt: frame.status === 'suspended' ? frame.clock.updatedAt : null,
      remainingMs: { 0: frame.clock.remainingMs[0], 1: frame.clock.remainingMs[1] } },
    outcome: frame.outcome && { reason: reason === 'resign' || reason === 'timeout' || reason === 'draw' ? reason : 'power',
      winnerId: frame.outcome.winner === null ? null : String(frame.outcome.winner), finishedAt: frame.serverNow },
    events: [...frame.events].reverse().flatMap(event => {
      if (!event.cues?.length || event.kind === 'initialize') return [];
      return [{ sequence: event.sequence, actorId: event.seat === null ? null : String(event.seat), at: frame.serverNow,
        type: event.kind, cues: event.cues }];
    }),
  };
}

function Board({ frame }: { frame: WatchedDuel }) {
  const { t } = useTranslation();
  const projection = useMemo(() => spectatorBoard(frame), [frame]);
  const session = useContext(AuthContext)?.session;
  return <ChallengeArena projection={projection} lobbyPath="/watch" casualDuel={frame.kind === 'casual'}
    callControls={session?.user.id && !session.user.is_anonymous && frame.kind === 'casual' && frame.status === 'playing'
      ? <SpectatorCall key={frame.matchId + session.user.id} matchId={frame.matchId} /> : null}
    observer={{ turnLabel: turnLabel(t, frame), latest: frame.events[0] ? playLabel(t, frame.events[0]) : t('spectatorMatch.watching'),
      history: <ol className="wd-history">{frame.events.map(event => <li key={event.sequence}>{playLabel(t, event)}</li>)}</ol> }} />;
}

function Watch({ matchId }: { matchId: string }) {
  const { t } = useTranslation();
  const latest = useRef<WatchedDuel | null>(null);
  const read = useCallback(async () => {
    const frame = await readWatchedDuel(matchId);
    if (frame && latest.current && frame.version < latest.current.version) return latest.current;
    latest.current = frame;
    return frame;
  }, [matchId]);
  const { data, error, refresh } = useSpectatorFeed('wisdom-watch:' + matchId, read, finished);
  if (data) return <>{error && <div role="alert">{t('spectatorMatch.reconnecting')}</div>}<Board frame={data} /></>;
  return <PageShell><Link className="text-cyan-200 underline" to="/watch">{t('competitive.lobby.liveDuels')}</Link>
    {error ? <div role="alert">{t('spectatorMatch.refreshError')} <button onClick={refresh}>{t('spectatorMatch.reconnect')}</button></div> :
      <p role="status">{data === null ? t('spectatorMatch.notLive') : t('spectatorMatch.connecting')}</p>}
  </PageShell>;
}

export default function SpectatorMatch() {
  const { t } = useTranslation();
  const { matchId = '' } = useParams();
  if (!/^[\da-f]{8}(?:-[\da-f]{4}){3}-[\da-f]{12}$/i.test(matchId)) {
    return <PageShell><h1 className="text-2xl">{t('spectatorMatch.unavailable')}</h1><Link to="/watch" className="text-cyan-200 underline">{t('spectatorMatch.viewLive')}</Link></PageShell>;
  }
  return <Watch key={matchId} matchId={matchId}/>;
}
