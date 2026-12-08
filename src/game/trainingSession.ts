import { COMPETITIVE_CATALOG } from '@mythicalb/wisdom-duel-engine/competitive';
import { gameReducer, initializeGame } from './state.js';
import { createGameRandomState } from './random.js';
import { isValidAction, type RuleValidationResult } from './rules.js';
import type { EngineMessage } from '@mythicalb/wisdom-duel-engine/messages';
import type { GameAction, GameState } from './types.js';
import { GUIDED_TEAM, type TrainingMode } from '../utils/trainingMode.js';

export const GUIDED_CARD_ID = 'aerial1';
export const HUMAN_ID = 'local-player';
export const BOT_ID = 'bot';
export const BOT_TEAM = ['dudugera', 'lisovik', 'kappa'];
export type GuideStep = 'welcome' | 'draw' | 'rotate' | 'watch' | 'summon' | 'end' | 'wait-for-strike' | 'strike' | 'complete' | 'handoff' | 'free';
export type TrainingAction = Exclude<GameAction, { type: 'SET_GAME_STATE' | 'INITIALIZE_GAME' }>;
/** App-owned guide/error messages become stable codes, translated at the UI boundary. */
export type TrainingFeedbackCode = 'guideFollowLesson' | 'actionUnavailable';
/** Engine validation reasons are structured `engine.error.*` messages, translated at the UI boundary. */
export type TrainingFeedback =
  | { kind: 'code'; code: TrainingFeedbackCode }
  | { kind: 'engine'; message: EngineMessage };
export interface TrainingSession {
  game: GameState;
  guide: GuideStep;
  selectedId: string | null;
  feedback: TrainingFeedback | null;
  rejected: boolean;
  humanActions: number;
  resigned: boolean;
  tutorialCompleted: boolean;
  firstStrike?: { damage: number; before: number; after: number };
}
export type TrainingEvent =
  | { type: 'play'; action: TrainingAction }
  | { type: 'end-guided-turn' }
  | { type: 'select'; instanceId: string | null }
  | { type: 'start-guide' | 'show-bonus' | 'skip-guide' | 'continue' | 'resign' };

/** A prepared, reproducible practice deal; every subsequent move uses the real rules. */
export function createTrainingSession(team: string[], mode: TrainingMode, gameId: string): TrainingSession {
  const playerTeam = mode === 'guided' ? GUIDED_TEAM : team;
  const botTeam = [...new Set([...BOT_TEAM, ...COMPETITIVE_CATALOG])].filter(id => !playerTeam.includes(id)).slice(0, 3);
  const game = initializeGame({
    gameId, player1Id: HUMAN_ID, player2Id: BOT_ID,
    player1SelectedIds: playerTeam,
    player2SelectedIds: botTeam,
  }, mode === 'guided' ? createGameRandomState('42'.repeat(32)) : undefined);
  if (mode === 'guided') {
    const marketIndex = game.market.findIndex(card => card.id === GUIDED_CARD_ID);
    if (marketIndex >= 0) {
      [game.market[0], game.market[marketIndex]] = [game.market[marketIndex], game.market[0]];
    } else {
      const deckIndex = game.knowledgeDeck.findIndex(card => card.id === GUIDED_CARD_ID);
      if (deckIndex < 0) throw new Error('Tutorial card is missing from the catalog.');
      [game.market[0], game.knowledgeDeck[deckIndex]] = [game.knowledgeDeck[deckIndex], game.market[0]];
    }
  }
  return { game, guide: mode === 'guided' ? 'welcome' : 'free', selectedId: null,
    feedback: null, rejected: false, humanActions: 0, resigned: false, tutorialCompleted: false };
}

export type TrainingValidation = RuleValidationResult & { guide?: boolean };

export function validateTrainingAction(session: TrainingSession, action: TrainingAction): TrainingValidation {
  const validation = isValidAction(session.game, action);
  if (!validation.isValid) return validation;
  if (action.payload.playerId !== HUMAN_ID || session.guide === 'free' || action.type === 'RESOLVE_PENDING_EFFECT') return validation;
  const allowed =
    (session.guide === 'draw' && action.type === 'DRAW_KNOWLEDGE' && action.payload.knowledgeId === GUIDED_CARD_ID) ||
    (session.guide === 'rotate' && action.type === 'ROTATE_CREATURE' && action.payload.creatureId === 'tarasca') ||
    (session.guide === 'summon' && action.type === 'SUMMON_KNOWLEDGE' && action.payload.creatureId === 'tarasca' && action.payload.knowledgeId === GUIDED_CARD_ID) ||
    (session.guide === 'end' && action.type === 'END_TURN');
  // The lesson gate's message is app-owned: it returns a code the UI translates.
  return allowed ? validation : { isValid: false, guide: true };
}

