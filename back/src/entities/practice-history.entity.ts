import {
  Entity, Index,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import type { Relation } from 'typeorm';
import { User } from './user.entity';
import { Vocabulary } from './vocabulary.entity';

export enum PracticeType {
  FLASHCARD = 'flashcard',
  MULTIPLE_CHOICE = 'multiple_choice',
  TYPING = 'typing',
  LISTENING = 'listening',
  PRONUNCIATION = 'pronunciation',
  IMAGE_GUESS = 'image_guess',
  BALL_SHOOTING = 'ball_shooting',
  SNAKE = 'snake',
}

@Entity('practice_histories')
@Index('IDX_practice_owner_word_type', ['userId', 'vocabularyId', 'practiceType'])
@Index('IDX_practice_owner_date', ['userId', 'createdAt'])
@Index('IDX_practice_word', ['vocabularyId'])
export class PracticeHistory {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  userId: string;

  @Column()
  vocabularyId: string;

  @Column({
    type: 'text',
  })
  practiceType: PracticeType;

  @Column()
  isCorrect: boolean;

  @Column({ nullable: true })
  userAnswer: string;

  @Column({ default: 0 })
  timeSpent: number; // seconds

  @Column({ default: 0 })
  score: number;

  @ManyToOne(() => User, (user) => user.practiceHistories, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'userId' })
  user: Relation<User>;

  @ManyToOne(() => Vocabulary, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'vocabularyId' })
  vocabulary: Relation<Vocabulary>;

  @CreateDateColumn()
  createdAt: Date;
}
