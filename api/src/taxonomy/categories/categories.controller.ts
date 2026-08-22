import { Body, Controller, Delete, Get, HttpCode, Param, Patch, Post, Put } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { AllowAnonymous, CurrentUser, RequireArea } from '../../common/decorators';
import type { RequestUser } from '../../common/permissions';
import { ReorderDto } from '../dto/reorder.dto';
import { CategoriesService } from './categories.service';
import { CreateCategoryDto, UpdateCategoryDto } from './dto/category.dto';

/**
 * Reads are anonymous — the public site's category filters and nav menus need
 * them before anyone signs in. Writes require `manage_taxonomy`.
 *
 * Note the asymmetry is per-route, not per-controller: putting @AllowAnonymous
 * on the class would open the writes too, which is exactly the kind of
 * accidental hole the closed-by-default guard exists to prevent.
 */
@ApiTags('taxonomy')
@Controller('categories')
export class CategoriesController {
  constructor(private readonly categories: CategoriesService) {}

  @Get()
  @AllowAnonymous()
  @ApiOperation({ summary: 'List all topics, in display order' })
  findAll() {
    return this.categories.findAll();
  }

  @Get('slug/:slug')
  @AllowAnonymous()
  @ApiOperation({ summary: 'Look up a topic by its slug' })
  findBySlug(@Param('slug') slug: string) {
    return this.categories.findBySlug(slug);
  }

  @Get(':id')
  @AllowAnonymous()
  @ApiOperation({ summary: 'A single topic by id' })
  findOne(@Param('id') id: string) {
    return this.categories.findOne(id);
  }

  @Post()
  @RequireArea('categories', 'edit')
  @ApiOperation({ summary: 'Create a topic' })
  create(@Body() dto: CreateCategoryDto, @CurrentUser() user: RequestUser) {
    return this.categories.create(dto, user);
  }

  /**
   * Declared before the `:id` routes below. Express matches in declaration
   * order, so a later `PUT /categories/reorder` would otherwise be captured by
   * `PUT /categories/:id` with id='reorder'.
   */
  @Put('reorder')
  @RequireArea('categories', 'edit')
  @ApiOperation({ summary: 'Persist a new display order for every topic' })
  reorder(@Body() dto: ReorderDto, @CurrentUser() user: RequestUser) {
    return this.categories.reorder(dto.orderedIds, user);
  }

  @Patch(':id')
  @RequireArea('categories', 'edit')
  @ApiOperation({ summary: 'Update a topic' })
  update(
    @Param('id') id: string,
    @Body() dto: UpdateCategoryDto,
    @CurrentUser() user: RequestUser,
  ) {
    return this.categories.update(id, dto, user);
  }

  @Delete(':id')
  @HttpCode(204)
  @RequireArea('categories', 'edit')
  @ApiOperation({ summary: 'Delete a topic, if nothing references it' })
  async remove(@Param('id') id: string, @CurrentUser() user: RequestUser) {
    await this.categories.remove(id, user);
  }
}
