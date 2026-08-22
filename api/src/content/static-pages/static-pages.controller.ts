import { Body, Controller, Get, Param, Patch } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { AllowAnonymous, CurrentUser, RequireArea } from '../../common/decorators';
import type { RequestUser } from '../../common/permissions';
import { StaticPagesService } from './static-pages.service';
import { UpdateStaticPageDto } from './dto/static-page.dto';

@ApiTags('static-pages')
@Controller('static-pages')
export class StaticPagesController {
  constructor(private readonly pages: StaticPagesService) {}

  @Get()
  @AllowAnonymous()
  @ApiOperation({ summary: 'All About-menu pages with their sections' })
  findAll() {
    return this.pages.findAll();
  }

  @Get('slug/:slug')
  @AllowAnonymous()
  @ApiOperation({ summary: 'One page by slug, how the public routes resolve' })
  findBySlug(@Param('slug') slug: string) {
    return this.pages.findBySlug(slug);
  }

  @Get(':id')
  @AllowAnonymous()
  @ApiOperation({ summary: 'One page by id' })
  findOne(@Param('id') id: string) {
    return this.pages.findOne(id);
  }

  /**
   * Gated on manage_settings rather than a content permission: these pages
   * carry VAR's methodology, funding disclosure and correction policy — the
   * text readers judge the organisation's credibility by — which sits closer
   * to site configuration than to day-to-day editorial output.
   */
  @Patch(':id')
  @RequireArea('static_pages', 'edit')
  @ApiOperation({ summary: 'Update page content, layout and sections' })
  update(
    @Param('id') id: string,
    @Body() dto: UpdateStaticPageDto,
    @CurrentUser() user: RequestUser,
  ) {
    return this.pages.update(id, dto, user);
  }
}
