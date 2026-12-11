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

export enum HistoryAction {
  VOCABULARY_CREATED = 'vocabulary_created',
  VOCABULARY_UPDATED = 'vocabulary_updated',
  VOCABULARY_DELETED = 'vocabulary_deleted',
  PRACTICE_FLASHCARD = 'practice_flashcard',
  PRACTICE_MULTIPLE_CHOICE = 'practice_multiple_choice',
  PRACTICE_TYPING = 'practice_typing',
  PRACTICE_LISTENING = 'practice_listening',
  PRACTICE_PRONUNCIATION = 'practice_pronunciation',
  PRACTICE_BALL_SHOOTING = 'practice_ball_shooting',
  PRACTICE_SNAKE = 'practice_snake',
}

@Entity('histories')
@Index('IDX_history_owner_date', ['userId', 'createdAt', 'id'])
@Index('IDX_history_owner_action_word', ['userId', 'action', 'vocabularyId'])
@Index('IDX_history_owner_action_date', ['userId', 'action', 'createdAt', 'id'])
@Index('IDX_history_word', ['vocabularyId'])
export class History {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  userId: string;

  @Column({ nullable: true })
  vocabularyId: string;

  @Column({
    type: 'text',
  })
  action: HistoryAction;

  // Lưu thông tin chi tiết về action
  @Column({
    type: 'text', nullable: true, transformer: {
      to: (value: any) => value ? JSON.stringify(value) : null,
      from: (value: string) => value ? JSON.parse(value) : null,
    }
  })
  metadata: {
    // For vocabulary actions
    word?: string;
    translation?: string;
    oldWord?: string;
    newWord?: string;
    oldTranslation?: string;
    newTranslation?: string;

    // For practice actions
    practiceType?: string;
    isCorrect?: boolean;
    score?: number;
    timeSpent?: number;
    userAnswer?: string;
  };

  @Column({ nullable: true })
  description: string;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'userId' })
  user: Relation<User>;

  @ManyToOne(() => Vocabulary, { onDelete: 'SET NULL', nullable: true, eager: false })
  @JoinColumn({ name: 'vocabularyId' })
  vocabulary: Relation<Vocabulary>;

  @CreateDateColumn()
  createdAt: Date;
}
