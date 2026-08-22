import { Module } from '@nestjs/common';
import { ActivityLogController } from './activity-log.controller';
import { SearchController } from './search.controller';

/**
 * Cross-cutting reads that span every other module: the activity log's read
 * side, and site-wide search. Both are query-only — no services of their own,
 * since neither owns any data.
 */
@Module({
  controllers: [ActivityLogController, SearchController],
})
export class InsightsModule {}
