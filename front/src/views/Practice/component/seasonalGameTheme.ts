// Read the existing practice palette once per theme change, never per frame.
export function gamePalette(element?: Element | null): string[] | undefined {
  if (typeof document === 'undefined' || !document.body.dataset.seasonalEvent) return undefined;
  const css = getComputedStyle(element ?? document.body);
  const values = ['--game-a','--game-b','--game-c','--game-d']
    .map(name => css.getPropertyValue(name).trim());
  return values.every(value => value && CSS.supports('color', value)) ? values : undefined;
}
export function shuffleRound<T extends { vocabularyId: string }>(items: readonly T[], previous?: string): T[] {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j]!, result[i]!];
  }
  if (result.length > 1 && result[0]?.vocabularyId === previous) {
    const j = 1 + Math.floor(Math.random() * (result.length - 1));
    [result[0], result[j]] = [result[j]!, result[0]!];
  }
  return result;
}
