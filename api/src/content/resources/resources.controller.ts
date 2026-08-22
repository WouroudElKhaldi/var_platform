import { Body, Controller, Delete, Get, HttpCode, Param, Patch, Post, Query } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { AllowAnonymous, CurrentUser, RequireArea } from '../../common/decorators';
import type { RequestUser } from '../../common/permissions';
import { ResourcesService } from './resources.service';
import { CreateResourceDto, ResourceQueryDto, UpdateResourceDto } from './dto/resource.dto';

@ApiTags('resources')
@Controller('resources')
export class ResourcesController {
  constructor(private readonly resources: ResourcesService) {}

  @Get()
  @AllowAnonymous()
  @ApiOperation({ summary: 'All resources' })
  findAll(@Query() query: ResourceQueryDto) {
    return this.resources.findAll(query);
  }

  @Get('categories')
  @AllowAnonymous()
  @ApiOperation({ summary: 'Distinct grouping labels, for filter chips' })
  categories() {
    return this.resources.categories();
  }

  @Get(':id')
  @AllowAnonymous()
  @ApiOperation({ summary: 'A single resource' })
  findOne(@Param('id') id: string) {
    return this.resources.findOne(id);
  }

  @Post()
  @RequireArea('resources', 'edit')
  @ApiOperation({ summary: 'Create a resource' })
  create(@Body() dto: CreateResourceDto, @CurrentUser() user: RequestUser) {
    return this.resources.create(dto, user);
  }

  @Patch(':id')
  @RequireArea('resources', 'edit')
  @ApiOperation({ summary: 'Update a resource' })
  update(@Param('id') id: string, @Body() dto: UpdateResourceDto, @CurrentUser() user: RequestUser) {
    return this.resources.update(id, dto, user);
  }

  @Delete(':id')
  @HttpCode(204)
  @RequireArea('resources', 'edit')
  @ApiOperation({ summary: 'Delete a resource' })
  async remove(@Param('id') id: string, @CurrentUser() user: RequestUser) {
    await this.resources.remove(id, user);
  }
}
