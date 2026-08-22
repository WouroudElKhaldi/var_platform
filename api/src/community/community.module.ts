import { Module } from '@nestjs/common';
import { CommentsService } from './comments/comments.service';
import { FeedbackService } from './feedback/feedback.service';
import {
  CommentsController,
  ContactController,
  ErrorReportsController,
  NewsletterController,
} from './community.controller';

/**
 * Everything the public sends inward: comments, correction reports, contact
 * messages and newsletter signups. All of it is rate-limited and lands in a
 * staff-facing queue rather than going live unreviewed.
 */
@Module({
  controllers: [
    CommentsController,
    ErrorReportsController,
    ContactController,
    NewsletterController,
  ],
  providers: [CommentsService, FeedbackService],
  exports: [CommentsService, FeedbackService],
})
export class CommunityModule {}
