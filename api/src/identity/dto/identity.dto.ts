import { ApiProperty, ApiPropertyOptional, PartialType } from '@nestjs/swagger';
import {
  ArrayUnique, IsArray, IsBoolean, IsIn, IsOptional, IsString, MaxLength, MinLength,
} from 'class-validator';
import { allPermissionKeys } from '../../common/access/catalog';

// Validated against the catalogue so a typo becomes a 400 rather than a
// silently ineffective permission that looks granted in the UI.
const PERMISSION_KEYS = allPermissionKeys();

export class CreateRoleDto {
  @ApiProperty()
  @IsString()
  @MinLength(1)
  @MaxLength(60)
  name!: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(400)
  descriptionAr?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(400)
  descriptionEn?: string;

  @ApiPropertyOptional({ isArray: true, type: String })
  @IsOptional()
  @IsArray()
  @ArrayUnique()
  // Validated against the catalogue so a typo becomes a 400 rather than a
  // silently ineffective permission that looks granted in the UI.
  @IsIn(PERMISSION_KEYS, { each: true })
  permissions?: string[];
}

export class UpdateRoleDto extends PartialType(CreateRoleDto) {}

export class SetRolePermissionsDto {
  @ApiProperty({ isArray: true, type: String })
  @IsArray()
  @ArrayUnique()
  @IsIn(PERMISSION_KEYS, { each: true })
  permissions!: string[];
}

export class AssignRolesDto {
  @ApiProperty({ type: [String], description: 'Role ids the user should hold, replacing any current set' })
  @IsArray()
  @ArrayUnique()
  @IsString({ each: true })
  roleIds!: string[];
}

export class UpdateUserDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MinLength(1)
  @MaxLength(120)
  name?: string;

  @ApiPropertyOptional({ enum: ['ar', 'en'] })
  @IsOptional()
  @IsIn(['ar', 'en'])
  localePreference?: string;

  @ApiPropertyOptional({ enum: ['light', 'dark', 'system'] })
  @IsOptional()
  @IsIn(['light', 'dark', 'system'])
  themePreference?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  newsletterOptIn?: boolean;
}
