import { useCallback, useLayoutEffect, useRef, useState, type RefObject } from 'react';
import { useTranslation } from 'react-i18next';
import { describeBoardMotion, describeMotion, duelId, duelMotion, type DuelView } from '../utils/trainingMotion.js';
import { playDuelMotion, snapshotBoard } from '../utils/duelMotionPlayer.js';
import { motionSounds } from '../audio/motionSound.js';
import type { SoundPresentation } from '../audio/trainingAudio.js';

export interface EffectEntry {
  turn: number;
  lines: string[];
}

/** Newest sequence number in a projection's event list (0 when there is none). */
function newestSequence(events: readonly { sequence: number }[]): number {
  return events.reduce((max, event) => Math.max(max, event.sequence), 0);
}

export function useTrainingMotion(
  game: DuelView,
  root: RefObject<HTMLDivElement | null>,
  layer: RefObject<HTMLDivElement | null>,
  layoutKey: string,
  paused: boolean,
  sound?: SoundPresentation,
  showPendingChoice = true,
  viewer = game.players[0].id,
) {
  const { t } = useTranslation();
  const previous = useRef(game);
  const before = useRef<ReturnType<typeof snapshotBoard>>(new Map());
  const player = useRef<ReturnType<typeof playDuelMotion> | null>(null);
  const audio = useRef(sound);
  audio.current = sound;
  const [announcement, setAnnouncement] = useState('');
  const [caption, setCaption] = useState<string | null>(null);
  const [history, setHistory] = useState<EffectEntry[]>([]);
  // Competitive projections carry their whole visible event list; remember the
  // newest event sequence that already became a history line. Comparing
  // sequences (not the list length) keeps lines from being lost when the
  // server trims or caps that list.
  const lastSequence = useRef(0);
  const [presenting, setPresenting] = useState(false);
  const capture = useCallback(() => {
    before.current = snapshotBoard(root.current);
  }, [root]);
  const finish = useCallback(() => {
    player.current?.cancel();
    player.current = null;
    audio.current?.stopEffects();
    setCaption(null);
    setPresenting(false);
  }, []);
  useLayoutEffect(() => {
    const media = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    const reset = () => {
      finish();
      capture();
    };
    const visibility = () => {
      if (document.hidden) reset();
    };
    window.addEventListener('resize', reset);
    window.addEventListener('scroll', reset, true);
    document.addEventListener('visibilitychange', visibility);
    media?.addEventListener('change', reset);
    return () => {
      finish();
      window.removeEventListener('resize', reset);
      window.removeEventListener('scroll', reset, true);
      document.removeEventListener('visibilitychange', visibility);
      media?.removeEventListener('change', reset);
    };
  }, [capture, finish]);
  useLayoutEffect(() => {
    finish();
    capture();
  }, [layoutKey, paused, finish, capture]);

  useLayoutEffect(() => {
    const last = previous.current;
    // A clock poll or duplicate acknowledgement is not a new move.
    if (
      'events' in game &&
      'events' in last &&
      game.matchId === last.matchId &&
      game.stateVersion <= last.stateVersion
    ) {
      if (!before.current.size) capture();
      // Events already in the projection are history, not news.
      lastSequence.current = Math.max(lastSequence.current, newestSequence(game.events));
      return;
    }
    const switched = duelId(last) !== duelId(game);
    if (switched) {
      finish();
      setHistory([]);
      setAnnouncement('');
      lastSequence.current = 0;
    }
    const steps = duelMotion(last, game, showPendingChoice);
    previous.current = game;
    if ('events' in game) {
      // A newly opened duel starts from its current sequence: only later moves are announced.
      if (switched) lastSequence.current = newestSequence(game.events);
      const lines = game.events
        .filter((event) => event.sequence > lastSequence.current)
        .flatMap((event) => (event.cues ?? []).map((cue) => describeMotion(cue, viewer, t)))
        .filter(Boolean);
      lastSequence.current = Math.max(lastSequence.current, newestSequence(game.events));
      // PublicMatchEvent carries no turn, so lines are stamped with the current
      // turn as an approximation (a move's own turn is not available here).
      if (lines.length) setHistory((entries) => [...entries, { turn: game.turn, lines }]);
    }
    const old = before.current;
    const next = snapshotBoard(root.current);
    before.current = next;
    if (!steps.length) return;
    const visible = (anchor: string) => old.has(anchor) || next.has(anchor);
    const lines = steps.map((step) => describeBoardMotion(step, viewer, visible, undefined, [], t));
    setAnnouncement(lines.join('. '));
    if (!('events' in game)) setHistory((entries) => [...entries, { turn: game.turn, lines }]);
    if (paused || document.hidden) return;
    if (player.current) finish();
    if (!layer.current || typeof layer.current.animate !== 'function') {
      steps.flatMap(motionSounds).forEach((cue) => audio.current?.play(cue));
      return;
    }
    const playback = playDuelMotion(layer.current, old, next, steps, audio.current, (index, preview, targets) => {
      setCaption(
        preview === undefined ? lines[index] : describeBoardMotion(steps[index], viewer, visible, preview, targets, t),
      );
    }, t);
    player.current = playback;
    setPresenting(true);
    void playback.finished
      .catch(() => {})
      .finally(() => {
        if (player.current !== playback) return;
        player.current = null;
        setCaption(null);
        setPresenting(false);
      });
  }, [game, root, layer, showPendingChoice, paused, capture, finish, viewer, t]);
  const lastEvent = 'events' in game ? game.events.at(-1) : undefined;
  const current = caption ?? announcement;
  const summary = current || lastEvent?.cues?.map((cue) => describeMotion(cue, viewer, t)).join('. ') || '';
  return { capture, announcement: current, summary, history, presenting, finish };
}
