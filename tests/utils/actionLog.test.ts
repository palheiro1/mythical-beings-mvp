import { describe, expect, it } from 'vitest';
import { flattenHistory } from '../../src/utils/actionLog.js';

describe('flattenHistory', () => {
  it('keeps the turn number of every line', () => {
    expect(flattenHistory([{ turn: 3, lines: ['Tarasca → the board'] }], 8))
      .toEqual([{ id: 0, turn: 3, line: 'Tarasca → the board' }]);
  });

  it('drops blank lines and immediate repeats', () => {
    const history = [
      { turn: 1, lines: ['Draw Lepidoptera', ''] },
      { turn: 2, lines: ['Draw Lepidoptera', 'Draw Lepidoptera', 'Rotate Tarasca'] },
    ];
    expect(flattenHistory(history, 8)).toEqual([
      { id: 0, turn: 1, line: 'Draw Lepidoptera' },
      { id: 1, turn: 2, line: 'Rotate Tarasca' },
    ]);
  });

  it('keeps repeats that are separated by another line', () => {
    const history = [{ turn: 1, lines: ['Rotate A', 'Rotate B', 'Rotate A'] }];
    expect(flattenHistory(history, 8).map((entry) => entry.line)).toEqual(['Rotate A', 'Rotate B', 'Rotate A']);
  });

  it('keeps only the newest entries of the limit', () => {
    const history = [{ turn: 1, lines: ['one', 'two', 'three', 'four'] }, { turn: 2, lines: ['five'] }];
    expect(flattenHistory(history, 2)).toEqual([
      { id: 3, turn: 1, line: 'four' },
      { id: 4, turn: 2, line: 'five' },
    ]);
  });

  it('gives a line the same id as new lines arrive', () => {
    const history = [{ turn: 1, lines: ['one', 'two'] }];
    const before = flattenHistory(history, 2);
    const after = flattenHistory([...history, { turn: 2, lines: ['three'] }], 2);
    expect(before.map((entry) => entry.id)).toEqual([0, 1]);
    // "two" keeps id 1 while the window slides past "one".
    expect(after.map((entry) => [entry.id, entry.line])).toEqual([[1, 'two'], [2, 'three']]);
  });

  it('returns nothing when no line fits', () => {
    expect(flattenHistory([{ turn: 1, lines: ['one'] }], 0)).toEqual([]);
  });
});
