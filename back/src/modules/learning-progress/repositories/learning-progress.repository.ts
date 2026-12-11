import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, Between, In } from 'typeorm';
import { Vocabulary } from '../../../entities/vocabulary.entity';
import { History, HistoryAction } from '../../../entities/history.entity';
import { User } from '../../../entities/user.entity';
import { PracticeHistory } from '../../../entities/practice-history.entity';
import {
    PracticeStats,
    WeeklyProgress,
    StreakInfo
} from '../dto/learning-progress.dto';

const PRACTICE_ACTIONS = [
    HistoryAction.PRACTICE_FLASHCARD, HistoryAction.PRACTICE_MULTIPLE_CHOICE,
    HistoryAction.PRACTICE_TYPING, HistoryAction.PRACTICE_LISTENING,
    HistoryAction.PRACTICE_PRONUNCIATION, HistoryAction.PRACTICE_BALL_SHOOTING,
    HistoryAction.PRACTICE_SNAKE,
];

@Injectable()
export class LearningProgressRepository {
    constructor(
        @InjectRepository(Vocabulary)
        private vocabularyRepository: Repository<Vocabulary>,
        @InjectRepository(History)
        private historyRepository: Repository<History>,
        @InjectRepository(User)
        private userRepository: Repository<User>,
    ) { }

    async getVocabularyStats(userId: string) {
        // Preserve the original flashcard-only mastery rule without an N+1 query.
        const [row] = await this.vocabularyRepository.query(
            `SELECT COUNT(*) AS totalWords,
                COALESCE(SUM(CASE WHEN p.attempts >= 5 THEN 1 ELSE 0 END), 0) AS masteredWords,
                COALESCE(SUM(CASE WHEN p.attempts BETWEEN 1 AND 4 THEN 1 ELSE 0 END), 0) AS learningWords
            FROM vocabularies v
            LEFT JOIN (
                SELECT vocabularyId, COUNT(*) AS attempts
                FROM histories WHERE userId = ? AND action = ? GROUP BY vocabularyId
            ) p ON p.vocabularyId = v.id
            WHERE v.userId = ?`,
            [userId, HistoryAction.PRACTICE_FLASHCARD, userId],
        );
        const { totalWords, masteredWords, learningWords } = row;
        return { totalWords, masteredWords, learningWords, newWords: totalWords - masteredWords - learningWords };
    }

    private getPracticeHistories(userId: string) {
        return this.historyRepository.find({
            where: { userId, action: In(PRACTICE_ACTIONS) },
            select: { action: true, metadata: true, createdAt: true },
        });
    }

    async getPracticeSummary(userId: string) {
        const histories = await this.getPracticeHistories(userId);
        const [practiceStats, streak, averageScore] = await Promise.all([
            this.getPracticeStats(userId, histories),
            this.getStreakInfo(userId, histories),
            this.getAverageScore(userId, histories),
        ]);
        return { practiceStats, streak, averageScore };
    }

    async getPracticeStats(userId: string, histories?: History[]): Promise<PracticeStats> {
        const practiceHistories = histories ?? await this.getPracticeHistories(userId);

        const flashcardCount = practiceHistories.filter(
            h => h.action === HistoryAction.PRACTICE_FLASHCARD
        ).length;
        const multipleChoiceCount = practiceHistories.filter(
            h => h.action === HistoryAction.PRACTICE_MULTIPLE_CHOICE
        ).length;
        const typingCount = practiceHistories.filter(
            h => h.action === HistoryAction.PRACTICE_TYPING
        ).length;
        const listeningCount = practiceHistories.filter(
            h => h.action === HistoryAction.PRACTICE_LISTENING
        ).length;
        const pronunciation = practiceHistories.filter(h => h.action === HistoryAction.PRACTICE_PRONUNCIATION);
        const pronunciationCount = pronunciation.length;
        const pronunciationCorrect = pronunciation.filter(h => h.metadata?.isCorrect === true).length;
        const pronunciationWrong = pronunciation.filter(h => h.metadata?.isCorrect === false).length;
        const pronunciationAccuracy = pronunciationCount ? Math.round(pronunciationCorrect / pronunciationCount * 100) : 0;
        const pronunciationScore = pronunciation.reduce((sum, h) => sum + (h.metadata?.score || 0), 0);
        const pronunciationTimeSpent = pronunciation.reduce((sum, h) => sum + (h.metadata?.timeSpent || 0), 0);
        const snakeCount = practiceHistories.filter(
            h => h.action === HistoryAction.PRACTICE_SNAKE
        ).length;

        const correctAnswers = practiceHistories.filter(
            h => h.metadata?.isCorrect === true
        ).length;
        const wrongAnswers = practiceHistories.filter(
            h => h.metadata?.isCorrect === false
        ).length;

        const totalTimeSpent = practiceHistories.reduce(
            (acc, h) => acc + (h.metadata?.timeSpent || 0),
            0
        );

        const accuracy = practiceHistories.length > 0
            ? Math.round((correctAnswers / practiceHistories.length) * 100)
            : 0;

        return {
            totalPractices: practiceHistories.length,
            flashcardCount,
            multipleChoiceCount,
            typingCount,
            listeningCount,
            pronunciationCount,
            pronunciationCorrect,
            pronunciationWrong,
            pronunciationAccuracy,
            pronunciationScore,
            pronunciationTimeSpent,
            snakeCount,
            correctAnswers,
            wrongAnswers,
            accuracy,
            totalTimeSpent,
        };
    }

