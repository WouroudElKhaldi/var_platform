import { Body, Controller, Get, Param, Patch, Post, Put, Query } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { AllowAnonymous, CurrentUser, RequireArea, RequireAction } from '../../common/decorators';
import type { RequestUser } from '../../common/permissions';
import { SubmissionsService } from './submissions.service';
import {
  AddNoteDto, AssignSubmissionDto, CreateSubmissionDto, SubmissionQueryDto, UpdateSubmissionDto,
} from './dto/submission.dto';

@ApiTags('submissions')
@Controller('submissions')
export class SubmissionsController {
  constructor(private readonly submissions: SubmissionsService) {}

  /**
   * Public intake. Tightly rate-limited on top of the global default — this is
   * the one endpoint anonymous users can write through, so it's the obvious
   * spam target.
   */
  @Post()
  @AllowAnonymous()
  @Throttle({ default: { ttl: 3600_000, limit: 10 } })
  @ApiOperation({ summary: 'Submit a claim for checking' })
  create(@Body() dto: CreateSubmissionDto, @CurrentUser() user?: RequestUser) {
    return this.submissions.create(dto, user);
  }

  @Get('mine')
  @ApiOperation({ summary: "The signed-in user's own reports" })
  findMine(@CurrentUser() user: RequestUser) {
    return this.submissions.findMine(user.id);
  }

  @Get('counts')
  @RequireArea('submissions')
  @ApiOperation({ summary: 'Submission counts per status, for queue badges' })
  counts(@CurrentUser() user: RequestUser) {
    return this.submissions.statusCounts(user);
  }

  @Get()
  @RequireArea('submissions')
  @ApiOperation({ summary: 'Triage queue, scoped to what the caller may see' })
  findAll(@Query() query: SubmissionQueryDto, @CurrentUser() user: RequestUser) {
    return this.submissions.findAll(query, user);
  }

  @Get(':id')
  @RequireArea('submissions')
  @ApiOperation({ summary: 'A single submission with its notes and media' })
  findOne(@Param('id') id: string, @CurrentUser() user: RequestUser) {
    return this.submissions.findOne(id, user);
  }

  @Patch(':id')
  @RequireArea('submissions')
  @ApiOperation({ summary: 'Update a submission’s status, priority or content' })
  update(@Param('id') id: string, @Body() dto: UpdateSubmissionDto, @CurrentUser() user: RequestUser) {
    return this.submissions.update(id, dto, user);
  }

  @Put(':id/assignee')
  @RequireAction('submissions.assign')
  @ApiOperation({ summary: 'Assign or unassign a submission' })
  assign(@Param('id') id: string, @Body() dto: AssignSubmissionDto, @CurrentUser() user: RequestUser) {
    return this.submissions.assign(id, dto, user);
  }

  @Post(':id/convert')
  @RequireAction('submissions.convert')
  @ApiOperation({ summary: 'Start a fact-check draft from this report' })
  convert(@Param('id') id: string, @CurrentUser() user: RequestUser) {
    return this.submissions.convertToDraft(id, user);
  }

  @Post(':id/notes')
  @RequireArea('submissions')
  @ApiOperation({ summary: 'Add an internal note' })
  addNote(@Param('id') id: string, @Body() dto: AddNoteDto, @CurrentUser() user: RequestUser) {
    return this.submissions.addNote(id, dto.body, user);
  }
}
