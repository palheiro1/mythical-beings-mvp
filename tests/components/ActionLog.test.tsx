import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import ActionLog from '../../src/components/game/ActionLog.js';

const entries = [
  { id: 0, turn: 1, line: 'Draw Lepidoptera' },
  { id: 1, turn: 2, line: 'Rotate Tarasca · 90°' },
  { id: 2, turn: 3, line: 'Lepidoptera → the board' },
];

describe('ActionLog', () => {
  it('renders at most the available lines, newest last', () => {
    render(<ActionLog entries={entries} lines={2} />);
    const log = screen.getByRole('log', { name: 'Recent actions' });
    const items = log.querySelectorAll('li');
    expect(items).toHaveLength(2);
    expect(items[0]).toHaveTextContent('T2Rotate Tarasca · 90°');
    expect(items[1]).toHaveTextContent('T3Lepidoptera → the board');
  });

  it('keeps the text in its own clipping span so the ellipsis can render', () => {
    render(<ActionLog entries={entries} lines={3} />);
    const line = screen.getByRole('log', { name: 'Recent actions' }).querySelector('li .wd-action-log-line');
    expect(line).toHaveTextContent('Draw Lepidoptera');
  });

  it('stays silent for assistive technology', () => {
    render(<ActionLog entries={entries} lines={3} />);
    const log = screen.getByRole('log', { name: 'Recent actions' });
    expect(log).toHaveAttribute('aria-live', 'off');
    expect(log.querySelectorAll('li')).toHaveLength(3);
    expect(log.querySelector('li .wd-action-log-turn')).toHaveAttribute('aria-hidden', 'true');
  });

  it('still renders its list container when no line fits', () => {
    render(<ActionLog entries={entries} lines={0} />);
    const log = screen.getByRole('log', { name: 'Recent actions' });
    expect(log).toBeInTheDocument();
    expect(log).toBeEmptyDOMElement();
  });
});
