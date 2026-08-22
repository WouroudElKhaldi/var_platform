import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsArray, IsIn, IsInt, IsOptional, IsString, MaxLength, Min, MinLength, ValidateNested,
} from 'class-validator';

const LAYOUTS = ['about', 'steps', 'cards', 'document'] as const;
const VARIANTS = ['default', 'highlight', 'quote'] as const;

export class StaticPageSectionDto {
  @ApiPropertyOptional({ description: 'Omit to create a new section' })
  @IsOptional() @IsString() id?: string;

  @ApiProperty() @IsString() @MaxLength(60) icon!: string;

  @ApiProperty({ enum: VARIANTS })
  @IsIn(VARIANTS as readonly string[])
  variant!: (typeof VARIANTS)[number];

  @ApiProperty() @IsString() @MinLength(1) @MaxLength(300) titleAr!: string;
  @ApiProperty() @IsString() @MinLength(1) @MaxLength(300) titleEn!: string;
  @ApiProperty() @IsString() bodyAr!: string;
  @ApiProperty() @IsString() bodyEn!: string;

  @ApiPropertyOptional() @IsOptional() @IsInt() @Min(0) order?: number;
}

export class UpdateStaticPageDto {
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(300) titleAr?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(300) titleEn?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(200) eyebrowAr?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(200) eyebrowEn?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(2000) introAr?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(2000) introEn?: string;

  @ApiPropertyOptional({ enum: LAYOUTS })
  @IsOptional() @IsIn(LAYOUTS as readonly string[])
  layout?: (typeof LAYOUTS)[number];

  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(60) icon?: string;

  // Sections are sent as a complete ordered list, replacing what's stored —
  // matching how the dashboard edits them (add/remove/drag, then Save).
  @ApiPropertyOptional({ type: [StaticPageSectionDto] })
  @IsOptional() @IsArray() @ValidateNested({ each: true }) @Type(() => StaticPageSectionDto)
  sections?: StaticPageSectionDto[];
}
