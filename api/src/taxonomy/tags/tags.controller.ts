import { Body, Controller, Delete, Get, HttpCode, Param, Patch, Post } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { AllowAnonymous, CurrentUser, RequireArea } from '../../common/decorators';
import type { RequestUser } from '../../common/permissions';
import { TagsService } from './tags.service';
import { CreateTagDto, UpdateTagDto } from './dto/tag.dto';

@ApiTags('taxonomy')
@Controller('tags')
export class TagsController {
  constructor(private readonly tags: TagsService) {}

  @Get()
  @AllowAnonymous()
  @ApiOperation({ summary: 'List all tags, alphabetically' })
  findAll() {
    return this.tags.findAll();
  }

  @Get('slug/:slug')
  @AllowAnonymous()
  @ApiOperation({ summary: 'Look up a tag by its slug' })
  findBySlug(@Param('slug') slug: string) {
    return this.tags.findBySlug(slug);
  }

  @Get(':id')
  @AllowAnonymous()
  @ApiOperation({ summary: 'A single tag by id' })
  findOne(@Param('id') id: string) {
    return this.tags.findOne(id);
  }

  @Post()
  @RequireArea('tags', 'edit')
  @ApiOperation({ summary: 'Create a tag' })
  create(@Body() dto: CreateTagDto, @CurrentUser() user: RequestUser) {
    return this.tags.create(dto, user);
  }

  @Patch(':id')
  @RequireArea('tags', 'edit')
  @ApiOperation({ summary: 'Update a tag' })
  update(@Param('id') id: string, @Body() dto: UpdateTagDto, @CurrentUser() user: RequestUser) {
    return this.tags.update(id, dto, user);
  }

  @Delete(':id')
  @HttpCode(204)
  @RequireArea('tags', 'edit')
  @ApiOperation({ summary: 'Delete a tag, detaching it from any fact-checks' })
  async remove(@Param('id') id: string, @CurrentUser() user: RequestUser) {
    await this.tags.remove(id, user);
  }
}
