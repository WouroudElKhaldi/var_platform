import { Body, Controller, Delete, Get, HttpCode, Param, Patch, Post, Query } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { AllowAnonymous, CurrentUser, RequireArea } from '../../common/decorators';
import type { RequestUser } from '../../common/permissions';
import { FactChecksService } from './fact-checks.service';
import {
  CreateFactCheckDto, FactCheckQueryDto, TransitionFactCheckDto, UpdateFactCheckDto,
} from './dto/fact-check.dto';

/**
 * Public and staff surfaces are separate routes rather than one route that
 * varies by caller: it keeps "published only" impossible to get wrong, instead
 * of depending on a conditional inside a shared handler.
 */
@ApiTags('fact-checks')
@Controller('fact-checks')
export class FactChecksController {
  constructor(private readonly factChecks: FactChecksService) {}

  @Get()
  @AllowAnonymous()
  @ApiOperation({ summary: 'Published fact-checks, filtered and paginated' })
  findPublished(@Query() query: FactCheckQueryDto) {
    return this.factChecks.findPublished(query);
  }

  // Before ':id' so it isn't captured by the param route.
  @Get('manage')
  @RequireArea('fact_checks')
  @ApiOperation({ summary: 'Dashboard listing, scoped to what the caller may see' })
  findForStaff(@Query() query: FactCheckQueryDto, @CurrentUser() user: RequestUser) {
    return this.factChecks.findForStaff(query, user);
  }

  @Get('manage/:id')
  @RequireArea('fact_checks')
  @ApiOperation({ summary: 'A single fact-check in any status, for editing' })
  findOneForStaff(@Param('id') id: string, @CurrentUser() user: RequestUser) {
    return this.factChecks.findOne(id, user);
  }

  /**
   * How every public fact-check URL resolves. Declared before ':id' so a slug
   * isn't mistaken for an id by the param route below.
   */
  @Get('slug/:slug')
  @AllowAnonymous()
  @ApiOperation({ summary: 'A single published fact-check, by slug' })
  findBySlug(@Param('slug') slug: string) {
    return this.factChecks.findBySlug(slug);
  }

  @Get(':id')
  @AllowAnonymous()
  @ApiOperation({ summary: 'A single published fact-check, by id' })
  findOnePublished(@Param('id') id: string) {
    return this.factChecks.findOnePublished(id);
  }

  @Post()
  @RequireArea('fact_checks', 'edit')
  @ApiOperation({ summary: 'Create a draft fact-check' })
  create(@Body() dto: CreateFactCheckDto, @CurrentUser() user: RequestUser) {
    return this.factChecks.create(dto, user);
  }

  @Patch(':id')
  @RequireArea('fact_checks', 'edit')
  @ApiOperation({ summary: 'Edit a fact-check' })
  update(@Param('id') id: string, @Body() dto: UpdateFactCheckDto, @CurrentUser() user: RequestUser) {
    return this.factChecks.update(id, dto, user);
  }

  /**
   * The only route that changes status. Kept separate from PATCH so the
   * publication bar and publish/review permissions have exactly one choke
   * point — a status field on the general update route would bypass both.
   */
  @Post(':id/transition')
  @ApiOperation({ summary: 'Move a fact-check through its lifecycle' })
  transition(
    @Param('id') id: string,
    @Body() dto: TransitionFactCheckDto,
    @CurrentUser() user: RequestUser,
  ) {
    return this.factChecks.transition(id, dto, user);
  }

  @Delete(':id')
  @HttpCode(204)
  @RequireArea('fact_checks', 'edit')
  @ApiOperation({ summary: 'Delete an unpublished fact-check' })
  async remove(@Param('id') id: string, @CurrentUser() user: RequestUser) {
    await this.factChecks.remove(id, user);
  }
}
