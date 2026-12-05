import { VOCABULARY_LAYOUTS, type VocabularyLayout } from '../../../common/vocabulary-layout';
import { IsIn, IsString } from 'class-validator';

export class UpdateLayoutPreferenceDto {
  @IsString()
  @IsIn([...VOCABULARY_LAYOUTS])
  layout: VocabularyLayout;
}

