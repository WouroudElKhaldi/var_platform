import { ApiProperty, ApiPropertyOptional, PartialType } from '@nestjs/swagger';
import { IsOptional, IsString, IsUrl, MaxLength, MinLength } from 'class-validator';
import { PaginationQueryDto } from '../../../common/dto/pagination.dto';

export class CreateResourceDto {
  @ApiProperty() @IsString() @MinLength(1) @MaxLength(300) titleAr!: string;
  @ApiProperty() @IsString() @MinLength(1) @MaxLength(300) titleEn!: string;

  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(2000) descriptionAr?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(2000) descriptionEn?: string;

  @ApiPropertyOptional() @IsOptional() @IsString() fileUrl?: string;
  @ApiPropertyOptional() @IsOptional() @IsUrl({ require_protocol: true }) externalUrl?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() videoUrl?: string;

  // Free-text grouping label, not a Category relation — resources are grouped
  // by kind ("Guide", "Toolkit"), which is a different axis from the topic
  // taxonomy that classifies fact-checks.
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(120) category?: string;
}

export class UpdateResourceDto extends PartialType(CreateResourceDto) {}

export class ResourceQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional() @IsOptional() @IsString() category?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(200) q?: string;
}
