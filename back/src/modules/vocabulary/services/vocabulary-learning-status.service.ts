import { Injectable } from '@nestjs/common';
import { DataSource, In } from 'typeorm';
import { Vocabulary } from '../../../entities/vocabulary.entity';
import { PracticeHistory, PracticeType } from '../../../entities/practice-history.entity';
import { SrsProgress } from '../../../entities/srs-progress.entity';
import { SrsReview, SrsRating } from '../../../entities/srs-review.entity';

export const LEARNING_STATUS_VERSION = 1;
export const LEARNING_SKILLS = [
  { key: 'meaning', types: [PracticeType.FLASHCARD, PracticeType.MULTIPLE_CHOICE] },
  { key: 'typing', types: [PracticeType.TYPING] },
  { key: 'pronunciation', types: [PracticeType.PRONUNCIATION] },
  { key: 'image_guess', types: [PracticeType.IMAGE_GUESS] },
  { key: 'ball_shooting', types: [PracticeType.BALL_SHOOTING] },
  { key: 'snake', types: [PracticeType.SNAKE] },
  { key: 'listening', types: [PracticeType.LISTENING] },
] as const;
type SkillState = 'untrained' | 'learning' | 'achieved' | 'unavailable';
type PracticeCount = { practiceType: string; attempts: number; correct: number };
type RatingCount = { rating: SrsRating; practiceOnly: number | boolean; count: number };
type ReviewState = Pick<SrsProgress, 'lapses' | 'lastRating' | 'repetitions' | 'intervalDays' | 'nextReviewAt'>;
const count = (n: unknown) => Math.max(0, Math.floor(Number(n) || 0));
// Round only the returned values; keep the underlying calculation precise.
const roundScore = (value: number) => Math.round(Math.min(100, Math.max(0, value)));
const scoreOf = (correctWeight: number, attempts: number) =>
  Math.min(100, Math.max(0, 100 * correctWeight / Math.max(3, attempts)));
// Keep the three-success confidence baseline, but every incorrect attempt
// increases the denominator, even before the third attempt.
const practiceSkillScore = (correct: number, wrong: number) =>
  100 * correct / (Math.max(3, correct) + wrong);
function skillState(attempts: number, score: number, applicable = true): SkillState {
  return !applicable ? 'unavailable' : !attempts ? 'untrained' : score >= 80 ? 'achieved' : 'learning';
}

/**
 * Read-only, versioned indicator of learning evidence, not the SRS scheduler.
 * A skill needs at least three attempts and a weighted success rate >=80%.
 * Missing images and retired Listening mode without prior practice are excluded.
 * 65% equally weighted applicable practice skills + 35% smart review.
 * The combined score is discounted by up to 25% for practice errors:
 * 0.25 * wrong / (correct + wrong + 3). This preserves a zero floor
 * and lets errors in a zero-score skill reduce the remaining overall score.
 * The three-attempt smoothing constant avoids extreme early penalties.
 * Again=0, Hard=0.5, Good/Easy=1. Each forgotten review enters the denominator
 * exactly once, including extra practice and lapses preserved in older snapshots.
 */
