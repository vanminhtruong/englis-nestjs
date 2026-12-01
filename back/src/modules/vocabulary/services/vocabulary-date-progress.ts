const MINIMUM_WORDS = 5;
const TARGET_WORDS = 10;

type DateGroupProgressLevel = 'starting' | 'minimum' | 'target' | 'above';

export function getDateGroupProgress(count: number) {
  const level: DateGroupProgressLevel =
    count > TARGET_WORDS ? 'above' :
    count === TARGET_WORDS ? 'target' :
    count >= MINIMUM_WORDS ? 'minimum' : 'starting';

  return {
    count,
    minimum: MINIMUM_WORDS,
    target: TARGET_WORDS,
    percent: Math.min(100, Math.round(count / TARGET_WORDS * 100)),
    level,
  };
}
