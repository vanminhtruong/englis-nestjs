import { IsBoolean, IsOptional, IsString, MaxLength, ValidateIf } from 'class-validator';

export class UpdateProfileDto {
  @IsOptional()
  @IsString()
  @MaxLength(100)
  fullName?: string;

  @IsOptional()
  @IsString()
  avatar?: string;

  @IsOptional()
  @IsString()
  theme?: string;

  @ValidateIf((_, value) => value !== undefined)
  @IsBoolean()
  seasonalThemesEnabled?: boolean;

  @ValidateIf((_, value) => value !== undefined)
  @IsBoolean()
  normalPatternEnabled?: boolean;

  @ValidateIf((_, value) => value !== undefined)
  @IsBoolean()
  vocabularyTreeDiagram?: boolean;
}