    async getStreakInfo(userId: string, histories?: History[]): Promise<StreakInfo> {
        const practiceHistories = histories ?? await this.getPracticeHistories(userId);
        if (practiceHistories.length === 0) {
            return {
                currentStreak: 0,
                longestStreak: 0,
                lastPracticeDate: null,
                isActiveToday: false,
            };
        }

        // Get unique practice dates
        const practiceDates = [...new Set(
            practiceHistories.map(h => new Date(h.createdAt).toISOString().split('T')[0])
        )].sort().reverse();

        const today = new Date().toISOString().split('T')[0];
        const yesterday = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString().split('T')[0];

        const isActiveToday = practiceDates[0] === today;
        const lastPracticeDate = new Date(practiceDates[0]);

        // Calculate current streak
        let currentStreak = 0;
        let checkDate = isActiveToday ? today : yesterday;

        for (const date of practiceDates) {
            if (date === checkDate) {
                currentStreak++;
                const prevDate = new Date(checkDate);
                prevDate.setDate(prevDate.getDate() - 1);
                checkDate = prevDate.toISOString().split('T')[0];
            } else {
                break;
            }
        }

        // If last practice was not today or yesterday, streak is broken
        if (!isActiveToday && practiceDates[0] !== yesterday) {
            currentStreak = 0;
        }

        // Calculate longest streak
        let longestStreak = 0;
        let tempStreak = 1;

        for (let i = 0; i < practiceDates.length - 1; i++) {
            const currentDate = new Date(practiceDates[i]);
            const nextDate = new Date(practiceDates[i + 1]);
            const diffDays = Math.floor((currentDate.getTime() - nextDate.getTime()) / (1000 * 60 * 60 * 24));

            if (diffDays === 1) {
                tempStreak++;
            } else {
                longestStreak = Math.max(longestStreak, tempStreak);
                tempStreak = 1;
            }
        }
        longestStreak = Math.max(longestStreak, tempStreak);

        return {
            currentStreak,
            longestStreak,
            lastPracticeDate,
            isActiveToday,
        };
    }

    async getWeeklyProgress(userId: string): Promise<WeeklyProgress[]> {
        const today = new Date();
        const dayNames = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];
        const dates = Array.from({ length: 7 }, (_, index) => {
            const date = new Date(today);
            date.setDate(date.getDate() - (6 - index));
            return { date: date.toISOString().split('T')[0], dayName: dayNames[date.getDay()] };
        });
        const first = new Date(dates[0].date + 'T00:00:00.000Z');
        const last = new Date(dates[6].date + 'T23:59:59.999Z');
        const rows = await this.historyRepository.find({
            where: { userId, createdAt: Between(first, last), action: In([...PRACTICE_ACTIONS, HistoryAction.VOCABULARY_CREATED]) },
            select: { action: true, metadata: true, createdAt: true },
        });
        const daily = new Map<string, { practiceCount: number; wordsLearned: number; score: number }>();
        for (const row of rows) {
            const key = row.createdAt.toISOString().split('T')[0];
            let day = daily.get(key);
            if (!day) daily.set(key, day = { practiceCount: 0, wordsLearned: 0, score: 0 });
            if (row.action === HistoryAction.VOCABULARY_CREATED) day.wordsLearned++;
            else {
                day.practiceCount++;
                day.score += row.metadata?.score || 0;
            }
        }
        return dates.map(day => ({
            ...day,
            ...(daily.get(day.date) ?? { practiceCount: 0, wordsLearned: 0, score: 0 }),
        }));
    }

    async getTotalScore(userId: string): Promise<number> {
        // Derive rank points from persisted practice attempts rather than the stale user counter.
        return (await this.userRepository.manager.getRepository(PracticeHistory).sum('score', { userId })) ?? 0;
    }

    async getAverageScore(userId: string, histories?: History[]): Promise<number> {
        const practiceHistories = (histories ?? await this.getPracticeHistories(userId)).filter(
            h => typeof h.metadata?.score === 'number'
        );

        if (practiceHistories.length === 0) return 0;

        const totalScore = practiceHistories.reduce(
            (acc, h) => acc + (h.metadata?.score || 0),
            0
        );

        return Math.round(totalScore / practiceHistories.length);
    }
}
