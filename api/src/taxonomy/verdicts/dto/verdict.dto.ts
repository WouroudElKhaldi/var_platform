import { ApiProperty, ApiPropertyOptional, PartialType } from '@nestjs/swagger';
import { IsHexColor, IsInt, IsOptional, IsString, MaxLength, Min, MinLength } from 'class-validator';

export class CreateVerdictDto {
  @ApiProperty()
  @IsString()
  @MinLength(1)
  @MaxLength(120)
  labelAr!: string;

  @ApiProperty()
  @IsString()
  @MinLength(1)
  @MaxLength(120)
  labelEn!: string;

  // Validated as a hex color because the frontend computes a readable text
  // color from its luminance (web/src/lib/contrast.ts). An unparseable value
  // would silently fall back to white text on an arbitrary background — the
  // exact contrast failure that fix was written to eliminate.
  @ApiPropertyOptional({ example: '#16a34a' })
  @IsOptional()
  @IsHexColor()
  color?: string;

  @ApiPropertyOptional({ minimum: 0 })
  @IsOptional()
  @IsInt()
  @Min(0)
  order?: number;
}

export class UpdateVerdictDto extends PartialType(CreateVerdictDto) {}
