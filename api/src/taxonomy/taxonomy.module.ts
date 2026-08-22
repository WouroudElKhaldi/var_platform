import { Module } from '@nestjs/common';
import { CategoriesService } from './categories/categories.service';
import { CategoriesController } from './categories/categories.controller';
import { VerdictsService } from './verdicts/verdicts.service';
import { VerdictsController } from './verdicts/verdicts.controller';
import { TagsService } from './tags/tags.service';
import { TagsController } from './tags/tags.controller';

/**
 * Topics, verdict labels and tags. Grouped in one module because they share a
 * permission (`manage_taxonomy`), a dashboard section, and a lifecycle — and
 * exported so the content modules can reuse the services for validation rather
 * than reaching for Prisma directly.
 */
@Module({
  controllers: [CategoriesController, VerdictsController, TagsController],
  providers: [CategoriesService, VerdictsService, TagsService],
  exports: [CategoriesService, VerdictsService, TagsService],
})
export class TaxonomyModule {}
