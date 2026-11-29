import { IsNotEmpty, IsString, IsBoolean, IsNumber, IsEnum, IsOptional, IsUUID } from 'class-validator';
import { PracticeType } from '../../../entities/practice-history.entity';

export class SubmitPracticeDto {
  @IsString()
  @IsNotEmpty()
  vocabularyId: string;

  @IsEnum(PracticeType)
  @IsNotEmpty()
  practiceType: PracticeType;

  @IsOptional()
  @IsUUID('4')
  attemptId?: string;

  @IsBoolean()
  @IsNotEmpty()
  isCorrect: boolean;

  @IsString()
  userAnswer: string;

  @IsNumber()
  timeSpent: number;

  @IsNumber()
  score: number;

  @IsNumber()
  @IsNotEmpty()
  questionStartTime: number;
}
