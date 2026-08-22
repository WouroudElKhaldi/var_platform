import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsBoolean, IsEmail, IsIn, IsOptional, IsString, MaxLength, MinLength } from 'class-validator';
import { PaginationQueryDto } from '../../common/dto/pagination.dto';

const COMMENT_STATUSES = ['PENDING', 'APPROVED', 'HIDDEN'] as const;
const ERROR_REPORT_STATUSES = ['NEW', 'REVIEWED', 'RESOLVED', 'DISMISSED'] as const;
const CONTACT_STATUSES = ['NEW', 'READ', 'RESPONDED'] as const;

/* ---------------- Comments ---------------- */

export class CreateCommentDto {
  @ApiProperty()
  @IsString() @MinLength(1) @MaxLength(4000)
  body!: string;
}

export class ModerateCommentDto {
  @ApiProperty({ enum: COMMENT_STATUSES })
  @IsIn(COMMENT_STATUSES as readonly string[])
  status!: (typeof COMMENT_STATUSES)[number];
}

export class CommentQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({ enum: COMMENT_STATUSES })
  @IsOptional() @IsIn(COMMENT_STATUSES as readonly string[])
  status?: (typeof COMMENT_STATUSES)[number];

  @ApiPropertyOptional() @IsOptional() @IsString() factCheckId?: string;
}

/* ---------------- Error reports ---------------- */

export class CreateErrorReportDto {
  @ApiPropertyOptional({ description: 'The fact-check the correction concerns' })
  @IsOptional() @IsString()
  factCheckId?: string;

  // Optional so a reader can report an error without handing over their
  // identity — a correction is worth having regardless of who sent it.
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(120) reporterName?: string;
  @ApiPropertyOptional() @IsOptional() @IsEmail() reporterEmail?: string;

  @ApiProperty()
  @IsString() @MinLength(10) @MaxLength(4000)
  message!: string;
}

export class UpdateErrorReportDto {
  @ApiProperty({ enum: ERROR_REPORT_STATUSES })
  @IsIn(ERROR_REPORT_STATUSES as readonly string[])
  status!: (typeof ERROR_REPORT_STATUSES)[number];
}

export class ErrorReportQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({ enum: ERROR_REPORT_STATUSES })
  @IsOptional() @IsIn(ERROR_REPORT_STATUSES as readonly string[])
  status?: (typeof ERROR_REPORT_STATUSES)[number];
}

/* ---------------- Contact ---------------- */

export class CreateContactMessageDto {
  @ApiProperty() @IsString() @MinLength(1) @MaxLength(120) name!: string;
  @ApiProperty() @IsEmail() email!: string;
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(200) subject?: string;
  @ApiProperty() @IsString() @MinLength(10) @MaxLength(5000) message!: string;

  @ApiPropertyOptional({ description: 'Flags this as a "join the team" enquiry' })
  @IsOptional() @IsBoolean()
  isJoinTeamRequest?: boolean;
}

export class UpdateContactMessageDto {
  @ApiProperty({ enum: CONTACT_STATUSES })
  @IsIn(CONTACT_STATUSES as readonly string[])
  status!: (typeof CONTACT_STATUSES)[number];
}

export class ContactQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({ enum: CONTACT_STATUSES })
  @IsOptional() @IsIn(CONTACT_STATUSES as readonly string[])
  status?: (typeof CONTACT_STATUSES)[number];

  @ApiPropertyOptional() @IsOptional() @IsBoolean() isJoinTeamRequest?: boolean;
}

/* ---------------- Newsletter ---------------- */

export class SubscribeDto {
  @ApiProperty() @IsEmail() email!: string;

  @ApiPropertyOptional({ description: 'Where the signup came from, e.g. "footer"' })
  @IsOptional() @IsString() @MaxLength(60)
  source?: string;
}

export class NewsletterQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({ enum: ['SUBSCRIBED', 'UNSUBSCRIBED', 'PENDING'] })
  @IsOptional() @IsIn(['SUBSCRIBED', 'UNSUBSCRIBED', 'PENDING'])
  status?: 'SUBSCRIBED' | 'UNSUBSCRIBED' | 'PENDING';
}
