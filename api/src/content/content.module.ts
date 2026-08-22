import { Module } from '@nestjs/common';
import { ArticlesService } from './articles/articles.service';
import { ArticlesController } from './articles/articles.controller';
import { ResourcesService } from './resources/resources.service';
import { ResourcesController } from './resources/resources.controller';
import { StaticPagesService } from './static-pages/static-pages.service';
import { StaticPagesController } from './static-pages/static-pages.controller';

/** Secondary content: articles, resources, and the editable About-menu pages. */
@Module({
  controllers: [ArticlesController, ResourcesController, StaticPagesController],
  providers: [ArticlesService, ResourcesService, StaticPagesService],
  exports: [ArticlesService, ResourcesService, StaticPagesService],
})
export class ContentModule {}
