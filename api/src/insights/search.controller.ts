import { Controller, Get, Query } from '@nestjs/common';
import { ApiOperation, ApiPropertyOptional, ApiTags } from '@nestjs/swagger';
import { IsIn, IsOptional, IsString, MaxLength, MinLength } from 'class-validator';
import { AllowAnonymous } from '../common/decorators';
import { PrismaService } from '../prisma/prisma.service';

export class SearchQueryDto {
  @ApiPropertyOptional()
  @IsString() @MinLength(2) @MaxLength(200)
  q!: string;

  @ApiPropertyOptional({ enum: ['ar', 'en'] })
  @IsOptional() @IsIn(['ar', 'en'])
  language?: 'ar' | 'en';
}

/**
 * Site-wide search across published content.
 *
 * Uses `contains` rather than PostgreSQL's `to_tsvector` full-text search, and
 * that is a deliberate, documented limitation rather than an oversight:
 *
 * Postgres ships no Arabic text-search dictionary. Running Arabic content
 * through the default `simple` configuration gives no stemming and no stop-word
 * handling, so it would behave roughly like `contains` anyway — while *looking*
 * like real full-text search and quietly returning worse results for the site's
 * primary language. A substring match is honest about what it does, and correct
 * for a corpus of this size.
 *
 * Upgrading properly means either the `pg_trgm` extension with trigram indexes
 * (works for both languages) or a dedicated Arabic dictionary. Either is a
 * schema/extension change, not a query change, and belongs with real content
 * volume to measure against.
 */
@ApiTags('search')
@Controller('search')
export class SearchController {
  constructor(private readonly prisma: PrismaService) {}

  @Get()
  @AllowAnonymous()
  @ApiOperation({ summary: 'Search published fact-checks, articles and resources' })
  async search(@Query() query: SearchQueryDto) {
    const contains = { contains: query.q, mode: 'insensitive' as const };
    // Capped per type: this backs a command-palette style overlay that shows a
    // handful of hits per section, not a paginated results page.
    const take = 8;

    const [factChecks, articles, resources, workshops] = await Promise.all([
      this.prisma.factCheck.findMany({
        where: {
          status: 'PUBLISHED',
          OR: [
            { titleAr: contains }, { titleEn: contains },
            { summaryAr: contains }, { summaryEn: contains },
          ],
        },
        take,
        orderBy: { publishedAt: 'desc' },
        select: {
          id: true, slug: true, titleAr: true, titleEn: true,
          summaryAr: true, summaryEn: true,
          verdict: { select: { labelAr: true, labelEn: true, color: true } },
        },
      }),
      this.prisma.article.findMany({
        where: {
          status: 'PUBLISHED',
          OR: [
            { titleAr: contains }, { titleEn: contains },
            { summaryAr: contains }, { summaryEn: contains },
          ],
        },
        take,
        orderBy: { publishedAt: 'desc' },
        select: { id: true, slug: true, titleAr: true, titleEn: true },
      }),
      this.prisma.resource.findMany({
        where: { OR: [{ titleAr: contains }, { titleEn: contains }] },
        take,
        select: { id: true, titleAr: true, titleEn: true, category: true },
      }),
      this.prisma.event.findMany({
        where: { OR: [{ titleAr: contains }, { titleEn: contains }] },
        take,
        orderBy: { startsAt: 'asc' },
        select: { id: true, slug: true, titleAr: true, titleEn: true, startsAt: true },
      }),
    ]);

    return {
      query: query.q,
      totals: {
        factChecks: factChecks.length,
        articles: articles.length,
        resources: resources.length,
        workshops: workshops.length,
      },
      factChecks,
      articles,
      resources,
      workshops,
    };
  }
}
