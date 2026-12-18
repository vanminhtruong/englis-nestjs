import { ArrayMaxSize, IsArray, IsBoolean, IsIn, IsOptional, IsString, MaxLength, Validate, ValidateIf, ValidatorConstraint, ValidatorConstraintInterface } from 'class-validator';

const accountMenuLinks = ['profile', 'voiceSettings', 'favorites', 'forgottenWords', 'history', 'vocabulary-audit', 'learningProgress'];

@ValidatorConstraint({ name: 'distinctAccountMenuPins', async: false })
class DistinctAccountMenuPins implements ValidatorConstraintInterface {
  validate(value: unknown): boolean {
    if (!Array.isArray(value)) return false;
    const occupied = value.filter(pin => pin !== null);
    return new Set(occupied).size === occupied.length;
  }

  defaultMessage(): string {
    return 'The same shortcut cannot be pinned in both slots';
  }
}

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
  @IsArray()
  @ArrayMaxSize(2)
  @Validate(DistinctAccountMenuPins)
  @IsIn([...accountMenuLinks, null], { each: true })
  accountMenuPins?: (string | null)[];

  @ValidateIf((_, value) => value !== undefined)
  @IsBoolean()
  vocabularyTreeDiagram?: boolean;
}