export function trainingSessionReducer(session: TrainingSession, event: TrainingEvent): TrainingSession {
  if (event.type === 'end-guided-turn') {
    const pending = session.game.pendingEffect;
    if (session.guide !== 'end' || !pending?.optional || pending.promptMessage?.id !== 'engine.pending.tulpar_creature_rotate') return session;
    const skipped = trainingSessionReducer(session, { type: 'play', action: { type: 'RESOLVE_PENDING_EFFECT',
      payload: { playerId: HUMAN_ID, resolution: { effectId: pending.id, skip: true } } } });
    if (skipped.game.turn !== session.game.turn || skipped.game.pendingEffect || skipped.rejected) return skipped;
    const ended = trainingSessionReducer(skipped, { type: 'play', action: { type: 'END_TURN', payload: { playerId: HUMAN_ID } } });
    return { ...ended, game: { ...ended.game, presentationCues: [
      ...skipped.game.presentationCues ?? [], ...ended.game.presentationCues ?? [],
    ] } };
  }
  if (event.type === 'start-guide') return session.guide === 'welcome' ? { ...session, guide: 'draw' } : session;
  if (event.type === 'show-bonus') return session.guide === 'strike' ? { ...session, guide: 'complete', tutorialCompleted: true } : session;
  if (event.type === 'skip-guide') return { ...session, guide: 'handoff', selectedId: null, feedback: null, rejected: false };
  if (event.type === 'continue') return { ...session, guide: 'free', feedback: null, rejected: false };
  if (event.type === 'select') {
    const card = session.game.players[0].hand.find(item => item.instanceId === event.instanceId);
    if (event.instanceId && !card) return session;
    if (session.guide !== 'free' && event.instanceId && !(session.guide === 'summon' && card?.id === GUIDED_CARD_ID)) return session;
    return { ...session, selectedId: session.selectedId === event.instanceId ? null : event.instanceId, feedback: null, rejected: false };
  }
  if (session.game.phase === 'gameOver') return session;
  if (event.type === 'resign') return { ...session, resigned: true, selectedId: null,
    game: { ...session.game, winner: BOT_ID, phase: 'gameOver', pendingEffect: null, presentationCues: [],
      log: [...session.game.log, '@training.resigned'] } };

  if (event.type !== 'play') return session;
  const validation = validateTrainingAction(session, event.action);
  if (!validation.isValid) return { ...session,
    feedback: validation.guide ? { kind: 'code', code: 'guideFollowLesson' }
      : validation.reason ? { kind: 'engine', message: validation.reason }
        : { kind: 'code', code: 'actionUnavailable' },
    rejected: true };
  const game = gameReducer({ ...session.game, presentationCues: [] }, event.action);
  if (!game || game === session.game) return session;
  const human = event.action.payload.playerId === HUMAN_ID;
  let guide = session.guide;
  if (human) {
    if (guide === 'draw' && event.action.type === 'DRAW_KNOWLEDGE') guide = 'rotate';
    else if (guide === 'rotate' && event.action.type === 'ROTATE_CREATURE') guide = 'watch';
    else if (guide === 'summon' && event.action.type === 'SUMMON_KNOWLEDGE') guide = 'end';
    else if (guide === 'end' && event.action.type === 'END_TURN') guide = 'wait-for-strike';
  }
  let firstStrike = session.firstStrike;
  if (game.currentPlayerIndex === 0 && game.phase === 'action') {
    if (guide === 'watch') guide = 'summon';
    else if (guide === 'wait-for-strike') {
      const spellId = game.players[0].field.find(slot => slot.knowledge?.id === GUIDED_CARD_ID)?.knowledge?.instanceId;
      const hit = game.presentationCues?.find(cue => cue.kind === 'combat' && cue.source === `card:${spellId}` && cue.target === `power:${BOT_ID}`);
      if (hit) firstStrike = { damage: hit.amount ?? 0, before: session.game.players[1].power, after: game.players[1].power };
      guide = 'strike';
    }
  }
  const clearSelection = human && ['SUMMON_KNOWLEDGE', 'DRAW_KNOWLEDGE', 'END_TURN'].includes(event.action.type);
  return { ...session, game, guide, firstStrike, rejected: false, feedback: null,
    selectedId: clearSelection ? null : session.selectedId,
    humanActions: session.humanActions + (human && event.action.type !== 'END_TURN' ? 1 : 0),
  };
}