export function calculateLearningStatus(
  vocabulary: Pick<Vocabulary, 'id' | 'image'>,
  practice: PracticeCount[],
  reviews: RatingCount[],
  progress?: ReviewState,
) {
  const skills = LEARNING_SKILLS.map(skill => {
    const rows = practice.filter(p => (skill.types as readonly string[]).includes(p.practiceType));
    const attempts = rows.reduce((sum, p) => sum + count(p.attempts), 0);
    const correct = rows.reduce((sum, p) => sum + Math.min(count(p.attempts), count(p.correct)), 0);
    const applicable = skill.key === 'image_guess' ? Boolean(vocabulary.image?.trim()) :
      skill.key === 'listening' ? attempts > 0 : true;
    const rawScore = practiceSkillScore(correct, attempts - correct);
    return { key: skill.key, applicable, attempts, correct, wrong: attempts - correct,
      accuracy: attempts ? roundScore(100 * correct / attempts) : 0, score: roundScore(rawScore),
      state: skillState(attempts, rawScore, applicable) };
  });
  const applicable = skills.filter(skill => skill.applicable);
  const practiceScore = applicable.reduce((sum, skill) => sum + practiceSkillScore(skill.correct, skill.wrong), 0) / applicable.length;
  const practiceCorrect = applicable.reduce((sum, skill) => sum + skill.correct, 0);
  const practiceWrong = applicable.reduce((sum, skill) => sum + skill.wrong, 0);
  const practiceAttempts = practiceCorrect + practiceWrong;
  const ratings = { again: 0, hard: 0, good: 0, easy: 0 };
  let scheduledAgain = 0, extraAgain = 0;
  for (const review of reviews) {
    if (!Object.prototype.hasOwnProperty.call(ratings, review.rating)) continue;
    const n = count(review.count);
    ratings[review.rating] += n;
    if (review.rating === 'again') {
      if (Number(review.practiceOnly) === 1) extraAgain += n;
      else scheduledAgain += n;
    }
  }
  // Scheduled lapses and scheduled Again logs describe the same failures.
  const scheduledForgotten = Math.max(count(progress?.lapses), scheduledAgain);
  const forgotten = scheduledForgotten + extraAgain;
  ratings.again = forgotten;
  const attempts = ratings.again + ratings.hard + ratings.good + ratings.easy;
  const srsScore = scoreOf(ratings.hard * 0.5 + ratings.good + ratings.easy, attempts);
  const smartState = progress?.lastRating === 'again' ? 'learning' : skillState(attempts, srsScore);
  const baseScore = practiceScore * 0.65 + srsScore * 0.35;
  const errorPenalty = baseScore * 0.25 * practiceWrong / (practiceAttempts + 3);
  const overallScore = roundScore(baseScore - errorPenalty);
  const hasEvidence = skills.some(skill => skill.attempts > 0) || attempts > 0;
  const state = !hasEvidence ? 'untrained' : progress?.lastRating === 'again' ? 'review' :
    applicable.every(skill => skill.state === 'achieved') && smartState === 'achieved' ? 'achieved' : 'learning';
  return {
    vocabularyId: vocabulary.id, version: LEARNING_STATUS_VERSION, score: overallScore,
    state, practiceScore: roundScore(practiceScore), practiceAttempts, practiceCorrect, practiceWrong,
    errorPenalty: roundScore(errorPenalty), skills,
    achievedSkills: applicable.filter(skill => skill.state === 'achieved').length,
    totalSkills: applicable.length,
    smart: {
      attempts, ...ratings, forgotten, scheduledForgotten, extraForgotten: extraAgain,
      score: roundScore(srsScore), state: smartState, lastRating: progress?.lastRating ?? null,
      repetitions: count(progress?.repetitions), intervalDays: count(progress?.intervalDays),
      nextReviewAt: progress?.nextReviewAt ?? null,
    },
  };
}

@Injectable()
export class VocabularyLearningStatusService {
  constructor(private readonly db: DataSource) {}

  async getBatch(userId: string, vocabularyIds: string[]) {
    const ids = [...new Set(vocabularyIds)];
    if (!ids.length) return [];
    const words = await this.db.getRepository(Vocabulary).find({
      where: { id: In(ids), userId }, select: { id: true, image: true },
    });
    const ownedIds = words.map(word => word.id);
    if (!ownedIds.length) return [];
    // Aggregate in SQL: no per-card requests, no transcripts or review rows sent to the client.
    const [practice, reviews, progress] = await Promise.all([
      this.db.getRepository(PracticeHistory).createQueryBuilder('p')
        .select('p.vocabularyId', 'vocabularyId').addSelect('p.practiceType', 'practiceType')
        .addSelect('COUNT(*)', 'attempts')
        .addSelect('SUM(CASE WHEN p.isCorrect = 1 THEN 1 ELSE 0 END)', 'correct')
        .where('p.userId = :userId', { userId }).andWhere('p.vocabularyId IN (:...ids)', { ids: ownedIds })
        .groupBy('p.vocabularyId').addGroupBy('p.practiceType')
        .getRawMany<PracticeCount & { vocabularyId: string }>(),
      this.db.getRepository(SrsReview).createQueryBuilder('r')
        .select('r.vocabularyId', 'vocabularyId').addSelect('r.rating', 'rating')
        .addSelect('r.isPracticeOnly', 'practiceOnly').addSelect('COUNT(*)', 'count')
        .where('r.userId = :userId', { userId }).andWhere('r.vocabularyId IN (:...ids)', { ids: ownedIds })
        .groupBy('r.vocabularyId').addGroupBy('r.rating').addGroupBy('r.isPracticeOnly')
        .getRawMany<RatingCount & { vocabularyId: string }>(),
      this.db.getRepository(SrsProgress).find({ where: { userId, vocabularyId: In(ownedIds) },
        select: { vocabularyId: true, lapses: true, repetitions: true, lastRating: true, intervalDays: true, nextReviewAt: true } }),
    ]);
    function group<T extends { vocabularyId: string }>(rows: T[]) {
      const map = new Map<string, T[]>();
      for (const row of rows) {
        const list = map.get(row.vocabularyId);
        if (list) list.push(row); else map.set(row.vocabularyId, [row]);
      }
      return map;
    }
    const p = group(practice), r = group(reviews), s = new Map(progress.map(item => [item.vocabularyId, item]));
    return words.map(word => calculateLearningStatus(word, p.get(word.id) ?? [], r.get(word.id) ?? [], s.get(word.id)));
  }
}
