import { useCallback, useEffect, useRef, useState } from 'react';
import {
  COMMAND_PROTOCOL_V2,
  validateCompetitiveEnvelope,
  type CompetitiveCommand,
  type CompetitiveCommandEnvelope,
  type CompetitiveProjection,
} from '@mythicalb/wisdom-duel-engine';
import { competitive, competitiveErrorCode, type CompetitiveErrorCode, type WisdomMatchResponse } from '../services/competitiveService.js';
import { playHubSupabase } from '../services/mythicalClient.js';

export function useCompetitiveMatch(matchId: string, playerId: string) {
  const [data, setData] = useState<WisdomMatchResponse | null>(null),
    [error, setError] = useState<CompetitiveErrorCode | ''>(''),
    [sending, setSending] = useState(false),
    [retryable, setRetryable] = useState(false);
  const current = useRef<WisdomMatchResponse | null>(null),
    pending = useRef<CompetitiveCommandEnvelope | null>(null),
    alive = useRef(false),
    epoch = useRef(0),
    busy = useRef(false);
  const storageKey = `wisdom-command-v2:${playerId}:${matchId}`;
  const accept = useCallback((next: WisdomMatchResponse) => {
    if (!alive.current) return;
    const old = current.current;
    if (old && Date.parse(next.serverNow) < Date.parse(old.serverNow)) return;
    if (old?.projection && next.projection && next.projection.stateVersion < old.projection.stateVersion)
      return;
    if (pending.current && next.projection && next.projection.stateVersion > pending.current.expectedVersion && !busy.current) {
      pending.current = null;
      try { sessionStorage.removeItem(storageKey); } catch { /* Optional storage. */ }
      setRetryable(false);
      setError('');
    }
    current.current = next;
    setData(next);
  }, [storageKey]);
  const refresh = useCallback(async () => {
    const generation = epoch.current;
    try {
      const next = await competitive.projection(matchId);
      if (generation !== epoch.current || !alive.current) return;
      accept(next);
      if (!pending.current) setError('');
    } catch (cause) {
      if (alive.current && generation === epoch.current) setError(competitiveErrorCode(cause));
    }
  }, [matchId, accept]);
  useEffect(() => {
    const generation = epoch.current + 1;
    epoch.current = generation;
    alive.current = true;
    busy.current = false;
    setSending(false);
    current.current = null;
    setData(null);
    pending.current = null;
    setRetryable(false);
    try {
      const saved = sessionStorage.getItem(storageKey);
      if (saved) {
        pending.current = validateCompetitiveEnvelope(JSON.parse(saved));
        setRetryable(true);
      }
    } catch {
      try {
        sessionStorage.removeItem(storageKey);
      } catch {
        /* Optional storage. */
      }
    }
    void refresh();
    const timer = window.setInterval(() => void refresh(), 3000);
    const reconnect = () => void refresh();
    window.addEventListener('online', reconnect);
    window.addEventListener('focus', reconnect);
    const channel = playHubSupabase
      .channel(`wisdom-projection:${matchId}:${playerId}`)
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'wisdom_duel_player_projections',
          filter: `player_id=eq.${playerId}`,
        },
        () => void refresh(),
      )
      .subscribe();
    return () => {
      epoch.current = generation + 1;
      alive.current = false;
      clearInterval(timer);
      window.removeEventListener('online', reconnect);
      window.removeEventListener('focus', reconnect);
      void playHubSupabase.removeChannel(channel);
    };
  }, [matchId, playerId, storageKey, refresh]);
  // Ask the authority to resolve the deadline, even if the other player has left.
  const projection = data?.projection;
  const waiting = Boolean(projection?.clock.waitingForBoards && !projection.clock.suspendedAt && data?.match.status === 'playing');
  const ready = Boolean(data?.match.boardReady);
  useEffect(() => {
    if (!waiting) return;
    let live = true;
    let pendingRead = false;
    let acknowledged = ready;
    const update = async () => {
      if (pendingRead || document.hidden) return;
      pendingRead = true;
      try {
        if (!acknowledged) {
          await competitive.invoke('selection', {action: 'board_ready', matchId});
          acknowledged = true;
        }
        if (live) await refresh();
      } catch (cause) {
        if (live) setError(competitiveErrorCode(cause));
      } finally { pendingRead = false; }
    };
    void update();
    const poll = window.setInterval(update, 500);
    document.addEventListener('visibilitychange', update);
    return () => { live = false; clearInterval(poll); document.removeEventListener('visibilitychange', update); };
  }, [waiting, ready, matchId, refresh]);
  useEffect(() => {
    const clock = projection?.clock;
    const seat = clock?.runningPlayerId;
    if (!projection || !clock?.turnMs || !seat || clock.waitingForBoards || clock.suspendedAt || projection.outcome) return;
    const remaining = Math.max(Date.parse(clock.updatedAt), Date.parse(clock.startsAt ?? clock.updatedAt)) + clock.remainingMs[seat] - Date.parse(projection.serverNow);
    const generation = epoch.current;
    const timer = window.setTimeout(() => {
      void competitive.invoke<WisdomMatchResponse>('command', { action: 'projection', matchId })
        .then(next => { if (generation === epoch.current) accept(next); })
        .catch(() => { /* The regular projection refresh and server reconciler also recover a lost connection. */ });
    }, Math.max(250, remaining + 100));
    return () => window.clearTimeout(timer);
  }, [projection, matchId, accept]);
  const submit = useCallback(
    async (command?: CompetitiveCommand) => {
      if (busy.current || !alive.current) return;
      const generation = epoch.current;
      const projection = current.current?.projection;
      if (!pending.current) {
        if (!projection || !command) return;
        pending.current = {
          protocolVersion: COMMAND_PROTOCOL_V2,
          matchId,
          commandId: crypto.randomUUID(),
          expectedVersion: projection.stateVersion,
          command,
        };
        try {
          sessionStorage.setItem(storageKey, JSON.stringify(pending.current));
        } catch {
          /* Retain the same command in memory when storage is unavailable. */
        }
      }
      busy.current = true;
      setSending(true);
      setError('');
      try {
        const response = await competitive.command(pending.current);
        if (generation !== epoch.current || !alive.current) return;
        if (current.current && response.projection)
          accept({
            ...current.current,
            projection: response.projection,
            serverNow: response.projection.serverNow,
          });
        pending.current = null;
        try {
          sessionStorage.removeItem(storageKey);
        } catch {
          /* No persistent copy was written. */
        }
        if (alive.current) {
          setRetryable(false);
          if (response.status === 'version_conflict')
            setError('version_conflict');
        }
        await refresh();
        return response.status;
      } catch (cause) {
        if (generation !== epoch.current || !alive.current) return;
        const code = cause && typeof cause === 'object' && 'code' in cause ? String(cause.code) : '';
        const uncertain = ['connection_failed', 'retry_command', 'internal_error'].includes(code) || !code;
        if (!uncertain) {
          pending.current = null;
          try {
            sessionStorage.removeItem(storageKey);
          } catch {
            /* optional storage */
          }
        }
        if (alive.current) {
          setRetryable(uncertain);
          setError(competitiveErrorCode(cause));
        }
      } finally {
        if (generation === epoch.current) {
          busy.current = false;
          if (alive.current) setSending(false);
        }
      }
    },
    [matchId, storageKey, accept, refresh],
  );
  return { data, error, sending, retryable, refresh, submit };
}

export function useMatchClock(projection: Pick<CompetitiveProjection, 'clock' | 'serverNow'> | null) {
  const anchor = useRef(performance.now()),
    [elapsed, setElapsed] = useState(0);
  useEffect(() => {
    anchor.current = performance.now();
    setElapsed(0);
    const timer = setInterval(() => setElapsed(performance.now() - anchor.current), 250);
    return () => clearInterval(timer);
  }, [projection?.clock.updatedAt, projection?.serverNow]);
  return (id: string) =>
    Math.max(
      0,
      (projection?.clock.remainingMs[id] ?? 0) -
        (projection?.clock.runningPlayerId === id && !projection.clock.suspendedAt && !projection.clock.waitingForBoards ? Math.max(0, elapsed + Date.parse(projection.serverNow) - Math.max(Date.parse(projection.clock.updatedAt), Date.parse(projection.clock.startsAt ?? projection.clock.updatedAt))) : 0),
    );
}
