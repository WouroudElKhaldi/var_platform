import { ApiProperty, ApiPropertyOptional, PartialType } from '@nestjs/swagger';
import { IsOptional, IsString, Matches, MaxLength, MinLength } from 'class-validator';

export class CreateTagDto {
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
  @Matches(/^[\p{L}\p{N}-]+$/u, { message: 'slug may contain letters, numbers and hyphens only' })
  slug?: string;
}

export class UpdateTagDto extends PartialType(CreateTagDto) {}
