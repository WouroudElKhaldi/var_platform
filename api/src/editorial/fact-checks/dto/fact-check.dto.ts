import { ApiProperty, ApiPropertyOptional, PartialType } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  ArrayUnique, IsArray, IsBoolean, IsIn, IsInt, IsOptional, IsString, IsUrl,
  MaxLength, Min, MinLength, ValidateNested,
} from 'class-validator';
import { PaginationQueryDto } from '../../../common/dto/pagination.dto';

const CONTENT_STATUSES = [
  'DRAFT', 'SUBMITTED_FOR_REVIEW', 'REVIEWED', 'APPROVED', 'PUBLISHED', 'UNPUBLISHED', 'ARCHIVED',
] as const;

export class FactCheckSourceDto {
  @ApiProperty() @IsString() @MinLength(1) @MaxLength(300) labelAr!: string;
  @ApiProperty() @IsString() @MinLength(1) @MaxLength(300) labelEn!: string;
  @ApiProperty() @IsUrl({ require_protocol: true }) url!: string;

  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(60) type?: string;

  // Archive link (Perma.cc / Ghost Archive style) — sources go dead, and a
  // fact-check whose evidence 404s is unverifiable.
  @ApiPropertyOptional() @IsOptional() @IsUrl({ require_protocol: true }) archivedUrl?: string;

  @ApiPropertyOptional() @IsOptional() @IsBoolean() isRightOfReply?: boolean;
  @ApiPropertyOptional() @IsOptional() @IsInt() @Min(0) order?: number;
}

export class CreateFactCheckDto {
  @ApiProperty() @IsString() @MinLength(1) @MaxLength(300) titleAr!: string;
  @ApiProperty() @IsString() @MinLength(1) @MaxLength(300) titleEn!: string;

  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(1000) summaryAr?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(1000) summaryEn?: string;

  // Claim and Response are separate fields, never one freeform body —
  // product.md's "Fact-check content structure". Both required in both
  // languages: a fact-check missing either half isn't a fact-check.
  @ApiProperty() @IsString() @MinLength(1) claimBodyAr!: string;
  @ApiProperty() @IsString() @MinLength(1) claimBodyEn!: string;
  @ApiProperty() @IsString() @MinLength(1) responseBodyAr!: string;
  @ApiProperty() @IsString() @MinLength(1) responseBodyEn!: string;

  @ApiPropertyOptional() @IsOptional() @IsString() categoryId?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() verdictId?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() submissionId?: string;

  @ApiPropertyOptional({ type: [String] })
  @IsOptional() @IsArray() @ArrayUnique() @IsString({ each: true })
  tagIds?: string[];

  @ApiPropertyOptional({ type: [FactCheckSourceDto] })
  @IsOptional() @IsArray() @ValidateNested({ each: true }) @Type(() => FactCheckSourceDto)
  sources?: FactCheckSourceDto[];

  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(300) seoTitleAr?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(300) seoTitleEn?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(500) seoDescriptionAr?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(500) seoDescriptionEn?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() coverImageUrl?: string;
}

// `status` is deliberately absent from create/update — moving through the
// lifecycle goes via the dedicated transition endpoint, which is where the
// publication bar and the permission checks live. Allowing status as a plain
// field would let a PATCH bypass both.
export class UpdateFactCheckDto extends PartialType(CreateFactCheckDto) {}

export class TransitionFactCheckDto {
  @ApiProperty({ enum: CONTENT_STATUSES })
  @IsIn(CONTENT_STATUSES as readonly string[])
  status!: (typeof CONTENT_STATUSES)[number];

  @ApiPropertyOptional({ description: 'Reviewer feedback, recorded in the activity log' })
  @IsOptional() @IsString() @MaxLength(2000)
  note?: string;
}

export class FactCheckQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({ enum: CONTENT_STATUSES })
  @IsOptional() @IsIn(CONTENT_STATUSES as readonly string[])
  status?: (typeof CONTENT_STATUSES)[number];

  @ApiPropertyOptional() @IsOptional() @IsString() categoryId?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() categorySlug?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() verdictId?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() authorId?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(200) q?: string;
}
