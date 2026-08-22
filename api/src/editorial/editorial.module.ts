import { Module } from '@nestjs/common';
import { FactChecksService } from './fact-checks/fact-checks.service';
import { FactChecksController } from './fact-checks/fact-checks.controller';
import { SubmissionsService } from './submissions/submissions.service';
import { SubmissionsController } from './submissions/submissions.controller';
import { MediaService } from './media/media.service';
import { MediaController } from './media/media.controller';

/**
 * The editorial core: incoming claims, the fact-checks written from them, and
 * the files attached to both. One module because they form a single workflow —
 * a submission becomes a draft becomes a published fact-check.
 */
@Module({
  controllers: [SubmissionsController, FactChecksController, MediaController],
  providers: [SubmissionsService, FactChecksService, MediaService],
  exports: [SubmissionsService, FactChecksService, MediaService],
})
export class EditorialModule {}
