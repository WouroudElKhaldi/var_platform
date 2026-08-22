import { Body, Controller, Delete, Get, HttpCode, Param, Patch, Post, Query } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { AllowAnonymous, CurrentUser, RequireArea } from '../../common/decorators';
import type { RequestUser } from '../../common/permissions';
import { ArticlesService } from './articles.service';
import {
  ArticleQueryDto,
  CreateArticleDto,
  TransitionArticleDto,
  UpdateArticleDto,
} from './dto/article.dto';

@ApiTags('articles')
@Controller('articles')
export class ArticlesController {
  constructor(private readonly articles: ArticlesService) {}

  @Get()
  @AllowAnonymous()
  @ApiOperation({ summary: 'Published articles' })
  findPublished(@Query() query: ArticleQueryDto) {
    return this.articles.findPublished(query);
  }

  // Before ':id' so the literal segment is not captured by the param route.
  @Get('manage')
  @RequireArea('articles')
  @ApiOperation({ summary: 'All articles in any status, for the dashboard' })
  findForStaff(@Query() query: ArticleQueryDto) {
    return this.articles.findForStaff(query);
  }

  @Get('manage/:id')
  @RequireArea('articles')
  @ApiOperation({ summary: 'A single article in any status' })
  findOneForStaff(@Param('id') id: string) {
    return this.articles.findOne(id);
  }

  @Get('slug/:slug')
  @AllowAnonymous()
  @ApiOperation({ summary: 'A published article by slug' })
  findBySlug(@Param('slug') slug: string) {
    return this.articles.findBySlug(slug);
  }

  @Post()
  @RequireArea('articles', 'edit')
  @ApiOperation({ summary: 'Create a draft article' })
  create(@Body() dto: CreateArticleDto, @CurrentUser() user: RequestUser) {
    return this.articles.create(dto, user);
  }

  @Patch(':id')
  @RequireArea('articles', 'edit')
  @ApiOperation({ summary: 'Edit an article' })
  update(@Param('id') id: string, @Body() dto: UpdateArticleDto, @CurrentUser() user: RequestUser) {
    return this.articles.update(id, dto, user);
  }

  @Post(':id/transition')
  @ApiOperation({ summary: 'Move an article through its lifecycle' })
  transition(
    @Param('id') id: string,
    @Body() dto: TransitionArticleDto,
    @CurrentUser() user: RequestUser,
  ) {
    return this.articles.transition(id, dto, user);
  }

  @Delete(':id')
  @HttpCode(204)
  @RequireArea('articles', 'edit')
  @ApiOperation({ summary: 'Delete an unpublished article' })
  async remove(@Param('id') id: string, @CurrentUser() user: RequestUser) {
    await this.articles.remove(id, user);
  }
}
