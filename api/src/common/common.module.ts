import { Global, Module } from '@nestjs/common';
import { ActivityLogService } from './services/activity-log.service';

/**
 * Cross-cutting services every feature module needs. Global so modules don't
 * each have to import it — the activity log in particular should be as close to
 * zero-friction as possible, because the failure mode is someone skipping it.
 */
@Global()
@Module({
  providers: [ActivityLogService],
  exports: [ActivityLogService],
})
export class CommonModule {}
