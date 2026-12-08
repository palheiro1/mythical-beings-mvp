/** One visible effect line, tagged with the turn it happened on. */
export interface ActionLogEntry {
  /**
   * Stable identity for rendering keys: the position of the line in the full
   * flattened list. History only ever grows (and earlier lines are never
   * dropped), so the id of a given line survives the `limit` window sliding.
   */
  id: number;
  turn: number;
  line: string;
}

/**
 * Flattens per-turn effect lines into the flat list the footer log renders.
 * Blank lines and immediate repeats (the same effect re-reported by a poll)
 * are dropped, and only the last `limit` lines survive.
 */
export function flattenHistory(
  history: readonly { turn: number; lines: readonly string[] }[],
  limit: number,
): ActionLogEntry[] {
  if (limit <= 0) return [];
  const entries: ActionLogEntry[] = [];
  for (const turn of history) {
    for (const line of turn.lines) {
      if (!line.trim() || line === entries.at(-1)?.line) continue;
      entries.push({ id: entries.length, turn: turn.turn, line });
    }
  }
  return entries.slice(-limit);
}
