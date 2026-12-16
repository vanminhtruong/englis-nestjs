import { TypeOrmModuleOptions } from '@nestjs/typeorm';
import { join } from 'path';
import { AddVocabularyTabSortOrder1795300000000 } from '../migrations/1795300000000-AddVocabularyTabSortOrder';
import { CreatePasswordResetChallenges1795400000000 } from '../migrations/1795400000000-CreatePasswordResetChallenges';
import { CreateDataShares1795500000000 } from '../migrations/1795500000000-CreateDataShares';
import { AddDataShareSummary1795500000001 } from '../migrations/1795500000001-AddDataShareSummary';
import { AddSrsLastRating1795600000000 } from '../migrations/1795600000000-AddSrsLastRating';
import { AddSrsPracticeHistory1795700000000 } from '../migrations/1795700000000-AddSrsPracticeHistory';

import { AddVocabularyPartOfSpeech1795800000000 } from '../migrations/1795800000000-AddVocabularyPartOfSpeech';

import { AddVocabularySynonyms1795900000000 } from '../migrations/1795900000000-AddVocabularySynonyms';

import { AddVocabularySelectedSynonym1796000000000 } from '../migrations/1796000000000-AddVocabularySelectedSynonym';

import { AddSeasonalThemesPreference1796100000000 } from '../migrations/1796100000000-AddSeasonalThemesPreference';
import { CreateSeasonalEventStates1796200000000 } from '../migrations/1796200000000-CreateSeasonalEventStates';
import { RegisterGoogleBrowserVoices1796300000000 } from '../migrations/1796300000000-RegisterGoogleBrowserVoices';

import { AddMultilingualVoices1796400000000 } from '../migrations/1796400000000-AddMultilingualVoices';

import { CreateVocabularyDateBackgrounds1796500000000 } from '../migrations/1796500000000-CreateVocabularyDateBackgrounds';

import { AddCategoryVocabularyActivity1796600000000 } from '../migrations/1796600000000-AddCategoryVocabularyActivity';

import { RepairPresetBackgrounds1796700000000 } from '../migrations/1796700000000-RepairPresetBackgrounds';

import { AddVocabularyTreeDiagram1796800000000 } from '../migrations/1796800000000-AddVocabularyTreeDiagram';

import { AddApiPerformanceIndexes1796900000000 } from '../migrations/1796900000000-AddApiPerformanceIndexes';

import { AddNormalPatternPreference1797000000000 } from '../migrations/1797000000000-AddNormalPatternPreference';
import { AddAccountMenuPins1797100000000 } from '../migrations/1797100000000-AddAccountMenuPins';
import { AddCaseInsensitiveEmailLookup1797200000000 } from '../migrations/1797200000000-AddCaseInsensitiveEmailLookup';

export const databaseConfig: TypeOrmModuleOptions = {
  type: 'better-sqlite3',
  // WAL keeps readers from blocking the single SQLite writer. Retain durable commits.
  enableWAL: true,
  statementCacheSize: 300,
  prepareDatabase: (db) => { db.pragma('synchronous = FULL'); },
  database: join(__dirname, '../../database/database.sqlite'),
  entities: [join(__dirname, '../**/*.entity{.ts,.js}')],
  // Existing schema must be migrated before a production release.
  synchronize: process.env.NODE_ENV !== 'production',
  // Run only this safe, additive migration in production; older legacy migrations
  // were never registered in this project's startup configuration.
  migrations: [
    AddCaseInsensitiveEmailLookup1797200000000,
    AddAccountMenuPins1797100000000,
    AddNormalPatternPreference1797000000000,
    AddApiPerformanceIndexes1796900000000,
    AddVocabularyTreeDiagram1796800000000,
    CreateVocabularyDateBackgrounds1796500000000,
    AddCategoryVocabularyActivity1796600000000,
    RepairPresetBackgrounds1796700000000,
    AddVocabularyTabSortOrder1795300000000,
    CreatePasswordResetChallenges1795400000000,
    CreateDataShares1795500000000,
    AddDataShareSummary1795500000001,
    AddSrsLastRating1795600000000,
    AddSrsPracticeHistory1795700000000,
    AddVocabularyPartOfSpeech1795800000000,
    AddVocabularySynonyms1795900000000,
    AddVocabularySelectedSynonym1796000000000,
    AddSeasonalThemesPreference1796100000000,
    CreateSeasonalEventStates1796200000000,
    RegisterGoogleBrowserVoices1796300000000,
    AddMultilingualVoices1796400000000,
  ],
  migrationsRun: process.env.NODE_ENV === 'production',
  logging: process.env.DB_LOG_QUERIES === 'true' ? ['query', 'error', 'warn'] : ['error', 'warn'],
};
