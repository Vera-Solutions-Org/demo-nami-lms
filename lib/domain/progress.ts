// Pure progress helpers.

export function progressPercent(modulesCompleted: number, moduleCount: number): number {
  if (moduleCount <= 0) return 0;
  const pct = Math.round((modulesCompleted / moduleCount) * 100);
  return Math.min(100, Math.max(0, pct));
}

/** The lowest module position not yet completed, or null when all are done. */
export function nextModulePosition(completedPositions: number[], moduleCount: number): number | null {
  const done = new Set(completedPositions);
  for (let pos = 1; pos <= moduleCount; pos++) {
    if (!done.has(pos)) return pos;
  }
  return null;
}
