import React from 'react';
import { render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import Logs from '../../src/components/game/Logs.js';
import { formatLogEntry } from '../../src/utils/gameHistory.js';
import { i18n } from '../../src/i18n/i18n.js';

const tEn = i18n.t.bind(i18n);

describe('Logs', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('keeps log scrolling inside the log panel instead of scrolling the page', () => {
    const scrollIntoView = vi.fn();
    Object.defineProperty(window.HTMLElement.prototype, 'scrollIntoView', {
      configurable: true,
      value: scrollIntoView,
    });

    const { rerender } = render(<Logs logs={['Turn 1 started.']} />);

    expect(screen.getByText('Turn 1 started.')).toBeInTheDocument();

    rerender(<Logs logs={['Turn 1 started.', 'Player drew a card.']} />);

    expect(screen.getByText('Player drew a card.')).toBeInTheDocument();
    expect(scrollIntoView).not.toHaveBeenCalled();
  });

  it('renders structured entries with player labels instead of identifiers', () => {
    render(
      <Logs
        logs={[
          '[Turn] Player local-player starts the turn.',
          'Combat: local-player absorbs all damage (raw 0 - defense 2).',
          'bot-player draws a card.',
        ]}
        logMessages={[
          { id: 'engine.log.turn_started', params: { turn: 1, playerId: 'local-player', actionsPerTurn: 2 } },
          { id: 'engine.log.power_before_after', params: { before: 2, after: 0 } },
          { id: 'engine.log.player_drew_from_market', params: { playerId: 'bot-player', knowledgeId: 'aerial3' } },
        ]}
        playerLabels={{ 'local-player': 'You', 'bot-player': 'Training Bot' }}
      />,
    );

    expect(screen.getByRole('list', { name: /complete game history/i })).toBeInTheDocument();
    expect(screen.getAllByRole('listitem')).toHaveLength(3);
    expect(screen.getByText('Turn 1: Player You starts. Actions: 2')).toBeInTheDocument();
    expect(screen.getByText('Power: 2 -> 0')).toBeInTheDocument();
    expect(screen.getByText('Player Training Bot drew Owl from the market.')).toBeInTheDocument();
    expect(screen.queryByText(/local-player|bot-player/)).not.toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent('Latest event: Player Training Bot drew Owl from the market.');
  });

  it('passes English compat entries through untouched when no structured message exists', () => {
    // Pre-migration snapshots carry no `logMessages`; the English text is shown
    // as-is and never parsed or rewritten.
    expect(formatLogEntry('Player drew a card.', undefined, { bot: 'Bot' })).toBe('Player drew a card.');
  });

  it('translates app-owned log tokens with the active language', () => {
    expect(formatLogEntry('@training.resigned', undefined, {}, (key: string) => `concede:${key}`))
      .toBe('concede:training.concededPractice');
  });

  it('resolves card references as catalog names in structured entries', () => {
    expect(formatLogEntry(
      'ignored',
      { id: 'engine.log.effect_discarded_opposing_knowledge', params: { knowledgeId: 'terrestrial4', discardedIds: 'aerial3, tarasca' } },
      {},
      tEn,
    )).toBe('Fire discarded Owl, Tarasca from the opposing field.');
  });
});
