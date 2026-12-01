import { getDateGroupProgress } from './vocabulary-date-progress';

describe('date group word goal', () => {
  it.each([
    [0, 0, 'starting'],
    [4, 40, 'starting'],
    [5, 50, 'minimum'],
    [9, 90, 'minimum'],
    [10, 100, 'target'],
    [11, 100, 'above'],
    [24, 100, 'above'],
  ])('calculates progress for %i words', (count, percent, level) => {
    expect(getDateGroupProgress(count)).toEqual({
      count, minimum: 5, target: 10, percent, level,
    });
  });
});
