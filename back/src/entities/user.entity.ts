import type { VocabularyLayout } from '../common/vocabulary-layout';
import {
    Entity,
    Index,
    PrimaryGeneratedColumn,
    Column,
    CreateDateColumn,
    UpdateDateColumn,
    OneToMany,
} from 'typeorm';
import { Vocabulary } from './vocabulary.entity';
import { PracticeHistory } from './practice-history.entity';

@Entity('users')
@Index('IDX_users_email_lookup_ci', { synchronize: false })
export class User {
    @PrimaryGeneratedColumn('uuid')
    id: string;

    @Column({ unique: true, nullable: true })
    email: string;

    @Column({ nullable: true })
    password: string;

    @Column()
    fullName: string;

    @Column({ type: 'text', nullable: true })
    avatar: string;

    @Column({ default: 0 })
    totalScore: number;

    @Column({ default: 0 })
    totalWords: number;

    @Column({ default: true })
    isActive: boolean;

    @Column({ default: 'light' })
    theme: string;

    @Column({ default: false })
    seasonalThemesEnabled: boolean;

    @Column({ default: true })
    normalPatternEnabled: boolean;

    @Column({ type: 'simple-json', nullable: true })
    accountMenuPins: (string | null)[] | null;

    @Column({ type: 'varchar', default: 'grid' })
    vocabularyLayout: VocabularyLayout;

    @Column({ default: false })
    vocabularyTreeDiagram: boolean;

    @Column({ type: 'text', nullable: true })
    preferredVoiceKey: string | null;

    @Column({ type: 'simple-json', nullable: true })
    preferredVoicesByLanguage: Record<string, string> | null;

    @CreateDateColumn()
    createdAt: Date;

    @UpdateDateColumn()
    updatedAt: Date;

    @OneToMany(() => Vocabulary, (vocabulary) => vocabulary.user)
    vocabularies: Vocabulary[];

    @OneToMany(() => PracticeHistory, (history) => history.user)
    practiceHistories: PracticeHistory[];
}
