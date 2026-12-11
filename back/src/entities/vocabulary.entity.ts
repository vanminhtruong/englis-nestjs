import {
  Entity, Index,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  ManyToMany,
  JoinColumn,
  JoinTable,
} from 'typeorm';
import type { Relation } from 'typeorm';
import type { VocabularySynonym } from '../common/vocabulary-synonyms';
import { User } from './user.entity';
import { Category } from './category.entity';
import { VocabularyTab } from './vocabulary-tab.entity';

export enum PartOfSpeech {
  UNSPECIFIED = 'unspecified',
  NOUN = 'noun',
  VERB = 'verb',
  ADJECTIVE = 'adjective',
  ADVERB = 'adverb',
  PRONOUN = 'pronoun',
  PREPOSITION = 'preposition',
  CONJUNCTION = 'conjunction',
  DETERMINER = 'determiner',
  INTERJECTION = 'interjection',
  NUMERAL = 'numeral',
  AUXILIARY = 'auxiliary',
  PHRASE = 'phrase',
  PHRASAL_VERB = 'phrasal_verb',
  IDIOM = 'idiom',
}

export enum DifficultyLevel {
  EASY = 'easy',
  MEDIUM = 'medium',
  HARD = 'hard',
}

export enum MasteryLevel {
  NEW = 'new',
  LEARNING = 'learning',
  FAMILIAR = 'familiar',
  MASTERED = 'mastered',
}

@Entity('vocabularies')
@Index('IDX_vocabulary_owner_pin_date', ['userId', 'isPinned', 'pinnedAt', 'createdAt'])
@Index('IDX_vocabulary_owner_date', ['userId', 'createdAt'])
@Index('IDX_vocabulary_owner_favorite_date', ['userId', 'isFavorite', 'createdAt'])
@Index('IDX_vocabulary_owner_review', ['userId', 'nextReviewAt', 'createdAt', 'id'])
export class Vocabulary {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  word: string;

  @Column({ type: 'simple-json', nullable: true })
  synonyms: VocabularySynonym[] | null;

  @Column({ type: 'text', nullable: true })
  selectedSynonym: string | null;

  @Column({ type: 'text', default: PartOfSpeech.UNSPECIFIED })
  partOfSpeech: PartOfSpeech;

  @Column()
  pronunciation: string;

  @Column()
  meaning: string;

  @Column({ type: 'text', nullable: true })
  example: string;

  @Column({ type: 'text', nullable: true })
  exampleTranslation: string;

  @Column({ type: 'text', nullable: true })
  note: string;

  @Column({ nullable: true })
  image: string;

  @Column({ nullable: true })
  video: string;

  @Column({ nullable: true })
  audio: string;

  @Column({
    type: 'text',
    default: DifficultyLevel.EASY,
  })
  difficulty: DifficultyLevel;

  @Column({
    type: 'text',
    default: MasteryLevel.NEW,
  })
  masteryLevel: MasteryLevel;

  @Column({ default: 0 })
  correctCount: number;

  @Column({ default: 0 })
  incorrectCount: number;

  @Column({ type: 'simple-array', nullable: true })
  tags: string[];

  @Column({ default: false })
  isFavorite: boolean;

  @Column({ default: false })
  isPinned: boolean;

  @Column({ type: 'datetime', nullable: true })
  pinnedAt: Date | null;

  @Column({ nullable: true })
  userId: string;

  @ManyToOne(() => User, (user) => user.vocabularies, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'userId' })
  user: Relation<User>;

  @ManyToMany(() => Category, (category) => category.vocabularies)
  @JoinTable({
    name: 'vocabulary_categories',
    joinColumn: { name: 'vocabularyId', referencedColumnName: 'id' },
    inverseJoinColumn: { name: 'categoryId', referencedColumnName: 'id' },
  })
  categories: Category[];

  @ManyToMany(() => VocabularyTab, (tab) => tab.vocabularies)
  tabs: VocabularyTab[];

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;

  @Column({ type: 'datetime', nullable: true })
  lastReviewedAt: Date;

  @Column({ type: 'datetime', nullable: true })
  nextReviewAt: Date;

  @Column({ default: true })
  isFilterExpanded: boolean;

  @Column({ default: false })
  isAllTabHidden: boolean;

  @Column({ type: 'text', nullable: true })
  activeTabId: string | null;

  @Column({ type: 'text', nullable: true })
  backgroundUrl: string | null;

  @Column({ type: 'text', nullable: true })
  animatedBackground: string | null;
}
