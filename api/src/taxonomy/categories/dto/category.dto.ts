import { ApiProperty, ApiPropertyOptional, PartialType } from '@nestjs/swagger';
import { IsInt, IsOptional, IsString, Matches, MaxLength, Min, MinLength } from 'class-validator';

export class CreateCategoryDto {
  // Both languages required, not optional — every content table is bilingual
  // from the first migration, and a half-translated category shows up as a
  // blank label on one side of the public site.
  @ApiProperty()
  @IsString()
  @MinLength(1)
  @MaxLength(120)
  nameAr!: string;

  @ApiProperty()
  @IsString()
  @MinLength(1)
  @MaxLength(120)
  nameEn!: string;

  @ApiPropertyOptional({ description: 'Derived from nameEn when omitted' })
  @IsOptional()
  @IsString()
  @MaxLength(140)
  // Unicode-aware: Arabic slugs are legitimate here (see slug.ts).
  @Matches(/^[\p{L}\p{N}-]+$/u, { message: 'slug may contain letters, numbers and hyphens only' })
  slug?: string;

  @ApiPropertyOptional({ minimum: 0 })
  @IsOptional()
  @IsInt()
  @Min(0)
  order?: number;
}

export class UpdateCategoryDto extends PartialType(CreateCategoryDto) {}
