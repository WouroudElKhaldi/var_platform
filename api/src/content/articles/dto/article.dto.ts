import { ApiProperty, ApiPropertyOptional, PartialType } from '@nestjs/swagger';
import { IsIn, IsOptional, IsString, IsUrl, MaxLength, MinLength } from 'class-validator';
import { PaginationQueryDto } from '../../../common/dto/pagination.dto';

const CONTENT_STATUSES = [
  'DRAFT', 'SUBMITTED_FOR_REVIEW', 'REVIEWED', 'APPROVED', 'PUBLISHED', 'UNPUBLISHED', 'ARCHIVED',
] as const;
const ORIGINS = ['SUBMISSION', 'TEAM'] as const;

export class CreateArticleDto {
  @ApiProperty() @IsString() @MinLength(1) @MaxLength(300) titleAr!: string;
  @ApiProperty() @IsString() @MinLength(1) @MaxLength(300) titleEn!: string;

  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(1000) summaryAr?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(1000) summaryEn?: string;

  @ApiProperty() @IsString() @MinLength(1) bodyAr!: string;
  @ApiProperty() @IsString() @MinLength(1) bodyEn!: string;

  @ApiPropertyOptional() @IsOptional() @IsString() categoryId?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() coverImageUrl?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() videoUrl?: string;

  // The original news item this article examines — kept distinct from the body
  // so a reader can see what was actually claimed, separately from VAR's words.
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(2000) originalNewsSummaryAr?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(2000) originalNewsSummaryEn?: string;
  @ApiPropertyOptional() @IsOptional() @IsUrl({ require_protocol: true }) originalNewsUrl?: string;

  @ApiPropertyOptional({ enum: ORIGINS })
  @IsOptional() @IsIn(ORIGINS as readonly string[])
  originalNewsOrigin?: (typeof ORIGINS)[number];

  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(200) originalNewsSubmittedByAr?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(200) originalNewsSubmittedByEn?: string;

  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(300) seoTitleAr?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(300) seoTitleEn?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(500) seoDescriptionAr?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(500) seoDescriptionEn?: string;
}

export class UpdateArticleDto extends PartialType(CreateArticleDto) {}

export class TransitionArticleDto {
  @ApiProperty({ enum: CONTENT_STATUSES })
  @IsIn(CONTENT_STATUSES as readonly string[])
  status!: (typeof CONTENT_STATUSES)[number];
}

export class ArticleQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({ enum: CONTENT_STATUSES })
  @IsOptional() @IsIn(CONTENT_STATUSES as readonly string[])
  status?: (typeof CONTENT_STATUSES)[number];

  @ApiPropertyOptional() @IsOptional() @IsString() categoryId?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(200) q?: string;
}
