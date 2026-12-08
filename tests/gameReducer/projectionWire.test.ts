import { describe, expect, it } from 'vitest';
import { buildGameProjection } from '../../src/game/projections.js';
import { isGameProjectionWire } from '../../src/game/projectionWire.js';
import { createGameRandomState } from '../../src/game/random.js';
import { initializeGame } from '../../src/game/state.js';

const MATCH_ID = '018f2f9a-4e1c-7b8a-8f2c-0242ac120002';
const PLAYER_1_ID = '018f2f9a-4e1c-7b8a-8f2c-0242ac120003';
const PLAYER_2_ID = '018f2f9a-4e1c-7b8a-8f2c-0242ac120004';

const state = initializeGame({
  gameId: MATCH_ID,
  player1Id: PLAYER_1_ID,
  player2Id: PLAYER_2_ID,
  player1SelectedIds: ['lafaic', 'adaro', 'kappa'],
  player2SelectedIds: ['pele', 'tulpar', 'tarasca'],
}, createGameRandomState('56'.repeat(32)));

const validProjection = () => buildGameProjection(
  state,
  { kind: 'player', playerId: PLAYER_1_ID },
  {
    stateVersion: 3,
    eventSequence: 3,
    seedCommitment: '78'.repeat(32),
    turnDeadline: '2026-08-28T12:02:00.000Z',
  },
);

describe('game projection v1 wire guard', () => {
  it('accepts a complete player projection emitted by the authoritative builder', () => {
    expect(isGameProjectionWire(validProjection())).toBe(true);
  });

  it('rejects unknown top-level fields that could accidentally carry private state', () => {
    expect(isGameProjectionWire({
      ...validProjection(),
      privateRandom: { seedHex: 'secret' },
    })).toBe(false);
    expect(isGameProjectionWire({
      ...validProjection(),
      knowledgeDeck: [{ id: 'future-card' }],
    })).toBe(false);
  });

  it('rejects hidden hands that contain cards', () => {
    const value = validProjection();
    value.players[1].hand = {
      visibility: 'hidden',
      count: 1,
      cards: [value.market[0]],
    } as never;
    expect(isGameProjectionWire(value)).toBe(false);
  });

  it('accepts the structured engine fields added by the message migration', () => {
    const value = validProjection();
    // Structured fields are additive: a server running the structured-message engine
    // sends them beside the English compat fields, and the guard must let them through.
    value.logMessages = value.log.map(() => ({ id: 'engine.log.turn_started', params: { turn: 1 } }));
    value.pendingEffect = {
      id: 'choice-1',
      type: 'chooseOpponentKnowledgeDiscard',
      prompt: 'Pele: choose an opposing Knowledge card with a lower Wisdom requirement than Owl.',
      promptMessage: { id: 'engine.pending.pele_discard_lower_wisdom', params: { creatureId: 'pele', knowledgeId: 'aerial3' } },
      optional: false,
      choices: [
        { key: 'choice-1', kind: 'knowledge', label: 'Owl', cardId: 'aerial3' },
        { key: 'choice-2', kind: 'hand', label: 'Hidden card 1' },
        { key: 'choice-3', kind: 'creature', label: 'Tarasca', creatureId: 'tarasca' },
      ],
    } as never;
    expect(isGameProjectionWire(value)).toBe(true);
  });

  it('rejects malformed structured engine fields', () => {
    const withPendingEffect = (patch: Record<string, unknown>) => {
      const value = validProjection();
      value.pendingEffect = {
        id: 'choice-1',
        type: 'chooseMarketDraw',
        prompt: 'Delphinidae: choose one Market card to draw.',
        optional: false,
        choices: [],
        ...patch,
      } as never;
      return value;
    };
    // Messages are IDs plus scalar params: display text, nesting and extra fields are refused.
    expect(isGameProjectionWire(withPendingEffect({ promptMessage: { id: 'Choose a card' } }))).toBe(false);
    expect(isGameProjectionWire(withPendingEffect({ promptMessage: { id: 'engine.pending.market_draw', params: { knowledgeId: { name: 'Owl' } } } }))).toBe(false);
    expect(isGameProjectionWire(withPendingEffect({ promptMessage: { id: 'engine.pending.market_draw', text: 'x' } }))).toBe(false);
    expect(isGameProjectionWire(withPendingEffect({
      choices: [{ key: 'choice-1', kind: 'market', label: 'Owl', cardId: { id: 'aerial3' } }],
    }))).toBe(false);
    expect(isGameProjectionWire({ ...validProjection(), logMessages: [{ id: 'engine.log.turn_started' }, 'prose'] })).toBe(false);
    // The structured log is appended alongside the English log, so it can never be longer.
    const shortLog = validProjection();
    shortLog.log = ['only entry'];
    shortLog.logMessages = [{ id: 'engine.log.turn_started' }, { id: 'engine.log.turn_started' }];
    expect(isGameProjectionWire(shortLog)).toBe(false);
  });

  it('rejects invalid versions, participant identity, and commitments', () => {
    expect(isGameProjectionWire({ ...validProjection(), stateVersion: -1 })).toBe(false);
    expect(isGameProjectionWire({ ...validProjection(), currentPlayerId: 'outsider' })).toBe(false);
    expect(isGameProjectionWire({ ...validProjection(), seedCommitment: 'not-a-digest' })).toBe(false);
  });
});
