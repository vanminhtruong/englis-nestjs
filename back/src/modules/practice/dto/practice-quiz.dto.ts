import { Allow, ArrayNotEmpty, ArrayMaxSize, ArrayUnique, IsArray, IsOptional, IsString, IsUUID } from 'class-validator';

export class StartPracticeQuizDto {
  @IsOptional()
  @IsArray()
  @ArrayNotEmpty()
  @ArrayMaxSize(100)
  @ArrayUnique()
  @IsUUID('4', { each: true })
  vocabularyIds?: string[];

  @Allow()
  limit?: number | 'all';

  @IsOptional()
  @IsUUID('4')
  tabId?: string;

  @IsOptional()
  @IsUUID('4')
  previousFirstId?: string;

  @IsOptional()
  @IsUUID('4')
  previousSessionId?: string;

  @IsOptional()
  @IsString()
  date?: string;
}

export class AnswerPracticeQuizDto {
  @IsUUID('4')
  vocabularyId: string;

  @IsUUID('4')
  optionId: string;
}
