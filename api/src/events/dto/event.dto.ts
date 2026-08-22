import { ApiProperty, ApiPropertyOptional, PartialType } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsArray, IsBoolean, IsDateString, IsEmail, IsIn, IsInt, IsObject, IsOptional,
  IsString, MaxLength, Min, MinLength, ValidateNested,
} from 'class-validator';
import { PaginationQueryDto } from '../../common/dto/pagination.dto';

const FORMATS = ['ONSITE', 'ONLINE', 'HYBRID'] as const;
const FIELD_TYPES = [
  'TEXT', 'TEXTAREA', 'EMAIL', 'PHONE', 'SELECT', 'MULTI_SELECT', 'RADIO', 'DATE', 'FILE',
] as const;
const REGISTRATION_STATUSES = ['REGISTERED', 'WAITLISTED', 'CANCELLED', 'ATTENDED'] as const;

export class EventFormFieldDto {
  @ApiPropertyOptional({ description: 'Omit to create a new field' })
  @IsOptional() @IsString() id?: string;

  @ApiProperty({ enum: FIELD_TYPES })
  @IsIn(FIELD_TYPES as readonly string[])
  fieldType!: (typeof FIELD_TYPES)[number];

  @ApiProperty() @IsString() @MinLength(1) @MaxLength(200) labelAr!: string;
  @ApiProperty() @IsString() @MinLength(1) @MaxLength(200) labelEn!: string;

  @ApiPropertyOptional() @IsOptional() @IsBoolean() isRequired?: boolean;

  // Choice lists for SELECT/MULTI_SELECT/RADIO. Bilingual pairs, so an option
  // renders in the reader's own language rather than falling back to English.
  @ApiPropertyOptional({ type: [Object], description: '[{ valueAr, valueEn }]' })
  @IsOptional() @IsArray()
  options?: { valueAr: string; valueEn: string }[];

  @ApiPropertyOptional() @IsOptional() @IsInt() @Min(0) displayOrder?: number;
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(500) helpTextAr?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(500) helpTextEn?: string;
}

export class CreateEventDto {
  @ApiProperty() @IsString() @MinLength(1) @MaxLength(300) titleAr!: string;
  @ApiProperty() @IsString() @MinLength(1) @MaxLength(300) titleEn!: string;
  @ApiProperty() @IsString() @MinLength(1) descriptionAr!: string;
  @ApiProperty() @IsString() @MinLength(1) descriptionEn!: string;

  @ApiProperty({ enum: FORMATS })
  @IsIn(FORMATS as readonly string[])
  format!: (typeof FORMATS)[number];

  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(300) locationOrPlatformNote?: string;

  // Never returned to the public — only to confirmed registrants.
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(500) onlineLink?: string;

  @ApiPropertyOptional() @IsOptional() @IsInt() @Min(1) capacity?: number;
  @ApiPropertyOptional() @IsOptional() @IsBoolean() registrationOpen?: boolean;
  @ApiPropertyOptional() @IsOptional() @IsDateString() registrationDeadline?: string;

  @ApiProperty() @IsDateString() startsAt!: string;
  @ApiPropertyOptional() @IsOptional() @IsDateString() endsAt?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() coverImageUrl?: string;

  @ApiPropertyOptional({ type: [EventFormFieldDto] })
  @IsOptional() @IsArray() @ValidateNested({ each: true }) @Type(() => EventFormFieldDto)
  formFields?: EventFormFieldDto[];
}

export class UpdateEventDto extends PartialType(CreateEventDto) {}

export class SetFormFieldsDto {
  @ApiProperty({ type: [EventFormFieldDto] })
  @IsArray() @ValidateNested({ each: true }) @Type(() => EventFormFieldDto)
  fields!: EventFormFieldDto[];
}

export class RegisterDto {
  @ApiProperty() @IsString() @MinLength(1) @MaxLength(200) fullName!: string;
  @ApiProperty() @IsEmail() email!: string;

  // Keyed by EventFormField id. Validated against the event's actual fields in
  // the service — the shape is only known at runtime, so a static DTO can't
  // express it.
  @ApiProperty({ type: Object, description: 'Answers keyed by form-field id' })
  @IsObject()
  answers!: Record<string, unknown>;
}

export class UpdateRegistrationDto {
  @ApiProperty({ enum: REGISTRATION_STATUSES })
  @IsIn(REGISTRATION_STATUSES as readonly string[])
  status!: (typeof REGISTRATION_STATUSES)[number];
}

export class EventQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({ description: 'Only events that have not finished yet' })
  @IsOptional() @IsBoolean()
  upcoming?: boolean;

  @ApiPropertyOptional({ enum: FORMATS })
  @IsOptional() @IsIn(FORMATS as readonly string[])
  format?: (typeof FORMATS)[number];
}

export class RegistrationQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({ enum: REGISTRATION_STATUSES })
  @IsOptional() @IsIn(REGISTRATION_STATUSES as readonly string[])
  status?: (typeof REGISTRATION_STATUSES)[number];
}
