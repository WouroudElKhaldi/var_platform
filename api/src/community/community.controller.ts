import { Body, Controller, Delete, Get, HttpCode, Param, Patch, Post, Query } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { AllowAnonymous, CurrentUser, RequireArea, RequireAction } from '../common/decorators';
import type { RequestUser } from '../common/permissions';
import { CommentsService } from './comments/comments.service';
import { FeedbackService } from './feedback/feedback.service';
import {
  CommentQueryDto, ContactQueryDto, CreateCommentDto, CreateContactMessageDto,
  CreateErrorReportDto, ErrorReportQueryDto, ModerateCommentDto, NewsletterQueryDto,
  SubscribeDto, UpdateContactMessageDto, UpdateErrorReportDto,
} from './dto/community.dto';

/** Anonymous write endpoints are rate-limited well below the global default. */
const PUBLIC_WRITE_LIMIT = { default: { ttl: 3600_000, limit: 10 } };

@ApiTags('comments')
@Controller('comments')
export class CommentsController {
  constructor(private readonly comments: CommentsService) {}

  @Get('fact-check/:factCheckId')
  @AllowAnonymous()
  @ApiOperation({ summary: 'Approved comments on a fact-check' })
  findForFactCheck(@Param('factCheckId') factCheckId: string) {
    return this.comments.findForFactCheck(factCheckId);
  }

  /** Requires a session — comments are attributed, never anonymous. */
  @Post('fact-check/:factCheckId')
  @Throttle(PUBLIC_WRITE_LIMIT)
  @ApiOperation({ summary: 'Post a comment (held for moderation)' })
  create(
    @Param('factCheckId') factCheckId: string,
    @Body() dto: CreateCommentDto,
    @CurrentUser() user: RequestUser,
  ) {
    return this.comments.create(factCheckId, dto.body, user);
  }

  @Get('moderation')
  @RequireAction('comments.moderate')
  @ApiOperation({ summary: 'Moderation queue' })
  findAll(@Query() query: CommentQueryDto) {
    return this.comments.findAll(query);
  }

  @Get('moderation/pending-count')
  @RequireAction('comments.moderate')
  @ApiOperation({ summary: 'Pending comment count, for the dashboard badge' })
  pendingCount() {
    return this.comments.pendingCount();
  }

  @Patch(':id/status')
  @RequireAction('comments.moderate')
  @ApiOperation({ summary: 'Approve or hide a comment' })
  moderate(
    @Param('id') id: string,
    @Body() dto: ModerateCommentDto,
    @CurrentUser() user: RequestUser,
  ) {
    return this.comments.moderate(id, dto, user);
  }

  /** Authors may delete their own; moderators may delete any. */
  @Delete(':id')
  @HttpCode(204)
  @ApiOperation({ summary: 'Delete a comment' })
  async remove(@Param('id') id: string, @CurrentUser() user: RequestUser) {
    await this.comments.remove(id, user);
  }
}

@ApiTags('error-reports')
@Controller('error-reports')
export class ErrorReportsController {
  constructor(private readonly feedback: FeedbackService) {}

  @Post()
  @AllowAnonymous()
  @Throttle(PUBLIC_WRITE_LIMIT)
  @ApiOperation({ summary: 'Report an error in a fact-check' })
  create(@Body() dto: CreateErrorReportDto, @CurrentUser() user?: RequestUser) {
    return this.feedback.createErrorReport(dto, user);
  }

  @Get()
  @RequireArea('error_reports', 'edit')
  @ApiOperation({ summary: 'Correction reports queue' })
  findAll(@Query() query: ErrorReportQueryDto) {
    return this.feedback.findErrorReports(query);
  }

  @Patch(':id')
  @RequireArea('error_reports', 'edit')
  @ApiOperation({ summary: 'Update a correction report’s status' })
  update(
    @Param('id') id: string,
    @Body() dto: UpdateErrorReportDto,
    @CurrentUser() user: RequestUser,
  ) {
    return this.feedback.updateErrorReport(id, dto, user);
  }
}

@ApiTags('contact')
@Controller('contact')
export class ContactController {
  constructor(private readonly feedback: FeedbackService) {}

  @Post()
  @AllowAnonymous()
  @Throttle(PUBLIC_WRITE_LIMIT)
  @ApiOperation({ summary: 'Send a message to the team' })
  create(@Body() dto: CreateContactMessageDto) {
    return this.feedback.createContactMessage(dto);
  }

  @Get()
  @RequireArea('contact_messages', 'edit')
  @ApiOperation({ summary: 'Contact inbox' })
  findAll(@Query() query: ContactQueryDto) {
    return this.feedback.findContactMessages(query);
  }

  @Patch(':id')
  @RequireArea('contact_messages', 'edit')
  @ApiOperation({ summary: 'Mark a message read or responded' })
  update(
    @Param('id') id: string,
    @Body() dto: UpdateContactMessageDto,
    @CurrentUser() user: RequestUser,
  ) {
    return this.feedback.updateContactMessage(id, dto, user);
  }
}

@ApiTags('newsletter')
@Controller('newsletter')
export class NewsletterController {
  constructor(private readonly feedback: FeedbackService) {}

  @Post('subscribe')
  @AllowAnonymous()
  @Throttle(PUBLIC_WRITE_LIMIT)
  @ApiOperation({ summary: 'Request a newsletter subscription' })
  subscribe(@Body() dto: SubscribeDto) {
    return this.feedback.subscribe(dto);
  }

  @Post('confirm')
  @AllowAnonymous()
  @Throttle(PUBLIC_WRITE_LIMIT)
  @ApiOperation({ summary: 'Confirm a pending subscription' })
  confirm(@Body() dto: SubscribeDto) {
    return this.feedback.confirm(dto.email);
  }

  @Post('unsubscribe')
  @AllowAnonymous()
  @Throttle(PUBLIC_WRITE_LIMIT)
  @ApiOperation({ summary: 'Unsubscribe an address' })
  unsubscribe(@Body() dto: SubscribeDto) {
    return this.feedback.unsubscribe(dto.email);
  }

  @Get('subscribers')
  @RequireArea('newsletter')
  @ApiOperation({ summary: 'Subscriber list' })
  findSubscribers(@Query() query: NewsletterQueryDto) {
    return this.feedback.findSubscribers(query);
  }
}
