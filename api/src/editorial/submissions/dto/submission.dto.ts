import { ApiProperty, ApiPropertyOptional, PartialType } from '@nestjs/swagger';
import { IsIn, IsOptional, IsString, IsUrl, MaxLength, MinLength } from 'class-validator';
import { PaginationQueryDto } from '../../../common/dto/pagination.dto';

const REPORT_TYPES = ['CLAIM', 'LINK', 'PHOTO', 'VIDEO', 'AI_IMAGE'] as const;
const SUBMISSION_STATUSES = [
  'NEW', 'TRIAGED', 'IN_DRAFT', 'SUBMITTED_FOR_REVIEW', 'REVIEWED',
  'APPROVED', 'PUBLISHED', 'REJECTED', 'ARCHIVED',
] as const;
const PRIORITIES = ['LOW', 'NORMAL', 'HIGH', 'URGENT'] as const;

export class CreateSubmissionDto {
  @ApiProperty({ enum: REPORT_TYPES })
  @IsIn(REPORT_TYPES as readonly string[])
  reportType!: (typeof REPORT_TYPES)[number];

  // Either the claim text or a link is expected, depending on reportType. Not
  // enforced as a cross-field rule here because a PHOTO/VIDEO report may carry
  // neither — its content is the attached media instead.
  @ApiPropertyOptional()
  @IsOptional() @IsString() @MinLength(1) @MaxLength(5000)
  claimText?: string;

  @ApiPropertyOptional()
  @IsOptional() @IsUrl({ require_protocol: true })
  linkUrl?: string;

  @ApiPropertyOptional({ enum: PRIORITIES })
  @IsOptional() @IsIn(PRIORITIES as readonly string[])
  priority?: (typeof PRIORITIES)[number];
}

export class UpdateSubmissionDto extends PartialType(CreateSubmissionDto) {
  @ApiPropertyOptional({ enum: SUBMISSION_STATUSES })
  @IsOptional() @IsIn(SUBMISSION_STATUSES as readonly string[])
  status?: (typeof SUBMISSION_STATUSES)[number];
}

export class AssignSubmissionDto {
  @ApiPropertyOptional({ description: 'Null to unassign' })
  @IsOptional() @IsString()
  assigneeId?: string;
}

export class AddNoteDto {
  @ApiProperty()
  @IsString() @MinLength(1) @MaxLength(4000)
  body!: string;
}

export class SubmissionQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({ enum: SUBMISSION_STATUSES })
  @IsOptional() @IsIn(SUBMISSION_STATUSES as readonly string[])
  status?: (typeof SUBMISSION_STATUSES)[number];

  @ApiPropertyOptional({ enum: PRIORITIES })
  @IsOptional() @IsIn(PRIORITIES as readonly string[])
  priority?: (typeof PRIORITIES)[number];

  @ApiPropertyOptional({ enum: REPORT_TYPES })
  @IsOptional() @IsIn(REPORT_TYPES as readonly string[])
  reportType?: (typeof REPORT_TYPES)[number];

  @ApiPropertyOptional() @IsOptional() @IsString() assigneeId?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(200) q?: string;
}
